// Peek - prevention charge, late-game choices and a few event details.
const { load } = require('./harness.cjs');
const { Valuer } = require('./valuer.cjs');
const src = require('fs').readFileSync(__dirname + '/../v0109/jugar-C4kqwak3.js', 'utf8');
const at = (t, b, a, from = 0) => { const i = src.indexOf(t, from); console.log(`\n=== ${t} @${i}\n` + (i < 0 ? '' : src.slice(i - b, i + a))); };
at('amenaza.prevenir()', 400, 400, 1300000);
at('corrupto', 100, 200, 1250000);
at('relacionPeriodistaMala', 100, 150, 1250000);
at('get enCurso', 0, 200);
const s = load(1);
for (const id of ['dilema-paro-municipal', 'dilema-hipermercado', 'dilema-deuda-provincia', 'oposicion-denuncia', 'entrevista-radio', 'empresario-campana', 'dilema-relleno-sanitario', 'pedido-coima']) {
  const e = s.data.events.find((x) => x.id === id);
  console.log(id, JSON.stringify(e.options.map((o) => [o.label, o.consequences.map(({ reason, secretaria, ...r }) => r)])));
}
console.log(JSON.stringify(s.data.elenco.personajes ?? Object.keys(s.data.elenco)).slice(0, 800));
console.log(String(s.politics.probabilidadConfrontar), String(s.politics.confrontarOposicion));
console.log(String(s.amenaza.onCierre));

// Late choices - same ranking with two months left.
Object.defineProperty(s.mandate, 'mesesParaEleccion', { get: () => 2 });
Object.defineProperty(s.mandate, 'impacto', { get: () => 2 });
const v = new Valuer(s);
const ctx = { ...s.events.generationContext({ date: s.engine.currentDate, elapsedMonths: s.engine.elapsedMonths }), random: () => 0.5 };
for (const id of ['dilema-paritaria', 'dilema-paro-municipal', 'dilema-recorte-transferencias', 'dilema-patrulleros-o-luces', 'dilema-linea-colectivo', 'dilema-hipermercado', 'dilema-deuda-provincia', 'dilema-relleno-sanitario', 'actualizacion-tasas', 'pedido-coima', 'oposicion-denuncia', 'entrevista-radio']) {
  const t = s.events.templates.get(id);
  const inst = { ...t.build({ ...ctx, forced: { zoneId: '0641001001' } }), templateId: id };
  console.log('LATE', id, inst.options.map((o) => `${v.option(inst, o).toFixed(2)} ${o.label}`).join(' | '));
}
