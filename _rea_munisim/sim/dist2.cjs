// Inputs - engine config and raw bundle.
const fs = require('fs');
const { E, MAP } = require('./harness.cjs');
const src = fs.readFileSync(__dirname + '/../v0109/jugar-C4kqwak3.js', 'utf8');
const out = [];
const log = (...a) => out.push(a.map((x) => typeof x === 'string' ? x : JSON.stringify(x)).join(' '));
const cut = (a, b, c) => { const i = src.indexOf(a); log(`\n#### ${a}\n` + (i < 0 ? 'NF' : src.slice(i - b, i + c))); };
const all = (re, b, c, max = 15) => { log(`\n#### ${re}`); let n = 0; for (const m of src.matchAll(new RegExp(re, 'g'))) { if (n++ >= max) break; log(`@${m.index}: ` + src.slice(m.index - b, m.index + c)); } };

// Scaling code - formulas and consumers of the district factors.
cut('function Xd(', 1500, 2500);
cut('function e0(', 500, 2500);
all('function Id\\(|Id=', 1500, 800, 2);
all('escalaMontos|escalaReclamos|factorMontos', 150, 200, 60);
all('\\.complejidad|complejidad\\?|\\.estrellas|estrellas\\b(?!:)', 300, 400, 20);
all('f2\\b', 300, 500, 5);
all('eventosPorMesMin|rutinaPorMesMin|diasPorDecision', 300, 700, 8);
all('presupuestoCuadras\\(', 100, 600, 3);
all('setZones\\(', 300, 900, 8);
all('this\\.deps\\.partido|deps\\.distrito|esCiudad', 200, 300, 10);
all('"distrito"|distrito:\\d|\\{distrito:', 100, 100, 5);
all('poblacion\\(\\)', 300, 500, 5);

// District-specific content - catastrophes, council, interviews.
log('\n#### catastrofes', E.He.catastrofes);
log('\n#### concejo', { ...E.He.rosca.concejo });
log('\n#### rosca', { ...E.He.rosca, concejo: undefined });
log('\n#### medios', E.He.entrevistas.medios);
log('\n#### approval', E.He.approval);
log('\n#### budget', E.He.budget);
log('\n#### mandato', E.He.mandato);
log('\n#### operativos', E.He.acciones.operativos);
const ids = E.He.municipios.map((m) => m.id).concat(['la-matanza', 'tigre']);
for (const k of Object.keys(E.He)) {
  if (['partidos', 'municipios', 'catastrofes'].includes(k)) continue;
  const s = JSON.stringify(E.He[k]);
  const hits = [...new Set(ids)].filter((id) => s.includes(`"${id}"`));
  if (hits.length) log('hits', k, hits);
}
log('geo', MAP.geo);
fs.writeFileSync(__dirname + '/dist2.txt', out.join('\n'));
