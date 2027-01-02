// Experiment runner - usage: node experiments.cjs [phase ...]   (WORKERS=3, SCALE=1)
const fs = require('fs'), path = require('path');
const { pool } = require('./host.cjs');

// Configuration - output folder, scale and president list.
const OUT = path.join(__dirname, '..', 'results');
fs.mkdirSync(OUT, { recursive: true });
const SCALE = +(process.env.SCALE || 1);
const N = n => Math.max(2, Math.round(n * SCALE));
const seeds = (n, from = 1000) => Array.from({ length: N(n) }, (_, i) => from + i * 37);
const WHO = ['peron', 'cefelina', 'menem', 'nestor', 'alfonsin', 'duhalde', 'milanga', 'de-la-rua'];
const MIX = ['peron', 'cefelina', 'menem', 'nestor', 'milanga', 'duhalde'];
const DIFF = ['FACIL', 'MEDIO', 'REALISTA'];

// Output helpers - JSON and CSV writers plus a run counter.
let total = 0;
const save = (f, o) => fs.writeFileSync(path.join(OUT, f), typeof o === 'string' ? o : JSON.stringify(o, null, 1));
const csv = (f, rows) => { const k = Object.keys(rows[0]); save(f, [k.join(','), ...rows.map(r => k.map(x => r[x] ?? '').join(','))].join('\n') + '\n'); };
const avg = a => { a = a.filter(x => x != null); return a.length ? Math.round(a.reduce((p, q) => p + q, 0) / a.length * 10) / 10 : null; };
const pct = (a, f) => Math.round(a.filter(f).length / a.length * 1000) / 10;

// Batch execution - one engine call per mandate.
const batch = async (P, cfgs, label) => { total += cfgs.length; return P.map(cfgs.map(c => `BOT.run(${JSON.stringify(c)})`), label); };
const done = r => r.end === 'REELECTO' || r.end === 'PERDIO_ELECCIONES' || r.terms > 0;
const agg = rs => ({
  n: rs.length, reelecto: pct(rs, r => r.terms > 0), completo: pct(rs, done), meses: avg(rs.map(r => r.c)),
  legislativas: avg(rs.map(r => r.leg)), voto_pre: avg(rs.map(r => r.mid?.vote)), voto: avg(rs.map(r => r.vote)),
  inflacion: avg(rs.map(r => r.fin.inf)), reservas: avg(rs.map(r => r.fin.usd)), estabilidad: avg(rs.map(r => r.fin.es)),
  satisfaccion: avg(rs.map(r => r.fin.sat)), desarrollo: avg(rs.map(r => r.fin.dev)), corrupcion: avg(rs.map(r => r.fin.co)),
});
const ends = rs => rs.reduce((m, r) => (m[r.end] = (m[r.end] || 0) + 1, m), {});
// Fitness - reelection first, then survival and pre-campaign vote.
const fit = rs => avg(rs.map(r => (r.terms > 0 ? 100 : 0) + r.c + (r.mid ? r.mid.vote / 2 : 0)));
const group = async (P, groups, label) => {
  const flat = groups.flatMap(g => g.cfgs); const rs = await batch(P, flat, label); let i = 0;
  return groups.map(g => ({ ...g, rs: rs.slice(i, i += g.cfgs.length) }));
};
const mix = (policy, n, who = MIX, from = 1000, diff = 1) => who.flatMap(pol => seeds(n, from).map(seed => ({ seed, pol, diff, policy })));

