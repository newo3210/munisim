// Automatic player for Ingobernable - values event options and runs a monthly routine on the real engine.
(() => {
  // Catalogs - events, requests and court cases taken from the loaded game content.
  const byId = i => Object.fromEntries(JSON.parse(CONTENT[i]).map(e => [e.id, e]));
  const EV = byId(0), PED = byId(12), EXP = byId(16);
  const TAGS = ['AGRO', 'MINERIA', 'PETROLEO', 'INDUSTRIA', 'TURISMO', 'CONOCIMIENTO'];
  const NET_USD = { AGRO: 2.7, MINERIA: 1.7, PETROLEO: 2.8, INDUSTRIA: -0.6, TURISMO: 1.3, CONOCIMIENTO: 0.7 };
  const CARDS_WIN = ['G', 'D', 'E', 'A', 'M', 'B', 'C', 'F', 'H', 'I', 'J', 'L', 'K'];
  const CARDS_LOSE = ['H', 'A', 'B', 'C', 'E', 'F', 'D', 'G'];
  const GOAL = { peron: 'B', menem: 'B', cefelina: 'B', milanga: 'A', duhalde: 'A', nestor: 'A', alfonsin: 'A', 'de-la-rua': 'A' };

  // Seeded RNG - independent stream for the bot's own random choices.
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const shuffle = (a, R) => a.map(x => [R(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);

  // Default policy - the "orderly" player; experiments override single fields.
  const BASE = {
    events: 'value', invest: 1, investFrom: 1, investUntil: 30, reserve: 3000, tags: ['AGRO', 'TURISMO', 'PETROLEO', 'MINERIA'],
    budget: null, follow: 0, followMax: 12, tax: 25, autoTax: true, ret: null, copart: 2, caba: 3.5,
    requests: 'smart', campaign: 'full', rallies: 6, audit: 45, table: 55, laws: ['blanqueo'],
    devalue: 60, cepo: 'auto', emit: false, debt: 0, sell: false, decrees: [], dirty: false, fmi: 'pay', rescue: true, adapt: true,
  };

  // President-specific tweaks - only applied when policy.adapt is on.
  const ADAPT = {
    menem: { sell: 'deficit', fmi: 'ignore' },
    cefelina: { ret: { AGRO: 15 } },
    'de-la-rua': { devalueNow: 0, table: 70 },
    duhalde: { devalueNow: 0, copartMin: 30 },
    alfonsin: { decrees: [{ id: 'precios-congelados', if: ['inflacion', 40] }] },
    nestor: { fmi: 'asap' },
    milanga: { audit: 40 },
  };

  // Event valuation - converts each effect into approximate "points of survival".
  const valEffect = (e, s, k = 1) => {
    const d = e.delta || 0;
    if (e.tipo === 'RESOURCE') {
      if (e.target === 'usd') return k * d * (s.usd < 15 ? 1.6 : s.usd < 40 ? 0.8 : s.usd < 100 ? 0.35 : 0.1);
      return k * d / 1000 * (s.pesos < 4000 ? 1.6 : s.pesos < 15000 ? 0.7 : 0.3);
    }
    if (e.tipo === 'STAT') {
      const w = {
        estabilidad: s.estabilidad < 30 ? 2.5 : s.estabilidad < 55 ? 1.5 : s.estabilidad > 85 ? 0.4 : 0.9,
        aprobacion: s.aprobacion < 30 ? 2.2 : s.ciclo % 45 >= 36 ? 1.8 : s.aprobacion < 50 ? 1.3 : 0.8,
        inflacion: s.inflacion > 25 ? -1.2 : -0.5,
        corrupcion: s.corrupcion > 30 ? -0.9 : -0.5,
        causasJudiciales: s.causasJudiciales > 40 ? -1.3 : -0.6,
        brecha: -0.4, expectativas: -0.6, educacion: s.educacion > 80 ? -0.3 : 0.6,
      }[e.target] ?? 0;
      return k * d * w;
    }
    if (e.tipo === 'FACCION') {
      const f = s.facciones[e.faccion] ?? 50;
      let w = f < 30 ? 0.9 : f < 45 ? 0.5 : 0.2;
      if (e.faccion === 'MILITARES') w *= f < 35 ? 2 : 1.2;
      if (e.faccion === 'MEDIOS') w = f < 65 ? 0.7 : 0.3;
      return k * d * w;
    }
    if (e.tipo === 'ENTITY_STAT') return k * d * (e.selector?.tipo === 'ALL' ? 1 : 0.3) * (e.stat === 'contaminacion' ? -0.3 : 1);
    if (e.tipo === 'ADD_TAG' || e.tipo === 'UPGRADE_RESOURCE') return 5 * k;
    if (e.tipo === 'SET_FLAG') return { 'la-programadora': 30, cepoForzado: -10, corralito: -5 }[e.flag] ?? 0;
    if (e.tipo === 'SPECIAL') return { PAGAR_DEUDA: 100, REFINANCIAR_DEUDA: 50, DEFAULT_DEUDA: -1000, RESCATAR_EMPRESA: s.pesos > 12000 ? 3 : -5, CERRAR_EMPRESA: -6, MALVENDER_EMPRESA: -3, CAMPANIA: 100, RETIRO: -100, REELECCION: 100 }[e.key] ?? 0;
    return 0;
  };
  const valMacro = m => {
    if (!m) return 0;
    const n = m.duracionCiclos?.[0] ?? 6, x = m.modifiers || {};
    let v = (x.estabilidadDelta || 0) + (x.aprobacionDelta || 0) * 1.2 - (x.inflacionDelta || 0) - (x.corrupcionDelta || 0) * 0.7 + (x.educacionDelta || 0) * 0.5;
    v += ((x.pesosGenMult ?? 1) - 1) * 4 - ((x.usdConsMult ?? 1) - 1) * 6;
    for (const u of Object.values(x.usdGenMult || {})) v += (u - 1) * 2;
    return v * Math.min(n, 20);
  };
  const valOption = (o, s, pol) => {
    let v = 0;
    for (const e of o.efectosInmediatos || []) v += valEffect(e, s);
    const df = o.efectosDiferidos;
    if (df) for (const e of df.efectos || []) v += valEffect(e, s, (s.ciclo % 45) + df.enCiclos > 45 && !pol.lookahead ? 0 : 0.8);
    v += valMacro(o.macroEffect);
    if (pol.dirty) for (const e of o.efectosInmediatos || []) if (e.target === 'corrupcion' || e.target === 'causasJudiciales') v -= valEffect(e, s) * 1.3;
    return v;
  };

  // Event ordering - ranked option ids for one event.
  const rank = (id, s, pol, R) => {
    const ops = EV[id].opciones, ids = ops.map(o => o.id);
    if (id === 'vas-por-la-reeleccion') return ['B', 'A'];
    if (id === 'elecciones') return ['B', 'A'];
    if (id === 'pago-deuda') return ['A', 'B', 'C'];
    if (id.startsWith('compromiso-')) return [pol.goal || GOAL[s.politicoId] || 'A', 'A', 'B'];
    if (pol.events === 'random') return shuffle(ids, R);
    if (id === 'legislativas-ganadas') return CARDS_WIN;
    if (id === 'legislativas-perdidas') return CARDS_LOSE;
    if (id === 'discurso-promesa') return ['A', 'C', 'H'];
    if (id === 'discurso-culpa') return s.herenciaUsos > 0 ? ['D', 'B'] : ['B', 'F', 'D'];
    if (id === 'discurso-alabanza') return s.facciones.MILITARES < 30 ? ['A', 'H'] : ['H', 'A'];
    if (pol.events === 'mixed' && R() < 0.5) return shuffle(ids, R);
    return ops.map(o => [o.id, valOption(o, s, pol)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  };
  const drain = (pol, R, log) => {
    for (let n = 0; n < 12 && G.status() === 1; n++) {
      const s = G.view(); const id = s.eventQueue[0];
      if (!id || !EV[id]) break;
      let ok = rank(id, s, pol, R).find(o => G.resolve(id, o));
      if (!ok) { if (!G.resolve(id, '~')) break; ok = '~'; }
      if (log) log.push(id + ':' + ok);
    }
  };

  // Action wrapper - counts successful actions and swallows engine refusals.
  const act = (a, cnt) => { try { const r = G.act(a); if (r) { const k = a.split(':')[0]; cnt[k] = (cnt[k] || 0) + 1; } return r; } catch { return false; } };
  const ratio = () => G.call('Presupuesto.GastoSobreIngresos(ContentDb,GameState)', G.D(), G.S());

  // Monthly routine - budget, taxes, investment, governors, emergencies and campaign.
  const routine = (s, pol, cnt, mem) => {
    if (pol.idle) { if (pol.onlyCampaign) campaign(s, pol, cnt); return; }
    const c = s.ciclo, m = c % 45, P = s.presupuesto;
    const setB = (k, v) => { v = Math.max(0, Math.round(v * 2) / 2); if (Math.abs((P[k] || 0) - v) >= 0.5 && act(`PRESUPUESTO:${k}:${v}`, cnt)) P[k] = v; };
    const firms = () => s.empresas.filter(e => e.estado === 'ESTATAL').sort((a, b) => a.eficiencia - b.eficiencia);
    const sellOne = () => { const e = firms()[0]; if (e && act('VENDER_EMPRESA:' + e.id, cnt)) { e.estado = 'PRIVADA'; return true; } return false; };

    // Opening moves.
    if (!mem.init) {
      mem.init = true;
      if (pol.budget) for (const [k, v] of Object.entries(pol.budget)) setB(k, typeof v === 'string' ? P[k] + +v : v);
      if (pol.ret) for (const [k, v] of Object.entries(pol.ret)) act(`RETENCIONES:${k}:${v}`, cnt);
      if (pol.tax !== 25) act(`IMPUESTOS:${pol.tax}`, cnt);
      if (pol.cepo === 'always' && !s.cepoActivo) act('CEPO', cnt);
      if (pol.debt) act('TOMAR_DEUDA:' + pol.debt, cnt);
      if (s.difficulty !== 'FACIL' && pol.caba != null) act('COPARTICIPACION_CABA:' + pol.caba, cnt);
      mem.b1 = { ...P };
    }
    if (pol.devalueNow != null && c >= pol.devalueNow && !mem.dev) mem.dev = act('DEVALUAR', cnt);
    if (pol.sell) { const e = firms()[0]; if (e && (pol.sell === 'all' || e.eficiencia < 40)) sellOne(); }

    // Budget tracking - keeps social spending near expectations.
    if (pol.follow != null && c > 1 && c >= (pol.followFrom || 0)) {
      const social = P.EDUCACION + P.SALUD + P.TRABAJO + (P.JUBILACIONES || 0);
      const base = mem.b1.TRABAJO;
      setB('TRABAJO', Math.min(base + pol.followMax, Math.max(base, P.TRABAJO + (s.expectativas + pol.follow - social))));
    }
    if (pol.boost && m === pol.boost[0]) setB(pol.boost[2] || 'TRABAJO', P[pol.boost[2] || 'TRABAJO'] + pol.boost[1]);
    if (s.difficulty !== 'FACIL' && pol.copart != null && (c === 0 || c % 3 === 1)) {
      const v = Math.max(pol.copartMin || 0, Math.round(G.q('Coparticipacion.CoparticipacionExigida') + pol.copart));
      if (v !== s.coparticipacion) act('COPARTICIPACION:' + v, cnt);
    }

    // Fiscal control - taxes cover deficits; IMF targets cap total spending.
    if (pol.autoTax && c > 1 && c % 2 === 0) {
      const r = ratio();
      if (r > 99 && s.impuestos < 35) act('IMPUESTOS:' + Math.min(35, s.impuestos + 2), cnt);
      else if (r < 85 && s.impuestos > pol.tax) act('IMPUESTOS:' + Math.max(pol.tax, s.impuestos - 1), cnt);
    }
    const F = s.programaFMI;
    if (F && pol.fmi !== 'ignore') {
      const owed = G.q('Fmi.SaldoFMI') + (s.deuda ? s.deuda.aDevolver : 0);
      if ((pol.fmi === 'asap' || F.revisionesCaidas >= 1 || F.revisionesAprobadas >= 3) && s.usd > owed + 10 && act('CANCELAR_FMI', cnt)) s.programaFMI = null;
      else if (F.proximaRevision - c <= 1) {
        let over = G.q1('Fmi.DeficitFiscal') - F.metaDeficitMax;
        for (const k of ['INFRAESTRUCTURA', 'IMPORTACIONES', 'EDUCACION']) if (over > 0) { const cut = Math.min(P[k], Math.ceil(over)); setB(k, P[k] - cut); over -= cut; }
        if (s.usd < F.metaReservasMin + 2 && (F.revisionesCaidas >= 1 || pol.fmi === 'strict')) {
          if (!sellOne() && !s.deuda && !act('TOMAR_DEUDA:' + (F.metaReservasMin - s.usd > 4 ? 2 : 1), cnt)) act('DEVALUAR', cnt);
        }
      }
    }

    // Investment - best net dollars per peso first, limited by cash and committed instalments.
    if (pol.invest && m >= pol.investFrom && m <= pol.investUntil && (s.usd < (pol.investCap || 1e9))) {
      const surplus = s.ingresosUltimoTick - s.gastoPublicoUltimoTick - s.operacionUltimoTick;
      let committed = G.q1('Territorio.CuotasComprometidas');
      const cands = [], term = {};
      for (const e of s.entidades) for (const r of e.recursos) {
        if (!pol.tags.includes(r.tag) || r.nivel >= r.potencial) continue;
        if (e.obras.some(o => o.enConstruccion && o.tag === r.tag)) continue;
        const ti = TAGS.indexOf(r.tag);
        const cost = G.q('Territorio.CostoInvertir', r.nivel, ti), t = term[ti] ??= G.q('Territorio.PlazoInvertir', ti);
        if (m + t > 42) continue;
        const gain = pol.rankBy === 'order' ? 10 - pol.tags.indexOf(r.tag) - r.nivel : NET_USD[r.tag] * (45 - m - t) / cost;
        cands.push({ a: `INVERTIR:${e.id}:${r.tag}`, cost, gain, q: G.q('Territorio.CuotaInvertir', r.nivel, ti) });
      }
      cands.sort((a, b) => b.gain - a.gain);
      let n = 0;
      for (const k of cands) {
        if (n >= 2) break;
        const room = Math.max(0, surplus) * pol.invest + Math.max(0, s.pesos - pol.reserve - 2000) / 8;
        if (committed + k.q > room || s.pesos < k.cost * 0.2 + pol.reserve) continue;
        if (act(k.a, cnt)) { committed += k.q; s.pesos -= k.cost * 0.2; n++; }
      }
    }

    // Governors and courts.
    for (const p of s.pedidos) {
      const d = PED[p.pedidoId]; const e = s.entidades.find(x => x.id === p.entidadId);
      let yes = pol.requests === 'all';
      if (pol.requests === 'smart') {
        const free = !p.costo && !d.aceptar.cuotas;
        yes = d.categoria !== 'NEGOCIADO' && (free || ((e.lealtad < 70 || d.rechazar.local?.aprob < 0 || d.rechazar.especial || d.rechazar.temporal) && s.pesos > p.costo + 2000));
        if (p.pedidoId === 'la-foto' && s.aprobacion < 40) yes = false;
        if (p.pedidoId === 'promocion-industrial') yes = s.usd > 40;
      }
      if (pol.requests !== 'ignore' && !act(`PEDIDO:${p.uid}:${yes ? 'SI' : 'NO'}`, cnt) && yes) act(`PEDIDO:${p.uid}:NO`, cnt);
    }
    for (const x of s.expedientes) {
      const d = EXP[x.expedienteId];
      const ops = d.opciones.map(o => [o.id, (o.efectos || []).reduce((a, e) => a + valEffect(e, s), 0) - (o.costoUsd ? 8 : 0) - (o.costoPbi ? 2 : 0) + (o.especial === 'reactivarObra' ? 3 : 0)]).sort((a, b) => b[1] - a[1]);
      for (const [o] of ops) if (act(`EXPEDIENTE:${x.uid}:${o}`, cnt)) break;
    }

    // Levers - laws, audits, dialogue table, foreign exchange and emergencies.
    if (m === 1) for (const l of pol.laws) act('LEY:' + l, cnt);
    if (pol.negotiate) for (const l of s.leyes) if (!l.sancionada && s.pesos > 6000) act('NEGOCIAR_VOTOS:' + l.leyId, cnt);
    if (pol.audit && s.corrupcion > pol.audit && s.pesos > G.q('Actions.CostoAuditar') + 500) act('AUDITAR', cnt);
    if (pol.table && (s.estabilidad < pol.table || (pol.tableAt != null && m >= pol.tableAt))) act('MESA_DIALOGO', cnt);
    if (pol.skill !== false && (s.politicoId !== 'alfonsin' || s.facciones.MILITARES < 35) && (s.politicoId !== 'cefelina' || s.facciones.MEDIOS > 45 || s.estabilidad < 40)) act('HABILIDAD', cnt);
    for (const d of pol.decrees) if (m >= (d.at || 1) && (!d.if || s[d.if[0]] > d.if[1])) act('DNU:' + d.id, cnt);
    const bal = s.balanceUsdHistory?.at(-1) ?? 0;
    if (pol.devalue && s.brecha > pol.devalue && m < 36) act('DEVALUAR', cnt);
    if (pol.cepo === 'auto') { if (!s.cepoActivo && s.usd < 8 && bal < 0) act('CEPO', cnt); else if (s.cepoActivo && (s.usd > 30 || s.brecha > 40)) act('CEPO', cnt); }
    if (pol.cepo === 'never' && s.cepoActivo) act('CEPO', cnt);
    if (pol.rescue && s.usd < 5 && bal < 0 && !sellOne() && !act('DEVALUAR', cnt) && !s.deuda) act('TOMAR_DEUDA:2', cnt);
    if (pol.rescue && s.deuda && s.deuda.cicloVencimiento - c <= 2 && s.usd < s.deuda.aDevolver) { if (!sellOne()) act('DEVALUAR', cnt); }
    if (pol.emit || (pol.rescue && s.pesos < 300 && s.deudaInterna > 15)) act('EMITIR', cnt);
    if (pol.dirty) {
      if (s.causasJudiciales > 50) act('SOBORNO', cnt);
      for (const f in s.facciones) if (s.facciones[f] < 25) act('CARPETAZO:' + f, cnt);
      act('CARTELIZAR:TRABAJO', cnt); act('CARTELIZAR:SALUD', cnt);
    }
    if (pol.atn && s.difficulty === 'REALISTA' && s.pesos > 3000) { const e = [...s.entidades].sort((a, b) => a.lealtad - b.lealtad)[0]; if (e.lealtad < 45) act('ATN:' + e.id, cnt); }

    campaign(s, pol, cnt);
  };

  // Campaign - rallies in the most populated districts, promises and electoral spending.
  function campaign(s, pol, cnt) {
    if (!s.campania || !pol.campaign) return;
    const ents = [...s.entidades].sort((a, b) => b.poblacion - a.poblacion);
    if (pol.campaign !== 'promises') for (const e of ents.slice(0, pol.rallies)) if (e.aprobacion < 97) act('ACTO:' + e.id, cnt);
    if (pol.campaign === 'full' || pol.campaign === 'promises') { act('GASTO_ELECTORAL', cnt); act('PROMESA_EXTRA', cnt); }
  }

  // Snapshot - compact monthly indicators.
  const r1 = x => x == null ? null : Math.round(x * 10) / 10;
  const wavg = (s, f) => { let a = 0, w = 0; for (const e of s.entidades) { a += f(e) * e.poblacion; w += e.poblacion; } return a / w; };
  const sat = s => wavg(s, e => { let a = 0, w = 0; for (const g of e.pueblo) { a += g.satisfaccion * g.peso; w += g.peso; } return a / w; });
  const snap = s => ({
    c: s.ciclo, ap: r1(s.aprobacion), es: r1(s.estabilidad), inf: r1(s.inflacion), br: r1(s.brecha), usd: r1(s.usd), $: Math.round(s.pesos),
    ex: r1(s.expectativas), co: r1(s.corrupcion), ca: r1(s.causasJudiciales), edu: r1(s.educacion), di: r1(s.deudaInterna), sat: r1(sat(s)),
    dev: r1(G.q1('Stats.DesarrolloPromedio')), vote: r1(G.q('Elecciones.Intencion')), loy: r1(wavg(s, e => e.lealtad)), cong: r1(G.q('Congreso.Propios')),
    med: r1(s.facciones.MEDIOS), mil: r1(s.facciones.MILITARES), fmin: r1(Math.min(...Object.values(s.facciones))),
  });
  const policy = (who, p = {}) => ({ ...BASE, ...((p.adapt ?? true) ? ADAPT[who] : {}), ...p });

  // Run one or more mandates - returns outcome, final indicators and optional series.
  const run = ({ seed, pol: who = 'peron', diff = 1, policy: p = {}, series = false, events = false, terms = 1 }) => {
    const pol = policy(who, p), R = rng(seed * 7919 + 13), cnt = {}, mem = {}, log = events ? [] : null, ser = [], votes = [];
    G.newGame(seed, who, diff);
    drain(pol, R, log);
    let s = G.view(), pre = null, mid = null, term = 1;
    const max = 45 * terms;
    for (let i = 0; i < max && G.status() !== 2; i++) {
      routine(s, pol, cnt, mem);
      if (series && i % 3 === 0) ser.push(snap(s));
      if (s.ciclo === 38) mid = snap(s);
      if (s.ciclo % 45 === 44) pre = snap(s);
      G.tick();
      const now = G.dv().getFloat64(G.S() + 40, true);
      if (now > term) { votes.push(r1(G.view().ultimaVotacion)); term = now; if (term > terms) break; }
      drain(pol, R, log);
      s = G.view();
    }
    s = G.view();
    const won = s.mandato > terms;
    const end = won ? 'REELECTO' : (s.collapseReason || 'EN_CURSO');
    const out = { seed, end, c: s.ciclo, terms: s.mandato - 1, leg: r1(s.ultimasLegislativas), vote: r1(s.ultimaVotacion), score: G.score(), mid, fin: won && pre ? pre : snap(s), cnt };
    if (terms > 1) out.votes = votes;
    if (series) out.ser = ser;
    if (log) out.log = log;
    return out;
  };
  window.BOT = { run, BASE, ADAPT, EV, drain, rng, snap, routine, policy, valOption, sat, wavg };
  return 'bot ready';
})()
