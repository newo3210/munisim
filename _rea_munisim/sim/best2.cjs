// Ablation - separates the plan's routine from its stricter decision filters.
const B = require('./best.cjs');
const p = { ...B['l:plan3'] };
module.exports = {
  'l:base': B['l:base'],
  'l:routine': { ...p, clean: false, fixedWeight: 0 },
  'l:routineClean': { ...p, fixedWeight: 0 },
  'l:routineFix': { ...p, clean: false },
  'l:filters': { ...B['l:base'], clean: true, fixedWeight: 1 },
  'l:incomeOnly': { ...B['l:base'], income: true },
  's:base': B['s:base'],
  's:routine': { ...B['s:plan'], clean: false, fixedWeight: 0 },
  's:routine1': { ...B['s:plan'], clean: false, fixedWeight: 0, perMonth: 1 },
};
