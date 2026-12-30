// Inputs - engine config and raw bundle.
const fs = require('fs');
const { E, MAP } = require('./harness.cjs');
const src = fs.readFileSync(__dirname + '/../v0109/jugar-C4kqwak3.js', 'utf8');
const out = [];
const log = (...a) => out.push(a.map((x) => typeof x === 'string' ? x : JSON.stringify(x)).join(' '));
const cut = (a, b, c) => { const i = src.indexOf(a); log(`\n#### ${a}\n` + (i < 0 ? 'NF' : src.slice(i - b, i + c))); };
const setup = JSON.parse(fs.readFileSync(__dirname + '/../extract/partida_ituzaingo_dic_completa.json')).setup;

// District table - stars, inputs and effective scaling per district.
const rows = E.He.partidos.map((p) => {
  const m = p.meta, c = m.complejidad, L = p.zonas?.localidades ?? [];
  const rng = new E.fl(E.gl('x'));
  const s = E.Xs(E.He, { ...setup, municipio: p.id }, rng.next);
  const d = s.data, con = d.rosca.concejo;
  const tot = L.reduce((a, z) => a + (z.poblacion ?? 0), 0);
  return { id: p.id, st: c.estrellas, idx: c.indice, comp: Object.values(c.componentes).join('/'), pc: c.presupuestoPerCapita, pop: m.poblacion.total, zc: c.zonas, z: L.length,
    rec: d.ritmo.escalaReclamos.toFixed(2), ev: d.ritmo.eventosPorMesMin + '-' + d.ritmo.eventosPorMesMax, ru: d.ritmo.rutinaPorMesMin + '-' + d.ritmo.rutinaPorMesMax,
    mg: (d.budget.saldoInicial / E.He.budget.saldoInicial / d.budget.escalaMontos).toFixed(2),
    con: con.bancas + '/' + con.mayoria + ' ' + con.bloques.map((b) => b.bancas).join(','),
    maxz: (Math.max(...L.map((z) => z.poblacion ?? 0)) / tot).toFixed(2),
    tipo: m.presupuesto.tipo, keys: Object.keys(p).join(','), zk: Object.keys(p.zonas ?? {}).join(','),
    road: (m.estadisticas.roadTiles / (m.poblacion.total / 180232) / 1).toFixed(0) };
}).sort((a, b) => b.st - a.st || b.idx - a.idx);
rows.forEach((r) => log(Object.values(r).join(' | ')));
log(E.He.municipios.filter((m) => !m.disponible).map((m) => m.id));
log(E.He.municipios[0]);
log(E.He.partidos.filter((p) => p.zonas?.cortes || p.zonas?.antes).map((p) => ({ id: p.id, k: Object.keys(p.zonas), c: JSON.stringify(p.zonas.cortes ?? p.zonas.antes).slice(0, 400), l: JSON.stringify(p.zonas.localidades[0]).slice(0, 300) })));

// Engine details - consequences, clock, politics, catastrophes, dumps.
cut('function wx(', 0, 3500);
cut('class kx', 0, 6000);
cut('class zx', 0, 1200);
cut('onMonthClosed', 0, 10);
cut('porReferenteOpositor', 0, 10);
const i = src.indexOf('.porReferenteOpositor'); log(src.slice(i - 2500, i + 2500));
cut('class Gx', 0, 2500);
cut('class Zx', 0, 2500);
cut('function dv(', 0, 400);
cut('{label:e.dele', 0, 1200);
log(Object.fromEntries(Object.entries(MAP).map(([k, v]) => [k, Array.isArray(v) ? [v.length, v[0]] : Object.entries(v).slice(0, 2)])));
log(E.He.campana.promesas);
log(E.He.acciones.obras.tipos.filter((t) => t.gestion || t.noEn || t.cuadras).map((t) => ({ id: t.id, g: t.gestion, noEn: t.noEn, c: t.cuadras })));
log(E.He.acciones.obras.inauguracion ?? Object.keys(E.He.acciones.obras));
fs.writeFileSync(__dirname + '/dist3.txt', out.join('\n'));
