// Inputs - headless engine, December save and static map.
const fs = require('fs');
const path = require('path');

// Browser shims - inert globals so the bundle loads offline without storage or network.
const mem = new Map();
const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), key: () => null, length: 0 };
const noop = () => {};
globalThis.localStorage = storage;
globalThis.sessionStorage = storage;
globalThis.location = { href: 'https://localhost/jugar/', search: '', origin: 'https://localhost', pathname: '/jugar/', hash: '', hostname: 'localhost' };
globalThis.matchMedia = () => ({ matches: false, addEventListener: noop, addListener: noop });
globalThis.addEventListener = noop;
globalThis.removeEventListener = noop;
globalThis.fetch = () => Promise.reject(new Error('offline'));
globalThis.window = globalThis;
globalThis.document = { addEventListener: noop, removeEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {}, getContext: () => null, setAttribute: noop, appendChild: noop }), documentElement: { style: {} }, body: { appendChild: noop, style: {} }, head: { appendChild: noop }, visibilityState: 'visible', referrer: '' };

// Engine handle - simulation entry points from the trimmed bundle.
const E = require('./engine.gen.cjs');
const SAVE = fs.readFileSync(path.join(__dirname, '../extract/partida_ituzaingo_dic_completa.json'), 'utf8');
const MAP = JSON.parse(fs.readFileSync(path.join(__dirname, 'map.json'), 'utf8'));

// Map views - same projections the scene passes to each system.
const withPos = MAP.cuadras.filter((c) => c.x !== undefined && c.y !== undefined);
const luzCuadras = withPos.map((c) => ({ id: c.id, zone: c.zone, tierra: c.tierra, avenida: c.avenida, x: c.x, y: c.y }));
const srvCuadras = withPos.map((c) => ({ id: c.id, zone: c.zone, x: c.x, y: c.y }));

// Game loader - mirrors continueGame + syncCalles with a seeded rng.
function load(seed = 1, mutate, fresh = false) {
  const save = E.g0(JSON.parse(SAVE));
  if (mutate) mutate(save);
  const rng = new E.fl(E.gl('sim:' + seed));
  const s = E.Xs(E.He, fresh ? { ...save.setup, uid: 'sim' + seed, ...(typeof fresh === 'string' ? { sesgo: fresh } : {}) } : save.setup, rng.next);
  if (!fresh) for (const [k, sys] of Object.entries(E.m0(s))) if (save.state[k] !== undefined) sys.loadState(save.state[k]);
  s.rng = rng;
  s.clock.diferirCierre = true;
  s.mandate.deps.unaVuelta = true;
  s.entrevistas.existeEnMapa = (t, z) => !!MAP.existe[t + '|' + z];
  s.approval.setZones(MAP.zones);
  s.politics.setZones(MAP.zones);
  s.catastrofes.setGeografia(MAP.geo);
  s.calles.setCuadras(MAP.cuadras);
  s.alumbrado.setCuadras(luzCuadras);
  s.servicios.setMapa(MAP.puntos, MAP.edificios, srvCuadras);
  s.servicios.setSemaforos(MAP.semaforos);
  s.basurales.setBaldios(MAP.baldios.slice());
  s.clock.events.on('monthClosed', (e) => {
    const a = s.approval.getState();
    s.logros.cierreDeMes({
      zonas: s.approval.getZones().map((n) => ({ id: n.id, nombre: n.nombre, aprobacion: a.byZone[n.id] ?? a.global })),
      aprobacion: a.global, control: a.controlPolitico, resultado: e.resultado, pendientes: e.pendientes,
      inauguradas: s.works.list().filter((n) => n.estado === 'inaugurada' && !n.fueraDeCupo).length,
      catastrofeReciente: s.engine.elapsedMonths - s.catastrofes.ultimoMes <= 1,
      turbias: s.entrevistas.decisionesTurbias, mesesJugados: s.engine.elapsedMonths,
    });
    s.mandate.actualizarLogros();
  });
  return s;
}

// Public API - engine entry points and loader.
module.exports = { E, MAP, load };
