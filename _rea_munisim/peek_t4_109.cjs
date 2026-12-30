// Bundle loader - reads the 0.1.83 client once for all lookups.
const fs = require('fs');
const s = fs.readFileSync(__dirname + '/v0109/jugar-C4kqwak3.js', 'utf8');

// Lookup list - needle, chars before, chars after, max hits.
const needles = [
  ['ajusteVotos', 300, 700, 4],
  ['cajaVsInicial:', 600, 2500, 2],
  ['isInDeficit', 200, 300, 3],
  ['getGestion:', 200, 600, 2],
  ['ajusteZona:', 100, 500, 2],
  ['rindeDecisiones', 300, 500, 4],
  ['rindeDesde', 100, 600, 3],
  ['costoPolitico', 200, 1200, 4],
  ['cobrabilidadPorAprobacion', 300, 900, 3],
  ['multiplicadorMinimo', 300, 600, 3],
  ['votosPorCumplida', 400, 900, 4],
  ['callesMalasPct', 300, 600, 4],
  ['basuralesActivos', 300, 600, 4],
  ['oscurasPct', 300, 600, 4],
  ['costoSalida', 100, 900, 3],
  ['dismissalImpact(e)', 100, 2500, 1],
  ['bonusEfectivo(e)', 800, 1800, 1],
  ['monthsUntilTasasUpdate', 300, 700, 3],
  ['ingresoMensual:()=>', 2500, 3500, 1],
  ['desgastePorMandato', 400, 600, 1],
  ['eleccion(){', 0, 900, 1],
];

// Slice writer - dumps each match with context to a text file.
let out = '';
for (const [n, b, a, max] of needles) {
  let p = 0, k = 0;
  while (k < max) {
    const i = s.indexOf(n, p);
    if (i < 0) break;
    out += `\n\n==== ${n} #${++k} @${i}\n` + s.slice(Math.max(0, i - b), i + a);
    p = i + a;
  }
  if (!k) out += `\n\n==== ${n} MISSING`;
}
fs.writeFileSync(__dirname + '/extract/t4_slices_109.txt', out);
console.log('ok', out.length);

