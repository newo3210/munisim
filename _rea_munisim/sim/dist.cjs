// Inputs - engine config and raw bundle.
const fs = require('fs');
const { E, MAP } = require('./harness.cjs');
const src = fs.readFileSync(__dirname + '/../v0109/jugar-C4kqwak3.js', 'utf8');
const cut = (a, b, c) => { const i = src.indexOf(a); console.log(`\n#### ${a}\n` + (i < 0 ? 'NF' : src.slice(i - b, i + c))); };
const all = (re, b, c, max = 15) => { let n = 0; for (const m of src.matchAll(new RegExp(re, 'g'))) { if (n++ >= max) break; console.log(`@${m.index}: ` + src.slice(m.index - b, m.index + c)); } };

// Scaling code - how a district reshapes the config.
cut('function rv(', 3000, 6000);
cut('J2={_nota', 0, 2500);
all('ajustesDistrito|\\.estrellas|complejidad|escalaReclamos|factorReclamos', 250, 350, 30);

// District table - metadata for every playable district.
console.log(Object.keys(E.He).join(','));
const p0 = E.He.partidos[0];
console.log(JSON.stringify(p0, (k, v) => Array.isArray(v) && v.length > 3 ? `[${v.length}] ` + JSON.stringify(v[0]) : v).slice(0, 3000));
console.log(JSON.stringify(MAP.zones));
console.log(JSON.stringify(JSON.parse(fs.readFileSync(__dirname + '/../extract/partida_ituzaingo_dic_completa.json')).setup));