// Policies under comparison.
const STYLES = {
  'inactivo (eventos al azar)': { idle: true, events: 'random' },
  'solo eventos bien elegidos': { idle: true },
  'solo campaña': { idle: true, onlyCampaign: true },
  'ordenado': {},
  'ordenado sin campaña': { campaign: false },
};
const ABL = {
  'base': {},
  'eventos al azar': { events: 'random' }, 'mitad de eventos al azar': { events: 'mixed' },
  'sin obras': { invest: 0 }, 'obras desde el mes 15': { investFrom: 15 }, 'obras: solo industria': { tags: ['INDUSTRIA'], rankBy: 'order' },
  'obras: solo agro': { tags: ['AGRO'] }, 'obras: solo turismo': { tags: ['TURISMO'] }, 'obras: petroleo y mineria': { tags: ['PETROLEO', 'MINERIA'] },
  'obras: doble ritmo': { invest: 2, reserve: 1000 },
  'presupuesto congelado': { follow: null }, 'gasto social +10': { follow: 10, followMax: 25 }, 'trabajo +10 desde el inicio': { budget: { TRABAJO: '+10' }, follow: null },
  'salud +10': { budget: { SALUD: '+10' } }, 'educacion +10': { budget: { EDUCACION: '+10' } }, 'seguridad +10': { budget: { SEGURIDAD: '+10' } },
  'importaciones +10': { budget: { IMPORTACIONES: '+10' } }, 'recorte parejo (-5 en 4 rubros)': { budget: { EDUCACION: '-5', SALUD: '-5', INFRAESTRUCTURA: '-5', SEGURIDAD: '-5' } },
  'impuestos fijos 25': { autoTax: false }, 'impuestos fijos 35': { autoTax: false, tax: 35 }, 'impuestos fijos 18': { autoTax: false, tax: 18 },
  'retenciones agro 30': { ret: { AGRO: 30 } }, 'retenciones agro 0': { ret: { AGRO: 0 } },
  'coparticipacion -5': { copart: -5, copartMin: 0 }, 'coparticipacion +8': { copart: 8 }, 'coparticipacion sin tocar': { copart: null, caba: null },
  'aceptar todos los pedidos': { requests: 'all' }, 'rechazar todos los pedidos': { requests: 'none' },
  'emitir siempre': { emit: true }, 'cepo permanente': { cepo: 'always' }, 'nunca cepo': { cepo: 'never' }, 'devaluar con brecha > 25': { devalue: 25 }, 'no devaluar por brecha': { devalue: 0 },
  'deuda grande al inicio': { debt: 3 }, 'vender todas las empresas': { sell: 'all' }, 'sin rescates de emergencia': { rescue: false },
  'ignorar metas del FMI': { fmi: 'ignore' }, 'sin auditorias': { audit: 0 }, 'auditar desde 30': { audit: 30 }, 'sin mesa de dialogo': { table: 0 },
  'sin leyes': { laws: [] }, 'las tres leyes': { laws: ['blanqueo', 'presupuesto', 'ley-omnibus'] }, 'negociar votos': { laws: ['blanqueo', 'presupuesto'], negotiate: true },
  'congelar precios': { decrees: [{ id: 'precios-congelados', if: ['inflacion', 30] }] }, 'juego sucio': { dirty: true },
  'sin adaptacion al presidente': { adapt: false },
  'sin campaña': { campaign: false }, 'campaña: solo actos': { campaign: 'rallies' }, 'campaña: solo promesas y gasto': { campaign: 'promises' }, 'campaña: actos solo en la mayor': { campaign: 'rallies', rallies: 1 },
};

// Search space - candidate values per knob for coordinate descent.
const SPACE = {
  invest: [0.5, 1.5, 2], follow: [-8, 5, 10, null], followMax: [6, 20], tax: [20, 30], copart: [0, 5], requests: ['all', 'none'],
  audit: [0, 35], table: [40, 70], devalue: [0, 35], cepo: ['never'], laws: [[], ['presupuesto'], ['blanqueo', 'presupuesto']],
  decrees: [[{ id: 'precios-congelados', if: ['inflacion', 30] }]], ret: [{ AGRO: 15 }, { AGRO: 5 }], reserve: [1000, 6000],
  budget: [{ TRABAJO: '+8' }, { SALUD: '+8' }, { SEGURIDAD: '+8' }, { IMPORTACIONES: '+8' }, { TRABAJO: '+10', INFRAESTRUCTURA: '-10' }, { TRABAJO: '+10', EDUCACION: '-8' }],
  investCap: [80], tags: [['AGRO', 'TURISMO'], ['AGRO', 'TURISMO', 'INDUSTRIA']], fmi: ['strict', 'asap', 'ignore'],
};
const HARD = {
  devalueNow: [0, 3, null], sell: ['all', 'deficit'], debt: [1, 2], fmi: ['strict', 'ignore', 'asap'], cepo: ['never', 'always'], devalue: [0, 30],
  budget: [{ TRABAJO: '+15' }, { TRABAJO: '+20', INFRAESTRUCTURA: '-15' }, { SALUD: '+10', TRABAJO: '+10', INFRAESTRUCTURA: '-15' }, { IMPORTACIONES: '+15' }, { TRABAJO: '+15', IMPORTACIONES: '+10', INFRAESTRUCTURA: '-15', EDUCACION: '-8' }, { SEGURIDAD: '+10', SALUD: '+10', INFRAESTRUCTURA: '-15' }],
  decrees: [[], [{ id: 'precios-congelados', if: ['inflacion', 35] }], [{ id: 'precios-congelados', if: ['inflacion', 35] }, { id: 'intervenir-indec' }]],
  invest: [0, 2], table: [40, 80], copart: [-3, 6], tax: [30], follow: [null, 8], emit: [true], laws: [['blanqueo', 'presupuesto']], negotiate: [true],
};

