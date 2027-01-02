// Usage: node sim/summarize.cjs  -> results/summary.json, summary.csv, series.csv, resumen.txt
const fs = require('fs');
const path = require('path');
const { SUITES, REFS } = require('./experiments.cjs');

// Helpers - loading, averaging and counting.
const dir = path.join(__dirname, '..', 'results');
const load = (s) => { const f = path.join(dir, s + '.jsonl'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []; };
const r1 = (x) => Math.round(x * 10) / 10;
const avg = (a) => (a.length ? r1(a.reduce((s, x) => s + x, 0) / a.length) : null);
const pct = (a, f) => r1((100 * a.filter(f).length) / a.length);
const count = (a, f) => { const o = {}; for (const x of a) for (const k of [].concat(f(x))) if (k) o[k] = (o[k] || 0) + 1; return Object.fromEntries(Object.entries(o).sort((p, q) => q[1] - p[1])); };
const COLS = ['m', 'spd', 'nsdap', 'u', 'rep', 'dis', 'gov', 'b', 'anger'];

// Score - composite used only to rank search candidates.
const score = (r) => 20 * r.survived + 10 * r.strong + 10 * r.spdWin + r.spd - 0.5 * r.peakN;

// Aggregation - one row per configuration.
function agg(cfg, a, ref) {
  const row = {
    cfg, n: a.length, survived: pct(a, (r) => r.survived), strong: pct(a, (r) => r.strong), spdWin: pct(a, (r) => r.spdWin),
    spd: avg(a.map((r) => r.spd)), nsdap: avg(a.map((r) => r.nsdap)), peakN: avg(a.map((r) => r.peakN)),
    spd32: avg(a.map((r) => r.spd32)), nsdap32: avg(a.map((r) => r.nsdap32)), u32: avg(a.map((r) => r.u32)),
    peakU: avg(a.map((r) => r.peakU)), u: avg(a.map((r) => r.u)), rep: avg(a.map((r) => r.rep)),
    kpd: avg(a.map((r) => r.kpd)), dis: avg(a.map((r) => r.dis)),
    fac: [0, 1, 2, 3].map((i) => Math.round(a.reduce((s, r) => s + +r.fac.split('/')[i], 0) / a.length)).join('/'),
    adopted: pct(a, (r) => r.planAt >= 0), paused: pct(a, (r) => r.repAt >= 0),
    gov: avg(a.map((r) => r.govMonths)), own: pct(a, (r) => r.ownAt >= 0), ownAt: avg(a.filter((r) => r.ownAt >= 0).map((r) => r.ownAt)),
    anyWorks: pct(a, (r) => r.wpAt >= 0), sacked: pct(a, (r) => r.sackedAt >= 0),
    leftFront: pct(a, (r) => r.leftMonths > 0), conciliators: pct(a, (r) => r.kpdL === 'Conciliators'),
    endM: avg(a.map((r) => r.m)), score: avg(a.map(score)),
    elections: avg(a.map((r) => r.elections)), early: pct(a, (r) => r.el && r.el[1] && r.el[1][0] < 52),
    broken: a.filter((r) => r.flags.includes('gov_destroyed')).length,
    planAt: avg(a.filter((r) => r.planAt >= 0).map((r) => r.planAt)), repAt: avg(a.filter((r) => r.repAt >= 0).map((r) => r.repAt)),
  };
  if (ref) {
    const by = new Map(ref.map((r) => [r.seed, r]));
    const pairs = a.filter((r) => by.has(r.seed));
    for (const k of ['spd', 'peakN']) {
      const d = pairs.map((r) => r[k] - by.get(r.seed)[k]);
      const mu = d.reduce((s, x) => s + x, 0) / d.length;
      const sd = Math.sqrt(d.reduce((s, x) => s + (x - mu) ** 2, 0) / Math.max(1, d.length - 1));
      row['d_' + k] = r1(mu); row['se_' + k] = r1(sd / Math.sqrt(d.length));
    }
  }
  row.kinds = count(a, (r) => r.kind);
  row.flags = count(a, (r) => r.flags.split('|'));
  row.pres = count(a, (r) => r.pres);
  row.ch = count(a, (r) => r.ch);
  row.z = count(a, (r) => r.z);
  row.coal = count(a, (r) => (r.el || []).map((e) => e[3]));
  row.errors = count(a, (r) => (r.end === 'over' || r.end === 'stop' ? '' : r.end));
  return row;
}

// Series - mean trajectory per configuration over games still running.
function series(a) {
  const acc = {};
  for (const r of a) for (const s of r.s || []) {
    const t = (acc[s[0]] = acc[s[0]] || { n: 0, v: COLS.map(() => 0) });
    t.n++; s.forEach((x, i) => { t.v[i] += x; });
  }
  return Object.keys(acc).sort((p, q) => p - q).map((k) => acc[k]).map((t) => [t.n, ...t.v.map((x) => r1(x / t.n))]);
}

// Impulse response - paired difference against the control run of the same seed.
function impulse(a, ref) {
  const by = new Map(ref.map((r) => [r.seed, new Map(r.s.map((s) => [s[0], s]))]));
  const out = [];
  for (const m of [24, 25, 27, 30, 36, 42, 48, 54, 60]) {
    const d = [];
    for (const r of a) {
      const s = r.s.find((x) => x[0] === m), c = by.get(r.seed) && by.get(r.seed).get(m);
      if (s && c) d.push(s.map((x, i) => x - c[i]));
    }
    if (d.length) out.push({ lag: m - 24, n: d.length, ...Object.fromEntries(COLS.slice(1).map((k, i) => [k, r1(d.reduce((s, x) => s + x[i + 1], 0) / d.length)])) });
  }
  return out;
}

// Report assembly - writes the JSON, CSV and text outputs.
const summary = { total: 0, suites: {}, impulse: {} };
const csv = [], ser = ['cfg,n,' + COLS.join(',')], txt = [];
const table = (rows, cols) => {
  const w = cols.map((c) => Math.max(c.length, ...rows.map((r) => String(r[c] ?? '-').length)));
  const line = (v) => v.map((x, i) => (i ? String(x ?? '-').padStart(w[i]) : String(x).padEnd(w[i]))).join('  ');
  return [line(cols), ...rows.map((r) => line(cols.map((c) => r[c])))].join('\n');
};
for (const name of Object.keys(SUITES)) {
  const recs = load(name);
  if (!recs.length) continue;
  summary.total += recs.length;
  const g = {};
  for (const r of recs) (g[r.cfg] = g[r.cfg] || []).push(r);
  const ref = g.best || g.imp_control || g.mod_base;
  const rows = Object.keys(SUITES[name].cfgs).filter((c) => g[c]).map((c) => {
    const row = agg(c, g[c], g[REFS[c]] || ref);
    if (REFS[c]) row.ref = REFS[c];
    return row;
  });
  summary.suites[name] = rows;
  for (const r of rows) csv.push({ suite: name, ...r });
  txt.push(`== ${name} (${recs.length} partidas) ==`);
  txt.push(table(rows, ['cfg', 'n', 'survived', 'strong', 'spdWin', 'spd', 'd_spd', 'se_spd', 'peakN', 'd_peakN', 'spd32', 'nsdap32', 'peakU', 'u', 'gov', 'own', 'ownAt', 'sacked', 'score']));
  txt.push('');
  for (const r of rows) txt.push(`${r.cfg}: kinds=${JSON.stringify(r.kinds)} flags=${JSON.stringify(r.flags)} pres=${JSON.stringify(r.pres)} ch=${JSON.stringify(r.ch)} coal=${JSON.stringify(r.coal)} z=${JSON.stringify(r.z)} front=${r.leftFront} conc=${r.conciliators} works=${r.anyWorks} adopted=${r.adopted} paused=${r.paused} fac=${r.fac} kpd=${r.kpd} rep=${r.rep} nsdap=${r.nsdap} se_peakN=${r.se_peakN} endM=${r.endM} el=${r.elections} early=${r.early} planAt=${r.planAt} repAt=${r.repAt} err=${JSON.stringify(r.errors)}`);
  txt.push('');
  if (name === 'main') for (const c of Object.keys(g)) for (const s of series(g[c])) ser.push([c, ...s].join(','));

  // Conditional WTB outcome - splits WTB games by whether the plan was enacted.
  if (name === 'main') {
    txt.push('-- WTB: partidas con y sin plan aplicado');
    summary.wtbSplit = [];
    // route_wtb_nodeficit replays route_wtb exactly, so it is left out.
    const wtb = recs.filter((r) => r.cfg === 'route_wtb' || r.cfg === 'route_wtb_spd');
    for (const [k, f] of [['enacted', (r) => r.ownAt >= 0], ['not_enacted', (r) => r.ownAt < 0]]) {
      const a = wtb.filter(f);
      if (!a.length) continue;
      const row = agg('wtb_' + k, a);
      summary.wtbSplit.push(row);
    }
    txt.push(table(summary.wtbSplit, ['cfg', 'n', 'survived', 'strong', 'spdWin', 'spd', 'peakN', 'spd32', 'nsdap32', 'peakU', 'u', 'gov', 'ownAt', 'broken', 'score']), '');
  }
  if (name === 'impulse') for (const c of Object.keys(g)) if (c !== 'imp_control') {
    summary.impulse[c] = impulse(g[c], g.imp_control);
    txt.push(`-- ${c} (diferencia contra control)`, table(summary.impulse[c], ['lag', 'n', ...COLS.slice(1)]), '');
  }
}
const head = Object.keys(csv[0] || {}).filter((k) => typeof csv[0][k] !== 'object');
fs.writeFileSync(path.join(dir, 'summary.json'), JSON.stringify(summary, null, 1));
fs.writeFileSync(path.join(dir, 'summary.csv'), [head.join(','), ...csv.map((r) => head.map((k) => r[k] ?? '').join(','))].join('\n'));
fs.writeFileSync(path.join(dir, 'series.csv'), ser.join('\n'));
fs.writeFileSync(path.join(dir, 'resumen.txt'), `Dynamic Social Democracy - ${summary.total} simulaciones\n\n` + txt.join('\n') + '\n');
console.log(summary.total + ' games summarized');
