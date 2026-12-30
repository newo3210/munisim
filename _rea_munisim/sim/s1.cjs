// Pilot strategies - first look at spending levels.
const base = { reserve: 0.4 };
module.exports = {
  base,
  random: { passive: true, random: true },
  passive: { passive: true },
  noworks: { works: 'off', noWorks: true },
  cheap: { ...base, works: 'cheap' },
  value: { ...base, works: 'value' },
  valueA: { ...base, works: 'value', adaptive: true },
  big: { ...base, works: 'big', reserve: 0.2, gestiones: true, flagship: ['planta-reciclaje', 'parque-industrial'], money: 0.4, tax: false },
  bigPush: { ...base, works: 'big', reserve: 0.2, gestiones: true, money: 0.4, push: 48, ads: true, spend: 10 },
  light: { ...base, light: true },
  streets: { ...base, streets: true, streetsFrom: 20 },
  push: { ...base, push: 3, ads: true },
};
