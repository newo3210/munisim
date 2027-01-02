// Offline host - boots the game build in headless Chrome and exposes its simulation engine.
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');

// Paths and catalogs - client folder, browser candidates and ContentDb.Load argument order.
const C = path.join(__dirname, '..', 'client');
const BROWSERS = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const CATALOGS = 'events politicos provincias regiones facciones bonos empresas logros balance frentes modos gobernadores pedidos clima pueblo cartas expedientes decretos leyes noticias'.split(' ');
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Patched framework - exposes wasm exports and records caught managed exceptions in a JS flag.
const framework = () => {
  const src = fs.readFileSync(path.join(C, 'Web.framework.js'), 'utf8');
  const a = 'wasmExports=await (createWasm());', b = '_setThrew(1,0)';
  if (!src.includes(a) || !src.includes(b)) throw Error('Unsupported build: framework hooks not found');
  return src.replace(a, a + 'globalThis.__X={e:wasmExports,imp:getWasmImports().env,M:Module,threw:0};').split(b).join(b + ',globalThis.__X&&(__X.threw=1)');
};
const PAGE = `<!doctype html><canvas id=c width=1280 height=720></canvas><script src="/Web.loader.js"></script><script>
createUnityInstance(document.getElementById('c'),{arguments:[],dataUrl:'/Web.data',frameworkUrl:'/fw.js',codeUrl:'/Web.wasm',streamingAssetsUrl:'StreamingAssets',companyName:'arg-idle-sim',productName:'Ingobernable',productVersion:'1.3.8+e255fbd',showBanner:()=>{}}).then(u=>{window.U=u}).catch(e=>{window.ERR=String(e)});
</script>`;

// Static server - serves the build on localhost only.
let shared;
const server = () => shared ||= (async () => {
  const f = n => fs.readFileSync(path.join(C, n));
  const files = { '/': ['text/html', Buffer.from(PAGE)], '/fw.js': ['text/javascript', Buffer.from(framework())], '/Web.loader.js': ['text/javascript', f('Web.loader.js')], '/Web.data': ['application/octet-stream', f('Web.data')], '/Web.wasm': ['application/wasm', f('Web.wasm')] };
  const srv = http.createServer((q, r) => { const x = files[q.url]; if (!x) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', x[0]); r.end(x[1]); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  srv.unref();
  return srv;
})();

// Engine instance - one isolated browser with external network blocked.
async function start() {
  const port = (await server()).address().port;
  const exe = BROWSERS.find(p => p && fs.existsSync(p));
  if (!exe) throw Error('Chrome/Edge not found; set CHROME');
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'ing-'));
  const ch = cp.spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--enable-unsafe-swiftshader', '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
  let dp;
  for (let i = 0; i < 150 && !dp; i++) { await sleep(200); try { dp = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { } }
  const tabs = await (await fetch(`http://127.0.0.1:${dp}/json`)).json();
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map();
  ws.onmessage = m => { const d = JSON.parse(m.data); if (pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
  const send = (method, params = {}) => new Promise((r, j) => { const t = setTimeout(() => j(Error('engine timeout')), 300000); pend.set(++id, d => { clearTimeout(t); r(d); }); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async expression => {
    const d = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (d.error) throw Error(JSON.stringify(d.error));
    if (d.result.exceptionDetails) throw Error(d.result.exceptionDetails.exception?.description || d.result.exceptionDetails.text);
    return d.result.result.value;
  };
  const close = () => { try { ws.close(); } catch { } if (process.platform === 'win32') cp.spawnSync('taskkill', ['/pid', String(ch.pid), '/T', '/F'], { stdio: 'ignore' }); else ch.kill(); setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch { } }, 1500); };
  try {
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/` });
    let ok = false;
    for (let i = 0; i < 360 && !ok; i++) { await sleep(500); const s = await ev('window.ERR||(window.U?1:0)').catch(() => 0); if (s === 1) ok = true; else if (s) throw Error(s); }
    if (!ok) throw Error('game did not boot');
    await sleep(1000);
    const content = CATALOGS.map(n => fs.readFileSync(path.join(C, 'assets', n + '.txt'), 'utf8').replace(/^\uFEFF/, ''));
    await ev(`window.MAP=${fs.readFileSync(path.join(C, 'methods.json'), 'utf8')};window.CONTENT=${JSON.stringify(content)};1`);
    for (const s of ['bridge.js', 'bot.js', 'lab.js']) await ev(fs.readFileSync(path.join(__dirname, s), 'utf8'));
  } catch (e) { close(); throw e; }
  return { ev, close };
}

// Worker pool - reusable engines that run lists of JS expressions, preserving order.
// The collector stays off while the main loop is paused, so engines are replaced past a heap limit.
const HEAP_LIMIT = +(process.env.HEAP_MB || 1100);
async function pool(n = 3) {
  const hs = await Promise.all(Array.from({ length: n }, start));
  const run = async (h, job) => h.ev(`[(${job}), G.heap()]`);
  const map = async (jobs, label = '') => {
    const out = new Array(jobs.length); let next = 0, done = 0; const t0 = Date.now();
    await Promise.all(hs.map(async (_, w) => {
      while (next < jobs.length) {
        const i = next++; let r;
        try { r = await run(hs[w], jobs[i]); }
        catch (e) { console.error('job failed:', jobs[i].slice(0, 160), e.message); hs[w].close(); hs[w] = await start(); r = await run(hs[w], jobs[i]); }
        out[i] = r[0];
        if (r[1] > HEAP_LIMIT) { hs[w].close(); hs[w] = await start(); }
        if (++done % 200 === 0) console.log(label, done + '/' + jobs.length);
      }
    }));
    console.log(label, 'done in', Math.round((Date.now() - t0) / 1000) + 's');
    return out;
  };
  return { map, close: () => hs.forEach(h => h.close()) };
}

module.exports = { start, pool };
