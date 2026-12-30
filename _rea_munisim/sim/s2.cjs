// Calibration - less diligent players and fresh starts.
const h = { screen: true, noise: 1.2, talkNoise: 1.8, every: 2, refTarget: 75, pauta: 'always', tax: 'always', cabinet: false, works: 'mix', perMonth: 1, blocks: 10, reserve: 0.4 };
const casual = { ...h, slip: 0.3, talkNoise: 3, every: 3, taxShare: 0.7 };
const c = { reserve: 0.4 };
module.exports = {
  'h:base': h,
  'h:slip3': { ...h, slip: 0.3 },
  'h:slip5': { ...h, slip: 0.5 },
  'h:casual': casual,
  'h:casual6': { ...casual, slip: 0.5 },
  'h:max3': { ...h, maxDec: 3 },
  'h:noinc': { ...h, noIncome: true },
  'h:fresh': { ...h, fresh: true },
  'h:freshinc': { ...h, fresh: true, income: true },
  'h:freshcas': { ...casual, fresh: true },
  'h:freshst': { ...c, fresh: true, income: true, streets: true, infraReserve: 0.1, shock: { at: 48, cash: 500 } },
  'c:base': { ...c, fresh: true },
  'c:inc': { ...c, fresh: true, income: true },
  'c:rand': { fresh: true, passive: true, random: true },
  'c:light3': { ...c, light: true, lightFrom: 3, lightBatch: 3 },
};
