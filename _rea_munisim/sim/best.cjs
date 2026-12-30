// Combined plan - the levers that paid off, tested together from a fresh start.
const F = require('./final.cjs');
const base = { ...F['s:base'], fresh: true };
const loose = { ...F['l:base'], fresh: true };
const plan = {
  promises: ['plazas', 'camaras', 'caja'], income: true, prevent: true, every: 1, clean: true, fixedWeight: 1,
  mix: ['mejorar-plaza', 'veredas', 'ciclovia', 'plaza', 'mejorar-escuela'], perMonth: 2, reserve: 0.5,
  hold: 2, holdFrom: 12, push: 1, ads: true, adsReserve: 1.5, lateSpend: { at: 1, pct: 30, areas: ['hacienda', 'seguridad', 'desarrolloSocial'], min: 1.5 },
};
const out = {
  's:base': base,
  's:prom': { ...base, promises: plan.promises },
  's:plan': { ...base, ...plan },
  's:planSalud': { ...base, ...plan, promises: ['salud', 'plazas', 'camaras'] },
  's:planLimpia': { ...base, ...plan, promises: ['plazas', 'limpia', 'caja'] },
  's:planBlock': { ...base, ...plan, works: 'cheap', blocks: 1, perMonth: 4 },
  's:planNoInc': { ...base, ...plan, income: false },
  's:planNoPrev': { ...base, ...plan, prevent: false },
  's:planDirty': { ...base, ...plan, clean: false },
  's:planNoFix': { ...base, ...plan, fixedWeight: 0 },
  'l:base': loose,
  'l:plan': { ...loose, ...plan },
  'l:plan3': { ...loose, ...plan, every: 3 },
  'c:base': { ...F['c:base'], fresh: true },
  'c:plan': { ...F['c:base'], fresh: true, ...plan, every: 0, pauta: 'always', tax: 'always' },
};
for (const o of ['peronista', 'radical', 'pro', 'izquierda', 'independiente']) out['l:' + o] = { ...loose, ...plan, every: 3, fresh: o };
module.exports = out;
