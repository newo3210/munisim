// Dependencies - worker threads for parallel batches.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

// Worker side - plays its share of (strategy, seed) jobs.
if (!isMainThread) {
  const { play } = require('./bot.cjs');
  const S = require(workerData.file);
  parentPort.postMessage(workerData.jobs.map(([k, seed]) => {
    try { return { k, ...play(S[k], seed, { trace: !!S[k].trace }) }; } catch (e) { return { k, seed, error: e.stack }; }
  }));
} else {
  // Main side - fans out jobs and prints averages per strategy.
  const [file, n = '20', outName = 'out', from = '1'] = process.argv.slice(2);
  const abs = path.resolve(file);
  const S = require(abs);
  const jobs = [];
  for (const k of Object.keys(S)) for (let i = 0; i < +n; i++) jobs.push([k, +from + i]);
  const W = Math.max(1, Math.min(os.cpus().length - 1, 16, jobs.length));
  const t0 = Date.now();
  Promise.all(Array.from({ length: W }, (_, w) => new Promise((res, rej) => {
    const wk = new Worker(__filename, { workerData: { file: abs, jobs: jobs.filter((_, i) => i % W === w) } });
    wk.on('message', res); wk.on('error', rej);
  }))).then((parts) => {
    const all = parts.flat().sort((a, b) => a.seed - b.seed);
    fs.writeFileSync(path.join(__dirname, outName + '.json'), JSON.stringify(all));
    const err = all.find((r) => r.error);
    if (err) console.log(err.k, err.error.slice(0, 1500));
    console.log(require('./report.cjs').table(all, Object.keys(S)));
    console.log('secs', (Date.now() - t0) / 1000);
  });
}