// Coordinate descent - tries every single-knob change, keeps the winners, then combines them.
async function search(P, who, space, n, rounds, start = {}) {
  let cur = { ...start }, best = fit(await batch(P, mix(cur, n, who, 5000), 'search0')); const log = [{ round: 0, change: 'inicio', fit: best }];
  for (let r = 1; r <= rounds; r++) {
    const cands = Object.entries(space).flatMap(([k, vs]) => vs.filter(v => JSON.stringify(v) !== JSON.stringify(cur[k])).map(v => ({ k, v, cfgs: mix({ ...cur, [k]: v }, n, who, 5000) })));
    const res = (await group(P, cands, 'search' + r)).map(g => ({ k: g.k, v: g.v, fit: fit(g.rs) })).sort((a, b) => b.fit - a.fit);
    for (const x of res) log.push({ round: r, change: x.k + '=' + JSON.stringify(x.v), fit: x.fit });
    const wins = []; for (const x of res) if (x.fit > best + 1.5 && !wins.some(w => w.k === x.k)) wins.push(x);
    if (!wins.length) break;
    const combos = [1, 2, 3, 5].filter((c, i, a) => c <= wins.length || a[i - 1] < wins.length).map(c => ({ pol: { ...cur, ...Object.fromEntries(wins.slice(0, c).map(w => [w.k, w.v])) } }));
    combos[0].fit = wins[0].fit;
    const rest = await group(P, combos.slice(1).map(c => ({ ...c, cfgs: mix(c.pol, n, who, 5000) })), 'combo');
    rest.forEach((g, i) => combos[i + 1].fit = fit(g.rs));
    const top = combos.sort((a, b) => b.fit - a.fit)[0]; cur = top.pol; best = top.fit;
    log.push({ round: r, change: 'elegido ' + JSON.stringify(cur), fit: best });
  }
  return { policy: cur, fit: best, log };
}

