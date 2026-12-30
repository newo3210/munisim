// Player profiles - full-information calculator and screen-only player.
const calc = { reserve: 0.4, works: 'mix', perMonth: 1, blocks: 10 };
const screen = { screen: true, noise: 1.2, talkNoise: 1.8, every: 2, refTarget: 75, pauta: 'always', tax: 'always', cabinet: false, works: 'mix', perMonth: 1, blocks: 10, reserve: 0.4 };
const loose = { ...screen, slip: 0.5, talkNoise: 3, every: 4, taxShare: 0.7, maxDec: 5 };

// Strategies - each one changes a single lever from the profile baseline.
const bigMix = ['caps', 'pluviales', 'polideportivo', 'monitoreo', 'mejorar-salud', 'mejorar-escuela'];
const high = { works: 'mix', mix: bigMix, perMonth: 4, reserve: 0.15, gestiones: true, flagship: ['planta-reciclaje', 'parque-industrial'], spend: 10, thrift: 0.5, money: 0.4, push: 6, ads: true };
const low = { works: 'none', reserve: 1.5, thrift: 4, money: 1.5 };
const S = {
  base: {},
  low,
  high,
  noExtra: { works: 'none' },
  noWorks: { works: 'off', noWorks: true },
  bigWorks: { mix: bigMix, perMonth: 4, reserve: 0.15 },
  fourWorks: { perMonth: 4, reserve: 0.15 },
  oneBlock: { works: 'cheap', blocks: 1, perMonth: 4 },
  gestiones: { gestiones: true },
  recycle: { flagship: ['planta-reciclaje'] },
  hospital: { flagship: ['hospital-municipal'] },
  spend10: { spend: 10 },
  spend20: { spend: 20 },
  cut10: { spend: -10 },
  surplus: { surplus: { keep: 0.03, max: 1.5 } },
  lateSpend: { lateSpend: { at: 2, pct: 30 } },
  lateHac: { lateSpend: { at: 1, pct: 30, areas: ['hacienda'] } },
  noTax: { tax: false },
  halfTax: { taxShare: 0.5 },
  taxCut: { taxCut: { at: 3, pct: 20 } },
  push1: { push: 1, ads: true },
  push3: { push: 3, ads: true },
  push12: { push: 12, ads: true },
  hold: { hold: 2 },
  noInaug: { inaug: false },
  noMeet: { reunion: false },
  noRosca: { rosca: false },
  noPauta: { pauta: false },
  noRefs: { refs: false },
  noFight: { confront: false, nego: false },
  noTalk: { noInterview: true, noDebate: false },
  noDebate: { noDebate: true },
  light: { light: true, lightFrom: 6, infraReserve: 0.2 },
  lightEarly: { light: true, infraReserve: 0.6 },
  streets: { streets: true, streetsFrom: 24, infraReserve: 0.2 },
  easyProm: { promises: ['salud', 'plazas', 'camaras'] },
  otherProm: { promises: ['caja', 'limpia', 'legado'] },
};

// Batch - every strategy on both profiles plus a few on a looser player.
const out = {};
for (const [k, v] of Object.entries(S)) out['s:' + k] = { ...screen, ...v };
out['s:cabinet'] = { ...screen, cabinet: true };
out['s:every1'] = { ...screen, every: 1 };
out['s:project'] = { ...screen, project: true };
out['s:passive'] = { ...screen, passive: true };
const calcKeys = ['base', 'low', 'high', 'noExtra', 'bigWorks', 'oneBlock', 'gestiones', 'recycle', 'spend10', 'cut10', 'surplus', 'lateSpend', 'noTax', 'push1', 'push3', 'hold', 'noRosca', 'noPauta', 'light', 'lightEarly', 'streets', 'easyProm'];
for (const k of calcKeys) out['c:' + k] = { ...calc, ...S[k] };
out['c:noCabinet'] = { ...calc, cabinet: false };
out['c:project'] = { ...calc, project: true };
for (const k of ['base', 'low', 'high', 'noExtra', 'spend10', 'cut10', 'noTax', 'push3', 'noRosca', 'noPauta', 'noDebate', 'light', 'easyProm', 'lateSpend']) out['l:' + k] = { ...loose, ...S[k] };
out['x:random'] = { passive: true, random: true };
out['x:calcPassive'] = { passive: true };
module.exports = out;
