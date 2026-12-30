// Bundle loader - reads the 0.1.109 client.
const fs = require('fs');
const s = fs.readFileSync(__dirname + '/v0109/jugar-C4kqwak3.js', 'utf8');
const f = (n, a, b) => { const i = s.indexOf(n); return i < 0 ? 'MISSING ' + n : s.slice(i + a, i + b).replace(/\}([a-zA-Z_$][\w$]*\()/g, '}\n$1'); };

// Engine slices - actions, works, cabinet config, delegation and key events.
fs.writeFileSync(__dirname + '/extract/t4_ex.txt', [
  f('class Ex{', -500, 16000), f('class L2{', -400, 2400), f('O2={', 0, 2300), f('class $x{', 0, 4500),
  f('id:"deuda"', -600, 2200), f('id:"basural-baldio"', 0, 2200), f('id:"concejal-cobra-favor"', 0, 1500),
  f('id:"referente-cobra"', 0, 1300), f('id:"cargo-escandalo"', 0, 1300),
].join('\n=====\n'));

// Mass pothole repair - every usage of the masivo option.
let i = -1; const o = [];
while ((i = s.indexOf('.masivo', i + 1)) >= 0) o.push(s.slice(i - 600, i + 900));
fs.writeFileSync(__dirname + '/extract/t4_masivo.txt', o.join('\n=====\n'));
