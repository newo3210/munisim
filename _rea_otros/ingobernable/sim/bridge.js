// Engine bridge - runs inside the page and exposes the game's own simulation methods to JS.
(() => {
  const E = __X.e, T = E.__indirect_function_table, IMP = __X.imp;
  __X.M.pauseMainLoop();

  // Method table - short "Class.Method" names mapped to indirect-table slots.
  const K = {};
  for (const k in MAP) { const n = k.split('(')[0]; (K[n] ||= []).push(MAP[k]); K[k] = [MAP[k]]; }
  const u32 = () => new Uint32Array(E.memory.buffer);
  const u8 = () => new Uint8Array(E.memory.buffer);
  const dv = () => new DataView(E.memory.buffer);

  // Managed strings - allocate and read UTF-16 strings in engine memory.
  const rd = p => {
    if (!p) return null;
    const n = u32()[(p >> 2) + 2]; const v = new Uint16Array(E.memory.buffer, p + 12, n); let r = '';
    for (let i = 0; i < n; i += 8192) r += String.fromCharCode.apply(null, v.subarray(i, i + 8192));
    return r;
  };

  // Guarded call - turns managed exceptions into JS errors and restores the stack.
  const call = (n, ...a) => {
    const m = K[n]; if (!m) throw Error('no method ' + n);
    const [x, s] = m[0]; const inv = IMP['invoke_' + s];
    if (!inv) return T.get(x)(...a, 0);
    __X.threw = 0;
    const r = inv(x, ...a, 0);
    if (__X.threw) { __X.threw = 0; throw Error(n + ': managed exception'); }
    return r;
  };
  const str = s => { const p = call('String.FastAllocateString', s.length); const v = new Uint16Array(E.memory.buffer, p + 12, s.length); for (let i = 0; i < s.length; i++) v[i] = s.charCodeAt(i); return p; };

  // Root slots - keep managed objects reachable for the collector.
  const roots = E.malloc(8192); new Uint8Array(E.memory.buffer, roots, 8192).fill(0);
  const keep = (i, p) => { u32()[(roots >> 2) + i] = p; return p; };
  const get = i => u32()[(roots >> 2) + i];
  const buf = roots + 4096, buf2 = roots + 6144;

  // Content loading - builds a ContentDb from the game's JSON catalogs.
  const loadDb = (content, slot = 0) => {
    const ps = content.map((c, i) => keep(100 + i, str(c)));
    keep(slot, call('ContentDb.Load', ...ps));
    ps.forEach((_, i) => keep(100 + i, 0));
    return slot;
  };
  loadDb(CONTENT, 0);
  let db = 0;
  const D = () => get(db), S = () => get(1);

  // Action parameters - parsed by the engine from "ACTION:param" strings.
  const parse = a => { call('Game.ParsearAccion', buf, str(a)); return u32()[buf >> 2]; };
  const arg = () => { u8().copyWithin(buf2, buf + 8, buf + 40); return buf2; };
  const avail = a => { const id = parse(a); const r = call('Actions.ActionAvailability', D(), S(), id, arg()); return u8()[r + 8] ? true : (rd(u32()[(r >> 2) + 3]) || 'no'); };
  const act = a => { if (avail(a) !== true) return false; const id = parse(a); call('Actions.DoAction', D(), S(), id, arg()); return true; };

  // Fast reader - copies the fields the bot needs straight from engine memory (offsets of build 1.3.8+e255fbd).
  const TAGS = ['AGRO', 'MINERIA', 'PETROLEO', 'INDUSTRIA', 'TURISMO', 'CONOCIMIENTO'];
  const CATS = ['EDUCACION', 'SALUD', 'TRABAJO', 'INFRAESTRUCTURA', 'IMPORTACIONES', 'SEGURIDAD', 'JUBILACIONES'];
  const FACS = ['MILITARES', 'CAMPO', 'INDUSTRIA', 'MEDIOS', 'IZQUIERDA', 'DERECHA', 'ECOLOGISTAS'];
  const DIFFS = ['FACIL', 'MEDIO', 'REALISTA'], FIRMS = ['ESTATAL', 'PRIVADA', 'CERRADA'];
  const ENDS = ['COLAPSO_ECONOMICO', 'DEFAULT_DEUDA', 'COLAPSO_SOCIAL', 'COLAPSO_EDUCATIVO', 'RETIRO_VICTORIOSO', 'RENUNCIA_HELICOPTERO', 'GOLPE_MILITAR', 'JUICIO_POLITICO', 'ESTALLIDO_SOCIAL', 'CRISIS_FEDERAL', 'PERDIO_ELECCIONES'];
  const NUMS = { ciclo: 32, mandato: 40, pesos: 72, usd: 80, estabilidad: 96, corrupcion: 104, educacion: 112, inflacion: 120, aprobacion: 128, expectativas: 136, brecha: 160,
    coparticipacion: 176, impuestos: 192, herenciaUsos: 304, deudaInterna: 520, gastoPublicoUltimoTick: 536, ingresosUltimoTick: 544, operacionUltimoTick: 560, causasJudiciales: 576 };
  const FMI = ['proximaRevision', 'metaDeficitMax', 'metaReservasMin', 'desembolso', 'revisionesAprobadas', 'revisionesCaidas'];
  const fast = () => {
    const U = u32(), B = u8(), V = dv(), p = S();
    const f = a => V.getFloat64(a, true), i = a => U[a >> 2], b = a => !!B[a];
    const list = (l, fn) => { const o = []; if (!l) return o; const arr = i(l + 8) + 16, n = i(l + 12); for (let k = 0; k < n; k++) o.push(fn(i(arr + 4 * k))); return o; };
    const dict = (d, names) => { const o = {}, arr = i(d + 12) + 16, n = i(d + 16); for (let k = 0; k < n; k++) { const e = arr + 24 * k; if (V.getInt32(e + 4, true) >= -1) o[names[i(e + 8)]] = f(e + 16); } return o; };
    const nd = a => b(a) ? f(a + 8) : undefined, ne = (a, names) => b(a) ? names[i(a + 4)] : undefined;
    const s = {};
    for (const k in NUMS) s[k] = f(p + NUMS[k]);
    Object.assign(s, { difficulty: DIFFS[i(p + 56)], politicoId: rd(i(p + 64)), campania: b(p + 288), cepoActivo: b(p + 448),
      ultimaVotacion: nd(p + 320), ultimasLegislativas: nd(p + 336), collapseReason: ne(p + 708, ENDS),
      facciones: dict(i(p + 380), FACS), presupuesto: dict(i(p + 504), CATS), eventQueue: list(i(p + 452), rd) });
    const d = i(p + 88), m = i(p + 376), h = i(p + 392);
    s.deuda = d ? { nivel: i(d + 8), recibido: f(d + 16), aDevolver: f(d + 24), cicloVencimiento: f(d + 32) } : null;
    s.programaFMI = m ? Object.fromEntries(FMI.map((k, j) => [k, f(m + 8 + 8 * j)])) : null;
    s.balanceUsdHistory = h && i(h + 12) ? [f(i(h + 8) + 16 + 8 * (i(h + 12) - 1))] : [];
    s.pedidos = list(i(p + 220), x => ({ uid: f(x + 8), pedidoId: rd(i(x + 16)), entidadId: rd(i(x + 20)), costo: f(x + 40) }));
    s.expedientes = list(i(p + 588), x => ({ uid: f(x + 8), expedienteId: rd(i(x + 16)) }));
    s.leyes = list(i(p + 660), x => ({ leyId: rd(i(x + 8)), sancionada: b(x + 32) }));
    s.empresas = list(i(p + 388), x => ({ id: rd(i(x + 8)), estado: FIRMS[i(x + 24)], eficiencia: f(x + 32) }));
    s.entidades = list(i(p + 384), e => ({ id: rd(i(e + 8)), lealtad: f(e + 56), poblacion: f(e + 96), aprobacion: f(e + 104),
      recursos: list(i(e + 16), r => ({ tag: TAGS[i(r + 8)], nivel: f(r + 16), potencial: f(r + 24) })),
      obras: list(i(e + 144), o => ({ tag: ne(o + 12, TAGS), enConstruccion: b(o + 112) })),
      pueblo: list(i(e + 172), g => ({ peso: f(g + 16), satisfaccion: f(g + 24) })) }));
    return s;
  };

  // Public API - lifecycle, state access and read-only probes.
  window.G = {
    call, str, rd, u32, u8, dv, keep, get, loadDb, D, S, fast,
    heap: () => window.U.GetMetricsInfo().usedWASMHeapSize / 1e6,
    useDb: i => { db = i; },
    newGame: (seed, pol, diff, compromiso = 1) => { keep(1, call('Game.NewGame', D(), seed, str(pol), diff, 0, compromiso)); },
    tick: () => call('Tick.RunTick', D(), S()),
    json: () => rd(call('Game.Serialize', S())),
    state: () => JSON.parse(rd(call('Game.Serialize', S()))),
    load: j => { keep(1, call('Game.Deserialize', str(typeof j === 'string' ? j : JSON.stringify(j)))); },
    view: fast,
    status: () => u32()[(S() >> 2) + 15],
    avail, act,
    resolve: (ev, op) => { try { keep(2, str(ev)); keep(3, str(op)); call('Game.ResolveEvent', D(), S(), get(2), get(3), 1); return true; } catch (e) { G.lastErr = String(e); return false; } },
    q: (n, ...a) => call(n, D(), S(), ...a),
    q1: (n, ...a) => call(n, S(), ...a),
    ent: id => call('Federal.Buscar', S(), str(id)),
    score: () => dv().getFloat64(call('Game.Score', D(), S()) + 8, true),
  };
  return 'ready';
})()