// Phases - each writes its own result files.
const PHASES = {
  async lab(P) {
    const [probes, ...rest] = await P.map(['LAB.probes()', 'LAB.CASES'], 'probes');
    save('probes.json', probes);
    const cases = rest[0], chunks = []; for (let i = 0; i < cases.length; i += 6) chunks.push(cases.slice(i, i + 6));
    const imp = Object.assign({}, ...await P.map(chunks.map(c => `LAB.impulse({only:${JSON.stringify(c)}})`), 'impulse'));
    total += cases.length * 6; save('impulse.json', imp);
    csv('impulse_12m.csv', Object.entries(imp).map(([k, v]) => ({ caso: k, ...v[12], over: v[12].over || 0 })));
    const tim = await P.map([1, 2, 3, 4, 5, 6].flatMap(s => [0, 1].map(d => `LAB.timing({seeds:[${s}],diff:${d}})`)), 'timing');
    total += 12 * 91;
    const merge = a => { const o = {}; for (const t of a) for (const k in t) for (const m in t[k]) (o[k] ||= {})[m] = +(((o[k][m]) || 0) + t[k][m] / a.length).toFixed(2); return o; };
    save('timing.json', { FACIL: merge(tim.filter((_, i) => i % 2 === 0)), MEDIO: merge(tim.filter((_, i) => i % 2 === 1)) });
  },
  async presidents(P) {
    const gs = [];
    for (const d of [0, 1, 2]) for (const pol of WHO) for (const [st, policy] of Object.entries(STYLES)) {
      if (d !== 1 && !['ordenado', 'inactivo (eventos al azar)', 'ordenado sin campaña'].includes(st)) continue;
      gs.push({ d, pol, st, cfgs: seeds(d === 2 ? 10 : d === 1 ? 20 : 12).map(seed => ({ seed, pol, diff: d, policy, events: d === 1 && st === 'ordenado', series: d === 1 && st === 'ordenado' })) });
    }
    const res = await group(P, gs, 'presidents');
    csv('presidents.csv', res.map(g => ({ dificultad: DIFF[g.d], presidente: g.pol, estilo: g.st, ...agg(g.rs) })));
    save('endings.json', Object.fromEntries(res.map(g => [`${DIFF[g.d]}|${g.pol}|${g.st}`, ends(g.rs)])));
    const ord = res.filter(g => g.d === 1 && g.st === 'ordenado');
    const evc = {}; for (const g of ord) for (const r of g.rs) for (const e of r.log) { const id = e.split(':')[0]; evc[id] = (evc[id] || 0) + 1; }
    save('events_freq.json', Object.fromEntries(Object.entries(evc).sort((a, b) => b[1] - a[1])));
    const ser = {};
    for (const g of ord) { ser[g.pol] = []; for (let i = 0; i < 15; i++) { const pts = g.rs.map(r => r.ser[i]).filter(Boolean); if (pts.length) ser[g.pol].push({ vivos: pts.length, ...Object.fromEntries(['c', 'ap', 'es', 'inf', 'br', 'usd', 'ex', 'sat', 'dev', 'vote', 'co'].map(k => [k, avg(pts.map(p => p[k]))])) }); } }
    save('series.json', ser);
    save('actions.json', Object.fromEntries(ord.map(g => { const m = {}; for (const r of g.rs) for (const k in r.cnt) m[k] = +((m[k] || 0) + r.cnt[k] / g.rs.length).toFixed(2); return [g.pol, m]; })));
  },
  async ablation(P) {
    const res = await group(P, Object.entries(ABL).map(([k, p]) => ({ k, cfgs: mix(p, 8) })), 'ablation');
    const b = agg(res[0].rs);
    csv('ablation.csv', res.map(g => { const a = agg(g.rs); return { cambio: g.k, d_reelecto: +(a.reelecto - b.reelecto).toFixed(1), d_completo: +(a.completo - b.completo).toFixed(1), d_meses: +(a.meses - b.meses).toFixed(1), d_voto_pre: +(a.voto_pre - b.voto_pre).toFixed(1), ...a }; }));
    save('ablation_endings.json', Object.fromEntries(res.map(g => [g.k, ends(g.rs)])));
    save('ablation_by_president.json', Object.fromEntries(res.map(g => [g.k, Object.fromEntries(MIX.map(w => [w, pct(g.rs.filter((_, i) => g.cfgs[i].pol === w), r => r.terms > 0)]))])));
  },
  async sweeps(P) {
    const gs = [];
    for (const v of [0, 5, 10, 15, 20, 25, 30]) gs.push({ s: 'trabajo', v, p: { budget: { TRABAJO: v }, follow: null } });
    for (const v of [15, 20, 25, 30, 35, 45]) gs.push({ s: 'impuestos', v, p: { tax: v, autoTax: false } });
    for (const v of [0, 10, 15, 25, 35, 50]) gs.push({ s: 'retenciones', v, p: { ret: { AGRO: v } } });
    for (const v of [-8, -4, 0, 4, 8, 12]) gs.push({ s: 'coparticipacion', v, p: { copart: v, copartMin: 0 } });
    for (const v of [0, 1, 2, 3, 5, 7]) gs.push({ s: 'actos', v, p: { campaign: 'rallies', rallies: v } });
    for (const v of [1, 10, 20, 30, 39]) gs.push({ s: 'mes_suba_trabajo', v, p: { follow: null, boost: [v, 12] } });
    const res = await group(P, gs.map(g => ({ ...g, cfgs: mix(g.p, 5) })), 'sweeps');
    csv('sweeps.csv', res.map(g => ({ variable: g.s, valor: g.v, ...agg(g.rs) })));
  },
  async search(P) {
    const g = await search(P, MIX, SPACE, 5, 2);
    const val = await group(P, [{ k: 'base', cfgs: mix({}, 25, MIX, 9000) }, { k: 'mejor', cfgs: mix(g.policy, 25, MIX, 9000) },
      { k: 'base sin campaña', cfgs: mix({ campaign: false }, 15, MIX, 9000) }, { k: 'mejor sin campaña', cfgs: mix({ ...g.policy, campaign: false }, 15, MIX, 9000) },
      { k: 'base realista', cfgs: mix({}, 5, MIX, 9000, 2) }, { k: 'mejor realista', cfgs: mix(g.policy, 5, MIX, 9000, 2) }], 'validate');
    save('search.json', { ...g, validation: Object.fromEntries(val.map(v => [v.k, { ...agg(v.rs), fit: fit(v.rs), ends: ends(v.rs) }])) });
  },
  // Follow-up - weight of each piece of the winning strategy, measured without campaign on fresh seeds.
  async components(P) {
    const best = JSON.parse(fs.readFileSync(path.join(OUT, 'search.json'), 'utf8')).policy;
    const cands = { 'base': {}, 'mejor': best };
    for (const k of Object.keys(best)) {
      cands['solo ' + k] = { [k]: best[k] };
      const { [k]: _, ...rest } = best; cands['sin ' + k] = rest;
    }
    cands['mejor + impuestos 35'] = { ...best, tax: 35 };
    cands['mejor + retenciones 25'] = { ...best, ret: { AGRO: 25 } };
    cands['mejor sin obras'] = { ...best, invest: 0 };
    const gs = Object.entries(cands).map(([k, p]) => ({ k, cfgs: mix({ ...p, campaign: false }, 15, MIX, 30000) }));
    for (const w of ['alfonsin', 'de-la-rua']) gs.push({ k: 'base ' + w, cfgs: mix({}, 30, [w], 30000) }, { k: 'mejor ' + w, cfgs: mix(best, 30, [w], 30000) });
    const res = await group(P, gs, 'components');
    save('components.json', Object.fromEntries(res.map(v => [v.k, { ...agg(v.rs), fit: fit(v.rs), ends: ends(v.rs) }])));
  },
  async hard(P) {
    const out = {};
    for (const w of ['alfonsin', 'de-la-rua', 'menem']) {
      const g = await search(P, [w], HARD, 8, 3);
      const val = await group(P, [{ k: 'base', cfgs: mix({}, 40, [w], 9000) }, { k: 'mejor', cfgs: mix(g.policy, 40, [w], 9000) }], 'validate');
      out[w] = { policy: g.policy, fit: g.fit, chosen: g.log.filter(l => /inicio|elegido/.test(l.change)), validation: Object.fromEntries(val.map(v => [v.k, { ...agg(v.rs), ends: ends(v.rs) }])) };
      save('search_hard.json', out);
    }
  },
  async longrun(P) {
    const f = path.join(OUT, 'search.json'); const best = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).policy : {};
    const gs = [];
    for (const pol of ['peron', 'nestor', 'milanga', 'cefelina']) for (const [k, policy] of Object.entries({ ordenado: {}, mejor: best, 'campaña moderada': { campaign: 'rallies', rallies: 2 } }))
      gs.push({ pol, k, cfgs: seeds(12).map(seed => ({ seed, pol, diff: 1, policy, terms: 4 })) });
    const res = await group(P, gs, 'longrun');
    csv('longrun.csv', res.map(g => ({ presidente: g.pol, estilo: g.k, n: g.rs.length, gana1: pct(g.rs, r => r.terms >= 1), gana2: pct(g.rs, r => r.terms >= 2), gana3: pct(g.rs, r => r.terms >= 3), gana4: pct(g.rs, r => r.terms >= 4), meses: avg(g.rs.map(r => r.c)), puntaje: avg(g.rs.map(r => r.score)) })));
    save('longrun_endings.json', Object.fromEntries(res.map(g => [g.pol + '|' + g.k, ends(g.rs)])));
  },
};

// Main - runs the requested phases (all by default) and records how many runs were made.
(async () => {
  const want = process.argv.slice(2); const P = await pool(+(process.env.WORKERS || 3));
  const mf = path.join(OUT, 'meta.json'); const meta = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')) : { version: '1.3.8+e255fbd', runs: {} };
  try {
    for (const k of want.length ? want : Object.keys(PHASES)) { total = 0; await PHASES[k](P); meta.runs[k] = total; meta.total = Object.values(meta.runs).reduce((a, b) => a + b, 0); save('meta.json', meta); }
  } finally { P.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
