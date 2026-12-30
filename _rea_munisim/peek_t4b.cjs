// Bundle loader - reads the 0.1.109 client.
const fs = require('fs');
const s = fs.readFileSync(__dirname + '/v0109/jugar-C4kqwak3.js', 'utf8');

// Range finder - locates a class or function and writes a slice.
const find = (n) => s.indexOf(n);
const dump = (name, from, len) => fs.writeFileSync(`${__dirname}/extract/t4_${name}.txt`, s.slice(from, from + len).replace(/\}([a-zA-Z_$][\w$]*\()/g, '}\n$1'));

// Engine and config slices - politics, works, streets, cabinet, consequences.
dump('cfg', find('N2={'), find('vt={juego') - find('N2={'));
dump('budget', find('class ux{'), 7000);
dump('conseq', find('function wx('), 6000);
dump('npc', find('dismissalImpact(e){') - 3500, 8000);
dump('rosca', find('class zx{'), 14000);
dump('mandato', find('class Tx{'), 9000);
dump('calles', find('class Pa{'), 9000);
dump('luz', find('class Wx{'), 6000);
dump('basura', find('class Zx{'), 4000);
dump('amenaza', find('get votos()') - 2500, 4000);
dump('wire', 1376000, 22000);
dump('mandcfg', 903000, 6000);
const r = find('atenciones:');
dump('roscacfg', r - 3500, 9000);
const a = find('maxEnCurso:');
dump('acciones', a - 200, 40000);
const p = find('id:"fotomultas"');
dump('proy', p - 1500, 4000);
const e = find('id:"amenaza-deuda-2"');
dump('deuda2', e, 2500);
console.log(['class zx{','class Tx{','class Pa{','class Wx{','class Zx{','class L2{','function wx(','get votos()','atenciones:','maxEnCurso:'].map(n=>n+' '+find(n)).join('\n'));
