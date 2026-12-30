// Bundle loader - reads the 0.1.109 client.
const fs = require('fs');
const s = fs.readFileSync(__dirname + '/v0109/jugar-C4kqwak3.js', 'utf8');
const all = (n, a, b, max = 4) => { const o = []; let i = -1; while ((i = s.indexOf(n, i + 1)) >= 0 && o.length < max) o.push(`@${i} ` + s.slice(Math.max(0, i + a), i + b)); return `#### ${n}\n` + o.join('\n----\n'); };

// Module shape - imports, exports and where the UI starts.
console.log(s.length);
console.log(s.slice(0, 800));
console.log((s.match(/import[^;]{0,200}from"[^"]+"/g) || []).slice(0, 10));
console.log((s.match(/export\{[^}]*\}/g) || []));
console.log(fs.readFileSync(__dirname + '/v0109/index.html', 'utf8').match(/<script[^>]*>/g));

// Decision and launch call sites - UI-side rules around engine calls.
fs.writeFileSync(__dirname + '/extract/sim_ui.txt', [
  all('.afterDecision()', -700, 300), all('.lanzarObra(', -900, 400, 6), all('lx(', -500, 300), all('cx(', -400, 200),
  all('.prevenir()', -500, 300, 2), all('hs={', 0, 200, 1), all('faltas(){', 900, 4500, 1), all('function au(', 0, 3500, 1),
  all('function Lx(', 0, 1500, 1), all('cumple(e,o){', -200, 1500, 2), all('const Br=', -50, 100, 1), all('Br=24', -50, 100, 1),
].join('\n\n'));
