// Bundle loader - reads the 0.1.109 client.
const fs = require('fs');
const s = fs.readFileSync(__dirname + '/v0109/jugar-C4kqwak3.js', 'utf8');
const fmt = (t) => t.replace(/\}([a-zA-Z_$][\w$]*\()/g, '}\n$1');
const sl = (n, a, b) => { const i = s.indexOf(n); return `#### ${n} @${i}\n` + (i < 0 ? '' : fmt(s.slice(Math.max(0, i + a), i + b))); };

// Engine wiring - the full systems factory.
fs.writeFileSync(__dirname + '/extract/sim_xs.txt', sl('function Xs(', 0, 21600));

// Scene wiring - load, map sync and month flow.
fs.writeFileSync(__dirname + '/extract/sim_scene.txt', [
  sl('continueGame(e){', 0, 3500), sl('syncCalles(){', -200, 2500), sl('wireSystems(e){', 0, 7500),
  sl('closeMonth(){', -4500, 0), sl('buenasNoticias.tirar()', -1500, 800), sl('existeEnMapa(e,o){', 0, 600),
  sl('class Vx{', 0, 4500), sl('.prevenir()', -1500, 0), sl('rechazar(){const e=this.pend', -3500, 0),
].join('\n\n'));

// Works UI - which works can be launched and where.
fs.writeFileSync(__dirname + '/extract/sim_obrasui.txt', [
  sl('lanzarObra:(r,c)=>{', -6000, 6500), sl('hayMasivo(', -300, 600), sl('lanzarCuadras(e=!1){', -3500, 0),
  sl('onIgnore:e=>', 300, 300), sl('avisoCaja(e){', 0, 800), sl('puedeCajonear', -300, 300),
].join('\n\n'));
console.log(s.slice(-400));
