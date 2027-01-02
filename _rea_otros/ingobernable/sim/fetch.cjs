// Downloader - fetches the public WebGL build once and decompresses it into ../client.
const fs = require('fs'), path = require('path'), zlib = require('zlib');

// Source and destination - official site and gitignored client folder.
const BASE = 'https://ingobernable.aidev-gg.ar/jugar/';
const OUT = path.join(__dirname, '..', 'client');
const FILES = ['Web.data.unityweb', 'Web.framework.js.unityweb', 'Web.wasm.unityweb', 'Web.loader.js'];

// Helpers - download with a timeout and undo brotli/gzip compression.
const get = async url => {
  const r = await fetch(url, { signal: AbortSignal.timeout(120000) });
  if (!r.ok) throw Error(url + ' ' + r.status);
  return Buffer.from(await r.arrayBuffer());
};
const unpack = b => (b[0] === 0x1f && b[1] === 0x8b) ? zlib.gunzipSync(b) : zlib.brotliDecompressSync(b);

// Main - stores the page, the build files and their decompressed copies.
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'jugar.html'), await get(BASE));
  for (const f of FILES) {
    const b = await get(BASE + 'Build/' + f);
    fs.writeFileSync(path.join(OUT, f), b);
    if (f.endsWith('.unityweb')) fs.writeFileSync(path.join(OUT, f.replace('.unityweb', '')), unpack(b));
    console.log(f, b.length);
  }
})().catch(e => { console.error(e); process.exit(1); });
