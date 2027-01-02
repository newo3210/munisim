// Harness - drives the real En-ROADS wasm model from Node through the extracted sdeverywhere runner.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Paths and limits - generated files, results folder, per-run timeout and global run cap.
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const RESULTS = path.join(HERE, '..', 'results');
const RUN_TIMEOUT_MS = 20000;
const MAX_RUNS = Number(process.env.ENROADS_MAX_RUNS || 12000);
const POOL = Math.min(3, Number(process.env.ENROADS_WORKERS || 3));

// Generated inputs - produced by `node build.cjs`.
if (!fs.existsSync(path.join(HERE, 'engine.gen.mjs'))) {
  console.error('Run `node build.cjs` first.');
  process.exit(1);
}
const engine = await import('./engine.gen.mjs');
export const config = JSON.parse(fs.readFileSync(path.join(HERE, 'config.gen.json'), 'utf8'));
export const { startTime, endTime, outputIds, refData } = engine;

// Input lookup - accepts UI ids ("39") or model var ids ("_carbon_tax_initial_target").
const index = new Map();
config.inputs.forEach((inp, i) => { index.set(inp.id, i); index.set(inp.varId, i); });
if (config.inputs.some((inp, i) => inp.varId !== engine.inputIds[i])) throw new Error('Input order mismatch');
export function spec(key) {
  const i = index.get(String(key));
  if (i === undefined) throw new Error(`Unknown input ${key}`);
  return config.inputs[i];
}

// Input vector - fills defaults and rejects values outside the UI range, like the URL loader does.
export function toVector(scenario = {}, { allowOutOfRange = false } = {}) {
  const v = config.inputs.map((i) => i.defaultValue);
  for (const [k, val] of Object.entries(scenario)) {
    const s = spec(k);
    const ok = s.kind === 'slider' ? val >= s.minValue - 1e-9 && val <= s.maxValue + 1e-9 : val === s.offValue || val === s.onValue;
    if (!ok && !allowOutOfRange) throw new Error(`${s.varId}=${val} outside UI range`);
    v[index.get(String(k))] = val;
  }
  return v;
}

// Tracked outputs - short names for the series kept from every run.
export const OUT = {
  temp: '_temperature_change_from_1850',
  ghg: '_co2_equivalent_net_emissions',
  co2: '_net_co2_emissions',
  cumco2: '_net_cumulative_emissions',
  ppm: '_co2_atmospheric_concentration',
  ch4: '_total_ch4_emissions',
  ch4ppm: '_ch4_atmospheric_concentration_ppm',
  forcing: '_total_effective_radiative_forcings',
  slr: '_slr_from_2000_in_meters',
  price: '_adjusted_cost_of_energy_per_gj',
  elec: '_market_price_of_electricity_in_kwh',
  spend: '_total_cost_of_energy',
  netrev: '_government_net_revenue_from_adjustments',
  gdp: '_global_gdp',
  damage: '_damage',
  pvloss: '_present_value_of_cumulative_gdp_loss',
  pop: '_global_population_in_billions',
  primary: '_total_primary_energy_demand',
  final: '_total_final_consumption',
  coal: '_primary_energy_demand_of_coal',
  oil: '_primary_energy_demand_of_oil',
  gas: '_primary_energy_demand_of_gas',
  renew: '_primary_energy_demand_of_renew_and_hydro',
  bio: '_primary_energy_demand_of_bio',
  nuclear: '_primary_energy_demand_of_nuclear',
  newtech: '_primary_energy_demand_of_new_tech',
  lowc: '_percent_electricity_from_low_carbon_energy',
  elecshare: '_final_energy_consumption_share_electric',
  cdr: '_net_cdr_total',
  pm25: '_pm25_emissions_total_from_energy',
  heatdeaths: '_global_heat_related_excess_mortality',
  cprice: '_carbon_tax_per_tonco2',
};

