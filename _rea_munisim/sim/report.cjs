// Stats helpers - mean, deviation and grouping.
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
const group = (all) => { const g = {}; for (const r of all) if (!r.error) (g[r.k] ??= []).push(r); return g; };

// Summary - averages for one strategy, with paired difference against a baseline.
function summary(rs, base) {
  const el = rs.filter((r) => r.tipo === 'eleccion');
  const m = (f) => mean(el.map(f));
  const bm = new Map((base ?? []).map((r) => [r.seed, r]));
  const d = el.filter((r) => bm.get(r.seed)?.tipo === 'eleccion').map((r) => (r.raw ?? r.votos) - (bm.get(r.seed).raw ?? bm.get(r.seed).votos));
  const prom = {}, stats = {}, ends = {}, parts = {};
  for (const r of rs) {
    for (const p of r.prom) prom[p] = (prom[p] ?? 0) + 1 / rs.length;
    for (const [k, v] of Object.entries(r.stats)) stats[k] = (stats[k] ?? 0) + v / rs.length;
    const e = r.cat ?? r.titulo;
    ends[e] = (ends[e] ?? 0) + 1;
  }
  for (const k of Object.keys(el[0]?.parts ?? {})) parts[k] = m((r) => r.parts[k]);
  return {
    n: rs.length, win: mean(rs.map((r) => +r.gano)), early: rs.length - el.length, votos: m((r) => r.votos), raw: m((r) => r.raw ?? r.votos), sd: sd(el.map((r) => r.raw ?? r.votos)),
    diff: mean(d), se: sd(d) / Math.sqrt(d.length || 1),
    ap: m((r) => r.ap), ct: m((r) => r.ct), op: m((r) => r.op), caja: m((r) => r.caja), salud: m((r) => r.salud), fondo: m((r) => r.fondo),
    leg: mean(rs.filter((r) => r.leg).map((r) => r.leg.votos)), bancas: mean(rs.filter((r) => r.leg).map((r) => r.leg.despues)),
    deb: m((r) => r.debate), amOk: mean(rs.map((r) => +(r.amenazaRes === 'superada'))), metas: m((r) => r.metas),
    pts: m((r) => r.puntaje), calles: m((r) => r.calles), luz: m((r) => r.luz), prom, stats, ends, parts,
  };
}

// Table - one compact line per strategy; "group:name" keys compare against "group:base".
function table(all, keys) {
  const g = group(all);
  const f = (x, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '-');
  return keys.filter((k) => g[k]).map((k) => {
    const s = summary(g[k], g[k.split(':')[0] + ':base'] ?? g[keys[0]]);
    const o = (x, d = 1) => Object.entries(x).map(([a, b]) => `${a}=${f(b, d)}`).join(' ');
    return `${k.padEnd(18)} win ${f(s.win * 100, 0)}% early ${s.early} v ${f(s.votos)} raw ${f(s.raw)}±${f(s.sd)} d ${f(s.diff)}(${f(s.se)}) ap ${f(s.ap)} ct ${f(s.ct)} op ${f(s.op)} caja ${f(s.caja, 0)} sal ${f(s.salud, 0)} leg ${f(s.leg)}/${f(s.bancas)} deb ${f(s.deb)} am ${f(s.amOk, 2)} metas ${f(s.metas)} pts ${f(s.pts, 0)} cal ${f(s.calles, 0)} luz ${f(s.luz, 0)}\n    ${o(s.parts)} | ${o(s.ends, 0)}\n    ${o(s.prom, 2)} | ${o(s.stats)}`;
  }).join('\n');
}

// Public API - reporting helpers.
module.exports = { mean, sd, group, summary, table };
