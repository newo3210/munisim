// Bundle loader - reads the 0.1.109 client.
const fs = require('fs');
const s = fs.readFileSync(__dirname + '/v0109/jugar-C4kqwak3.js', 'utf8');
const all = (n, a, b, max = 6) => { const o = []; let i = -1; while ((i = s.indexOf(n, i + 1)) >= 0 && o.length < max) o.push(`@${i} ` + s.slice(Math.max(0, i + a), i + b)); return `#### ${n}\n` + o.join('\n----\n'); };

// Wiring slices - how the scene builds, loads and saves the engine.
const out = [
  all('function m0(', 0, 3500, 1),
  all('=Xs(', -800, 2500, 4),
  all('Xs(', -300, 600, 8),
  all('this.systems=', -500, 3000, 2),
  all('setCuadras(', -600, 1200, 4),
  all('setBaldios(', -400, 400, 3),
  all('medirJugada', -600, 1500, 3),
  all('class fl{', -300, 600, 1),
  all('function rv(', 0, 3000, 1),
];
fs.writeFileSync(__dirname + '/extract/sim_wire.txt', out.join('\n\n'));

// Engine slices - mandate, clock, events, interviews, cast, campaign.
const sl = (n, len) => { const i = s.indexOf(n); return `#### ${n}\n` + s.slice(i, i + len).replace(/\}([a-zA-Z_$][\w$]*\()/g, '}\n$1'); };
fs.writeFileSync(__dirname + '/extract/sim_eng.txt', [
  sl('class Tx{', 14000), sl('closeMonth(){', 3500), sl('class bx{', 9000), sl('class _x{', 5000),
  sl('class px{', 1500), sl('class sx{', 2000), sl('function Js(', 500), sl('function Qt(', 300),
].join('\n\n'));
fs.writeFileSync(__dirname + '/extract/sim_eng2.txt', [
  sl('rechazar(){const e=this.pend', 7000), sl('class Bx{', 6000), sl('class Dx{', 9000), sl('class Gx{', 3000), sl('class tM{', 2500), sl('class Yx{', 5000),
].join('\n\n'));
console.log(s.slice(-300));
const save = JSON.parse(fs.readFileSync(__dirname + '/extract/partida_ituzaingo_dic_completa.json', 'utf8'));
console.log(Object.keys(save), JSON.stringify(save).slice(0, 1200));