// Series helpers - value at a year, mean over a window, first year meeting a test.
export const at = (r, k, y = 2100) => r[k][y - startTime];
export function mean(r, k, y0, y1) {
  let s = 0;
  for (let y = y0; y <= y1; y++) s += at(r, k, y);
  return s / (y1 - y0 + 1);
}
export function firstYear(fn, y0 = startTime) {
  for (let y = y0; y <= endTime; y++) if (fn(y)) return y;
  return null;
}
export function peak(r, k, y0 = 2000) {
  let best = y0;
  for (let y = y0; y <= endTime; y++) if (at(r, k, y) > at(r, k, best)) best = y;
  return { year: best, value: at(r, k, best) };
}

// Worker pool - up to three model workers with a memo cache (the model is deterministic).
const workers = [];
const queue = [];
const cache = new Map();
let runs = 0;
let started = null;
export const runCount = () => runs;

async function start() {
  for (let i = 0; i < POOL; i++) {
    const runner = await engine.createRunner();
    workers.push({ runner, out: runner.createOutputs(), busy: false });
  }
}
function pump() {
  for (const w of workers) {
    if (w.busy || !queue.length) continue;
    const job = queue.shift();
    w.busy = true;
    execute(w, job).then(job.resolve, job.reject).finally(() => { w.busy = false; pump(); });
  }
}
async function execute(w, job) {
  let timer;
  const timeout = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('Model run timed out')), RUN_TIMEOUT_MS); });
  try {
    await Promise.race([w.runner.runModel(job.vec, job.out || w.out), timeout]);
  } finally { clearTimeout(timer); }
  const out = job.out || w.out;
  const res = {};
  const pick = (id) => Float64Array.from(out.getSeriesForVar(id).points, (p) => (p.y === undefined ? NaN : p.y));
  for (const [k, id] of Object.entries(OUT)) res[k] = pick(id);
  for (const id of job.extra || []) res[id] = pick(id);
  return res;
}

// Public run API - run one scenario or a batch; results keep only tracked series.
export async function run(scenario = {}, opts = {}) {
  const vec = toVector(scenario, opts);
  const key = vec.join(',') + '|' + (opts.extra || []).join(',');
  if (!opts.noCache && cache.has(key)) return cache.get(key);
  if (++runs > MAX_RUNS) throw new Error(`Run cap ${MAX_RUNS} reached`);
  started ||= start();
  const p = started.then(() => new Promise((resolve, reject) => { queue.push({ vec, extra: opts.extra, out: opts.out, resolve, reject }); pump(); }));
  cache.set(key, p);
  return p;
}
export const runAll = (list, opts) => Promise.all(list.map((s) => run(s, opts)));
export async function close() { await Promise.all(workers.map((w) => w.runner.terminate())); }

// Social cost of carbon - mirrors the client's two-pass run to 2300 with an emission shock.
export async function socialCost(scenario = {}) {
  const one = () => new engine.Outputs(outputIds, 2300, 2300);
  const id = '_present_value_of_cumulative_damage_by_final_time';
  const a = await run({ ...scenario, _final_time: 2300, _switch_scc: 0 }, { allowOutOfRange: true, out: one(), extra: [id] });
  const b = await run({ ...scenario, _final_time: 2300, _switch_scc: 1, _pv_of_cumulative_damage_by_the_final_time_in_the_reference_simulation: a[id][0] }, { allowOutOfRange: true, out: one(), extra: ['_social_cost_of_carbon'] });
  return b._social_cost_of_carbon[0];
}

// Scenario URL - same encoding as the client: version plus every non-default input.
export function toUrl(scenario) {
  const vec = toVector(scenario);
  const q = [`v=${config.version}`];
  config.inputs.forEach((s, i) => { if (vec[i] !== s.defaultValue) q.push(`p${s.id}=${vec[i]}`); });
  return `https://en-roads.climateinteractive.org/scenario.html?${q.join('&')}`;
}

// Output helpers - rounding and compact JSON/CSV writers.
export const r3 = (x, d = 3) => (x == null || Number.isNaN(x) ? null : Math.round(x * 10 ** d) / 10 ** d);
export function save(name, data) {
  fs.mkdirSync(RESULTS, { recursive: true });
  fs.writeFileSync(path.join(RESULTS, name), typeof data === 'string' ? data : JSON.stringify(data, null, 1));
}
export function csv(rows) {
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const cell = (v) => (v == null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  return [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\n') + '\n';
}
