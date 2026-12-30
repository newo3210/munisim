// Inputs - engine config.
const { E } = require('./harness.cjs');

// Condition paths - which variables gate events.
const paths = {};
const walk = (o) => { if (o && typeof o === 'object') { if (o.path) paths[o.path] = (paths[o.path] ?? 0) + 1; Object.values(o).forEach(walk); } };
walk(E.He.events); walk(E.He.amenazas); walk(E.He.campana);
console.log(paths);
console.log(JSON.stringify(E.He.amenazas.amenazas.map((a) => ({ id: a.id, ...Object.fromEntries(Object.entries(a).filter(([k]) => !['opciones', 'obras', 'etapas', 'colapso', 'textos'].includes(k))) }))).slice(0, 3000));
console.log(E.He.municipios.filter((m) => m.jurisdiccion !== 'municipio'));
console.log(JSON.stringify(E.He.acciones.inauguracion));
console.log(E.He.partidos.filter((p) => /Estimado/.test(p.meta.presupuesto.tipo)).map((p) => p.id + ': ' + p.meta.presupuesto.fuente).join('\n'));
const evs = E.He.events.filter((e) => e.weight > 0 && !e.rutina);
let g = 0, z = 0;
for (const e of evs) for (const o of e.options) for (const c of o.consequences) if (c.kind === 'approval') c.zone ? z++ : g++;
console.log({ evs: evs.length, g, z });
