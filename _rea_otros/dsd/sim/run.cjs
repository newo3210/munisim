// Usage: node sim/run.cjs <suite> [--n 20] [--jobs 3] [--only a,b] [--fresh]
const fs = require('fs');
const path = require('path');
const { fork } = require('child_process');
const { SUITES } = require('./experiments.cjs');

// Arguments - suite name plus optional overrides.
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const suiteName = args[0];
const suite = SUITES[suiteName];
if (!suite) { console.error('suites: ' + Object.keys(SUITES).join(', ')); process.exit(1); }
const N = +opt('n', suite.n), JOBS = Math.min(3, +opt('jobs', 3));
const only = opt('only', '') ? opt('only').split(',') : Object.keys(suite.cfgs);
const outDir = path.join(__dirname, '..', 'results');
const file = path.join(outDir, suiteName + '.jsonl');

// Worker - plays assigned games and reports compact records.
if (args.includes('--worker')) {
  const { playGame } = require('./play.cjs');
  const { loadEngine } = require('./engine.cjs');
  process.on('message', (job) => {
    if (!job) process.exit(0);
    const cfg = suite.cfgs[job.cfg];
    const first = job.seed === suite.seed0;
    const r = playGame(job.seed, cfg, { log: first, stopAt: suite.stopAt || 0, maxMs: 120000 });
    if (first) {
      const logDir = path.join(__dirname, '..', 'client', 'logs');
      fs.mkdirSync(logDir, { recursive: true });
      fs.writeFileSync(path.join(logDir, job.cfg + '.txt'), r.log.join('\n'));
    }
    const rec = { cfg: job.cfg, ...r.res, el: r.elections.map((e) => [e.m, e.spd, e.nsdap, e.c]) };
    if (suite.series === true || (suite.series && suite.series.includes(job.cfg))) rec.s = r.series.filter((x) => x.m % 3 === 0 || x.m === 25 || x.m === 79).map((x) => [x.m, x.spd, x.nsdap, x.u, x.rep, x.dis, x.gov, x.b, x.anger]);
    process.send(rec);
  });
  process.on('disconnect', () => process.exit(0));
  loadEngine();
} else {
  // Coordinator - skips finished games and fans the rest out to workers.
  fs.mkdirSync(outDir, { recursive: true });
  if (args.includes('--fresh') && fs.existsSync(file)) fs.unlinkSync(file);
  const done = new Set();
  if (fs.existsSync(file)) for (const l of fs.readFileSync(file, 'utf8').split('\n')) if (l) { const r = JSON.parse(l); done.add(r.cfg + ':' + r.seed); }
  const queue = [];
  for (const cfg of only) {
    if (!suite.cfgs[cfg]) throw new Error('unknown config ' + cfg);
    const n = cfg === 'random' && !opt('n') ? Math.max(N, 100) : N;
    for (let i = 0; i < n; i++) if (!done.has(cfg + ':' + (suite.seed0 + i))) queue.push({ cfg, seed: suite.seed0 + i });
  }
  const total = queue.length, t0 = Date.now();
  let fin = 0, alive = 0;
  console.log(`${suiteName}: ${total} games on ${JOBS} workers`);
  for (let k = 0; k < Math.min(JOBS, total); k++) {
    const w = fork(__filename, [suiteName, '--worker']);
    alive++;
    let timer;
    const next = () => {
      clearTimeout(timer);
      const job = queue.shift();
      if (!job) { w.send(null); return; }
      timer = setTimeout(() => { console.error('killed stuck worker on', job); w.kill(); }, 240000);
      w.send(job);
    };
    w.on('message', (rec) => {
      fs.appendFileSync(file, JSON.stringify(rec) + '\n');
      if (++fin % 10 === 0 || fin === total) console.log(`${fin}/${total} ${Math.round((Date.now() - t0) / 1000)}s`);
      next();
    });
    w.on('exit', () => { clearTimeout(timer); if (--alive === 0) console.log('done'); });
    next();
  }
}
