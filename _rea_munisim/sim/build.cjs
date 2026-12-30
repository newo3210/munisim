// Inputs - original client bundle and exported map data.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'v0109/jugar-C4kqwak3.js'), 'utf8');
const mun = fs.readFileSync(path.join(root, 'v0109/municipios-DadzXt31.js'), 'utf8');

// Engine slice - keeps the simulation code and drops Phaser, UI, cloud and telemetry.
const start = src.indexOf('const Nr=globalThis');
const end = src.indexOf('const hM="');
const body = src.slice(start, end);
const munList = mun.slice(mun.indexOf('y=[{id:') + 2, mun.lastIndexOf('];export') + 1);
const imports = [...src.slice(0, start).matchAll(/import\{([^}]*)\}/g)].flatMap((m) => m[1].split(',').map((p) => p.split(' as ').pop()));
const stubs = imports.map((n) => `${n}=${n === 'Br' ? '24' : n === 'Td' ? munList : '()=>{}'}`).join(',');
const api = 'Xs,He,m0,lx,cx,rx,n0,fl,gl,Js,g0,Ua,At';
fs.writeFileSync(path.join(__dirname, 'engine.gen.cjs'), `const ${stubs};${body}\nmodule.exports={${api}};`);

// Map export - unwraps the CDP dump of the static map inputs.
const dump = process.argv[2];
if (dump) fs.writeFileSync(path.join(__dirname, 'map.json'), JSON.parse(fs.readFileSync(dump, 'utf8')).result.value);
