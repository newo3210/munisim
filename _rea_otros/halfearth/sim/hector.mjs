// Hector bridge - runs the game's own Hector WASM build and its JS glue under Node.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Paths - source assets in the clone and a generated copy inside client/.
const here = path.dirname(fileURLToPath(import.meta.url));
const assets = path.join(here, '..', 'client', 'src', 'game', 'assets');
const gen = path.join(here, '..', 'client', 'hector-node');

// Module staging - copy the shipped glue so Node can load it as ES modules.
function stage() {
  fs.mkdirSync(gen, { recursive: true });
  const put = (name, data) => {
    const f = path.join(gen, name);
    if (!fs.existsSync(f) || !fs.readFileSync(f).equals(Buffer.from(data))) fs.writeFileSync(f, data);
  };
  put('package.json', '{"type":"module"}');
  for (const f of ['hector.js', 'hector.wasm', 'emissions.js']) put(f, fs.readFileSync(path.join(assets, 'js', 'hector', f)));
  const init = fs.readFileSync(path.join(assets, 'js', 'hector', 'init.js'), 'utf8');
  // Same calls as the shipped glue, plus freeing temporary vectors so long batches do not leak.
  put('init.js', init
    .replace("import wasmHector from './hector.js';", 'const wasmHector = function () { return globalThis.__hectorModule(); };')
    .replace('h._set_timed_array(section, source, yearsVec, valuesVec);', 'h._set_timed_array(section, source, yearsVec, valuesVec); yearsVec.delete(); valuesVec.delete();')
    .replace('results[k] = arr;', 'results[k].delete(); results[k] = arr;'));
}
stage();

// Shared wasm module - one Emscripten instance reused by every Hector object.
const wasmBinary = fs.readFileSync(path.join(gen, 'hector.wasm'));
const { default: wasmHector } = await import(pathToFileURL(path.join(gen, 'hector.js')).href);
let shared = null;
globalThis.__hectorModule = function () { return (shared ??= wasmHector({ wasmBinary, print: () => {}, printErr: () => {} })); };
const { default: initHector } = await import(pathToFileURL(path.join(gen, 'init.js')).href);

// Scenario data - same files the web client fetches.
const load = (f) => JSON.parse(fs.readFileSync(path.join(assets, 'hector', f), 'utf8'));
export const config = load('config.json');
export const base = load('rcp26.to_2050.json');
export const defaults = load('rcp26.default_emissions.json');
const outputs = { t: { component: 'temperature', variable: 'Tgav' } };
export const START = 2022;

// Climate session - mirrors Temperature in tgav.js, appending one year at a time.
export class Climate {
  constructor(startYear = START) {
    this.startYear = startYear;
    this.n0 = startYear - base.startYear;
    this.n = 0;
    this.em = { startYear: base.startYear, data: {} };
    for (const k of Object.keys(base.data)) this.em.data[k] = base.data[k].slice(0, this.n0);
    this.h = null;
  }
  add(co2, ch4, n2o) {
    const e = { ffi_emissions: co2, CH4_emissions: ch4, N2O_emissions: n2o };
    for (const k of Object.keys(defaults)) this.em.data[k].push(e[k] !== undefined ? e[k] : defaults[k]);
    this.n++;
  }
  async run(end = this.startYear + this.n) {
    this.h ??= await initHector(config, outputs);
    const r = this.h.run(end, this.em);
    if (!r) throw new Error('hector failed at ' + end);
    return r.t;
  }
  async step(co2, ch4, n2o) { this.add(co2, ch4, n2o); const t = await this.run(); return t[t.length - 1]; }
  // Rewinding one year before each cycle reproduces the fresh Hector the web client builds per cycle.
  cycle() { if (this.h) this.h.reset(this.startYear + this.n - 1); }
  close() { if (this.h) this.h.shutdown(); this.h = null; }
}

// Batch runner - reuses one Hector and rewinds to 2020 between whole trajectories.
// The observable keeps later years from earlier runs, so short paths are padded and sliced at a fixed offset.
let batch = null;
let offset = 0;
export async function trajectory(rows) {
  const prev = batch?.h;
  batch = new Climate();
  if (prev) { prev.reset(START - 2); batch.h = prev; }
  const n = Math.max(rows.length, 63);
  for (let i = 0; i < n; i++) batch.add(...rows[Math.min(i, rows.length - 1)]);
  try {
    const t = await batch.run();
    if (!prev) offset = t.length - n;
    return t.slice(offset, offset + rows.length);
  } catch (e) { batch.close(); batch = null; return null; }
}

// Line protocol - "new", "cycle", "step co2 ch4 n2o", "batch <json rows>"; one reply per command.
if (process.argv[2] === 'serve') {
  let c = null;
  let last = 1.3;
  const rl = readline.createInterface({ input: process.stdin });
  for await (const line of rl) {
    const sp = line.indexOf(' ');
    const cmd = sp < 0 ? line : line.slice(0, sp);
    const arg = sp < 0 ? '' : line.slice(sp + 1);
    try {
      if (cmd === 'new') { c?.close(); c = new Climate(); process.stdout.write('ok\n'); }
      else if (cmd === 'cycle') { c.cycle(); process.stdout.write('ok\n'); }
      else if (cmd === 'step') {
        const [a, b, d] = arg.split(' ').map(Number);
        try { last = await c.step(a, b, d); process.stdout.write(last + '\n'); }
        catch (e) { process.stdout.write('fail ' + last + '\n'); }
      }
      else if (cmd === 'batch') process.stdout.write(JSON.stringify(await trajectory(JSON.parse(arg))) + '\n');
      else process.stdout.write('err unknown\n');
    } catch (e) { process.stdout.write('err ' + String(e).replace(/\n/g, ' ') + '\n'); }
  }
  process.exit(0);
}
