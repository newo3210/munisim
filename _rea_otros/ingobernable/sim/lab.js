// Controlled lab - paired impulse, timing and probe tests on a quiet copy of the engine content.
(() => {
  // Quiet content - random events switched off so that paired runs differ only by the intervention.
  let quiet = false;
  const useQuiet = () => {
    if (!quiet) {
      const c = [...CONTENT]; const b = JSON.parse(c[8]);
      b.BASE_EVENT_CHANCE = 0; b.EVENT_CHANCE_MAX = 0; b.MAX_CICLOS_SIN_EVENTO = 9999;
      c[8] = JSON.stringify(b); G.loadDb(c, 10); quiet = true;
    }
    G.useDb(10);
  };
  const IDLE = BOT.policy('peron', { idle: true });
  // Both twins log a no-op action every month so the inactivity penalty never fires.
  const step = () => { G.act('IMPUESTOS:' + G.dv().getFloat64(G.S() + 192, true)); G.tick(); BOT.drain(IDLE, Math.random); };
  const r2 = x => Math.round(x * 100) / 100;

  // Starting point - mid-range indicators so that shifts in both directions are visible.
  const fresh = (seed, who, diff, tweak) => {
    G.newGame(seed, who, diff); BOT.drain(IDLE, Math.random);
    for (let i = 0; i < 3; i++) step();
    const s = G.state();
    Object.assign(s, { aprobacion: 55, estabilidad: 65, inflacion: 28, brecha: 10, corrupcion: 32, usd: 30, pesos: 40000, causasJudiciales: 10, presupuesto: { ...s.presupuesto, TRABAJO: 12 } });
    if (tweak) tweak(s);
    G.load(s); step();
    return G.json();
  };
  const sync = () => G.q1('Federal.SincronizarAprobacion');
  const KEYS = ['ap', 'es', 'inf', 'br', 'usd', '$', 'ex', 'co', 'ca', 'edu', 'di', 'sat', 'dev', 'vote', 'loy', 'cong', 'med', 'mil', 'fmin'];
  const trace = (j, fn, H, at) => {
    G.load(j); const out = {};
    for (let t = 0; t <= H; t++) {
      if (fn) fn(t);
      if (at.includes(t)) sync();
      if (at.includes(t)) { const s = G.state(); out[t] = BOT.snap(s); out[t].over = s.collapseReason || ''; }
      if (t < H) step();
    }
    return out;
  };

  // Interventions - state shocks and real player actions.
  const shock = (k, d) => t => { if (t === 0) { const s = G.state(); s[k] += d; G.load(s); } };
  const once = (...a) => t => { if (t === 0) for (const x of a) G.act(x); };
  const bud = (k, d) => t => { if (t === 0) G.act(`PRESUPUESTO:${k}:${G.state().presupuesto[k] + d}`); };
  const fac = (f, d) => t => { if (t === 0) { const s = G.state(); s.facciones[f] += d; G.load(s); } };
  const CASES = {
    'aprobacion +10': shock('aprobacion', 10), 'aprobacion -10': shock('aprobacion', -10), 'estabilidad -15': shock('estabilidad', -15),
    'estabilidad +15': shock('estabilidad', 15), 'inflacion +15': shock('inflacion', 15), 'inflacion -15': shock('inflacion', -15),
    'brecha +30': shock('brecha', 30), 'corrupcion +15': shock('corrupcion', 15), 'expectativas +10': shock('expectativas', 10),
    'educacion +10': shock('educacion', 10), 'reservas +40': shock('usd', 40), 'reservas -20': shock('usd', -20), 'deuda interna +30': shock('deudaInterna', 30),
    'medios -20': fac('MEDIOS', -20), 'militares -20': fac('MILITARES', -20),
    'EMITIR': once('EMITIR'), 'DEVALUAR': once('DEVALUAR'), 'CEPO': once('CEPO'), 'AUDITAR': once('AUDITAR'), 'MESA_DIALOGO': once('MESA_DIALOGO'),
    'DEUDA 2': once('TOMAR_DEUDA:2'), 'DEUDA 3': once('TOMAR_DEUDA:3'), 'VENDER correo': once('VENDER_EMPRESA:correo'), 'CARTELIZAR trabajo': once('CARTELIZAR:TRABAJO'),
    'DNU precios congelados': once('DNU:precios-congelados'), 'LEY presupuesto': once('LEY:presupuesto'), 'LEY blanqueo': once('LEY:blanqueo'),
    'trabajo +10': bud('TRABAJO', 10), 'salud +10': bud('SALUD', 10), 'educacion presupuesto +10': bud('EDUCACION', 10), 'seguridad +10': bud('SEGURIDAD', 10),
    'infraestructura +10': bud('INFRAESTRUCTURA', 10), 'importaciones +10': bud('IMPORTACIONES', 10),
    'impuestos 35': once('IMPUESTOS:35'), 'impuestos 15': once('IMPUESTOS:15'), 'retenciones agro 30': once('RETENCIONES:AGRO:30'),
    'coparticipacion 28': once('COPARTICIPACION:28'), 'coparticipacion 14': once('COPARTICIPACION:14'),
    'obra agro': once('INVERTIR:buenos-aires:AGRO'), 'obra turismo': once('INVERTIR:buenos-aires:TURISMO'), 'obra industria': once('INVERTIR:centro:INDUSTRIA'),
    'obra petroleo': once('INVERTIR:patagonia:PETROLEO'), 'obra mineria': once('INVERTIR:noa:MINERIA'),
  };

  // Paired impulse test - average difference against the untouched twin at several horizons.
  const impulse = ({ seeds = [1, 2, 3, 4, 5, 6], who = 'peron', diff = 1, only = null, at = [0, 1, 3, 6, 12, 18] } = {}) => {
    useQuiet(); const res = {};
    try {
      for (const seed of seeds) {
        const j = fresh(seed, who, diff); const H = at.at(-1); const base = trace(j, null, H, at);
        for (const [name, fn] of Object.entries(CASES)) {
          if (only && !only.includes(name)) continue;
          const tr = trace(j, fn, H, at); const acc = res[name] ||= {};
          for (const t of at) { const a = acc[t] ||= {}; for (const k of KEYS) a[k] = (a[k] || 0) + (tr[t][k] - base[t][k]) / seeds.length; if (tr[t].over) a.over = (a.over || 0) + 1; }
        }
      }
    } finally { G.useDb(0); }
    for (const n in res) for (const t in res[n]) for (const k in res[n][t]) res[n][t][k] = r2(res[n][t][k]);
    return res;
  };

  // Timing test - the same intervention applied at different months; effect on the final vote.
  const TIMED = {
    'aprobacion +10': shock('aprobacion', 10), 'inflacion -10': shock('inflacion', -10), 'trabajo +10': bud('TRABAJO', 10),
    'seguridad +10': bud('SEGURIDAD', 10), 'impuestos 20': once('IMPUESTOS:20'), 'DEVALUAR': once('DEVALUAR'), 'EMITIR': once('EMITIR'),
    'DNU precios congelados': once('DNU:precios-congelados'), 'DNU indec': once('DNU:intervenir-indec'), 'obra turismo': once('INVERTIR:buenos-aires:TURISMO'),
  };
  const timing = ({ seeds = [1, 2, 3, 4], who = 'peron', diff = 1, months = [6, 12, 18, 24, 30, 36, 40, 43, 44] } = {}) => {
    useQuiet(); const res = {};
    const cyc = () => G.dv().getFloat64(G.S() + 32, true);
    const finish = () => { while (cyc() < 44 && G.status() !== 2) step(); sync(); return G.q('Elecciones.Intencion'); };
    try {
      for (const seed of seeds) {
        const j = fresh(seed, who, diff, s => { s.usd = 60; s.estabilidad = 75; s.pesos = 80000; s.presupuesto.TRABAJO = 18; });
        G.load(j); const saves = {};
        while (cyc() < 44 && G.status() !== 2) { if (months.includes(cyc())) saves[cyc()] = G.json(); step(); }
        const base = finish();
        for (const [n, fn] of Object.entries(TIMED)) for (const m of months) {
          if (!saves[m]) continue; G.load(saves[m]); fn(0);
          const a = res[n] ||= {}; a[m] = (a[m] || 0) + (finish() - base) / seeds.length;
        }
      }
    } finally { G.useDb(0); }
    for (const n in res) for (const m in res[n]) res[n][m] = r2(res[n][m]);
    return res;
  };

  // Probes - direct readings of engine formulas and one-step effects.
  const probes = () => {
    const o = {};
    G.newGame(1, 'peron', 0); BOT.drain(IDLE, Math.random);
    let s = G.state();
    o.inicio = { pesos: s.pesos, usd: s.usd, es: s.estabilidad, ap: r2(s.aprobacion), inf: s.inflacion, br: s.brecha, fin: G.q('Elecciones.Fin'), leg: G.q('Elecciones.CicloLegislativas'), camp: G.q('Elecciones.CicloCampania'), desgaste: G.q('Elecciones.Desgaste') };
    step();
    const j = G.json();
    const delta = a => {
      G.load(j); const x = G.state(); x.brecha = 40; x.pesos = 50000; x.estabilidad = 60; x.aprobacion = 60; G.load(x); const p = G.state();
      const ok = G.avail(a); if (ok !== true) return ok; G.act(a); const q = G.state(); const d = {};
      for (const k of ['pesos', 'usd', 'estabilidad', 'aprobacion', 'inflacion', 'brecha', 'corrupcion', 'causasJudiciales']) if (Math.abs(q[k] - p[k]) > 0.01) d[k] = r2(q[k] - p[k]);
      for (const f in q.facciones) if (Math.abs(q.facciones[f] - p.facciones[f]) > 0.01) d[f] = r2(q.facciones[f] - p.facciones[f]);
      return d;
    };
    o.acciones = {};
    for (const a of ['EMITIR', 'DEVALUAR', 'CEPO', 'AUDITAR', 'MESA_DIALOGO', 'TOMAR_DEUDA:3', 'VENDER_EMPRESA:correo', 'IMPUESTOS:35', 'RETENCIONES:AGRO:30', 'INVERTIR:noa:TURISMO', 'INVERTIR:noa:PETROLEO']) o.acciones[a] = delta(a);
    o.laffer = {}; for (const t of [10, 20, 25, 30, 35, 40, 45, 50]) o.laffer[t] = r2(G.call('Presupuesto.ImpuestosEfectivos', G.D(), t));
    o.mediosAgresivos = {}; for (const v of [30, 39, 41, 59, 61, 80]) { G.load(j); const x = G.state(); x.facciones.MEDIOS = v; G.load(x); o.mediosAgresivos[v] = !!G.q('Stats.MediosAgresivos'); }
    o.antagonismo = {}; for (const [i, f] of ['MILITARES', 'CAMPO', 'INDUSTRIA', 'MEDIOS', 'IZQUIERDA', 'DERECHA', 'ECOLOGISTAS'].entries()) {
      G.load(j); const p = G.state().facciones; G.q('Facciones.MoverFavor', i, 10); const q = G.state().facciones; o.antagonismo[f] = {};
      for (const k in q) if (Math.abs(q[k] - p[k]) > 0.01) o.antagonismo[f][k] = r2(q[k] - p[k]);
    }
    o.obras = {}; for (const d of [0, 1, 2]) { G.newGame(1, 'peron', d); o.obras[d] = ['AGRO', 'MINERIA', 'PETROLEO', 'INDUSTRIA', 'TURISMO', 'CONOCIMIENTO'].map((t, i) => [t, Math.round(G.q('Territorio.CostoInvertir', 0, i)), Math.round(G.q('Territorio.CostoInvertir', 1, i)), G.q('Territorio.PlazoInvertir', i)]); }
    o.presidentes = {};
    for (const who of ['peron', 'menem', 'cefelina', 'nestor', 'alfonsin', 'duhalde', 'milanga', 'de-la-rua']) {
      G.newGame(1, who, 1); BOT.drain(IDLE, Math.random); const a = BOT.snap(G.state()); step(); s = G.state();
      o.presidentes[who] = { ...a, pbi: Math.round(s.pbiUltimoTick), gasto: r2(G.call('Presupuesto.GastoSobreIngresos(ContentDb,GameState)', G.D(), G.S())), bal: r2(s.balanceUsdHistory[0]), social: G.q1('Social.GastoSocial'), deuda: s.deuda?.aDevolver || 0, fmi: !!s.programaFMI };
    }
    // Decay of an approval surplus by difficulty.
    useQuiet(); o.desgasteAprob = {};
    for (const d of [0, 1, 2]) {
      const k = fresh(1, 'peron', d); const at = [0, 1, 2, 3, 6, 9, 12, 18];
      const b = trace(k, null, 18, at), t = trace(k, shock('aprobacion', 25), 18, at);
      o.desgasteAprob[d] = at.map(i => [i, r2(t[i].ap - b[i].ap)]);
    }
    // Expectations with and without activity.
    const k = fresh(1, 'peron', 1); const at = [0, 6, 12, 18];
    const busy = trace(k, null, 18, at), idle = {};
    G.load(k); for (let t = 0; t <= 18; t++) { if (at.includes(t)) idle[t] = BOT.snap(G.state()); G.tick(); BOT.drain(IDLE, Math.random); }
    o.inaccion = at.map(i => [i, idle[i].ex, busy[i].ex, idle[i].ap, busy[i].ap]);
    // Determinism and replay of the engine log.
    G.useDb(0);
    const a = BOT.run({ seed: 5, diff: 1 }), b = BOT.run({ seed: 5, diff: 1 });
    o.determinista = JSON.stringify(a) === JSON.stringify(b);
    return o;
  };

  window.LAB = { impulse, timing, probes, CASES: Object.keys(CASES) };
  return 'lab ready';
})()
