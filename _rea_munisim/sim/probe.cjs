// Smoke test - loads the save and plays passively to the end.
const { E, MAP, load } = require('./harness.cjs');
const fs = require('fs');
const s = load(1);
const j = (x) => JSON.stringify(x);
console.log(j(s.data.partida), j(s.approval.getState()), j(s.mandate.encuesta()), j(s.mandate.encuesta(true)));
console.log(j(s.calles.resumen()), j(s.alumbrado.zona()), j(s.campana.estado()), j(s.amenaza.st), j(s.clock.saveState()).slice(0, 300));
console.log(j(MAP.sample), Object.entries(MAP.mejoras).map(([k, v]) => k + ':' + v.length).join(' '), j(MAP.mejoras['mejorar-plaza']?.[0]));
console.log(j(s.works.list().map((w) => [w.tipo.id, w.zone, w.estado, w.avance])), j(s.approval.zoneBonus));
console.log(j(s.budget.projectNextMonth()), s.budget.factorMontos, s.data.budget.saldoInicial, s.budget.tasasPercentToCatchUp, s.budget.monthsUntilTasasUpdate);
console.log(j(s.budget.secretarias.map((k) => [k, s.budget.fundingRatio(k)])), j(s.npcs.getSecretarios().map((n) => [n.secretaria, n.nombre, n.gestion])));

// Config dump - catalogs needed to design strategies.
const kinds = {};
for (const ev of s.data.events) for (const o of [...ev.options, ...(ev.pasado?.options ?? []), { consequences: ev.ignorar ?? [] }]) for (const c of o.consequences) (kinds[c.kind] ??= { n: 0, ex: [] }).n++ < 3 && kinds[c.kind].ex.push(c);
const d = s.data;
fs.writeFileSync(__dirname + '/cfg.json', JSON.stringify({
  kinds, anios: d.mandato.anios, derrotas: d.mandato.derrotas, campana: { ...d.campana, epilogos: 0 }, amenaza: s.amenaza.def(),
  rosca: d.rosca, approval: d.approval, budget: d.budget, costo: d.costoPolitico, npc: { ...d.npc, nombres: 0, apellidos: 0 },
  elenco: { deltas: d.elenco.deltas, efectos: d.elenco.efectos, deriva: d.elenco.deriva }, cronica: d.cronica.promesas,
  ent: { rechazar: d.entrevistas.rechazar, tope: d.entrevistas.topeImagen, f: d.entrevistas.factorAprobacion, medios: d.entrevistas.medios, silencio: d.entrevistas.silencio, hizoMal: d.entrevistas.hizoMal, meses: d.entrevistas.mesesEntre },
  calles: d.calles, luz: d.alumbrado, pend: d.pendientes, ritmo: d.ritmo, deleg: d.delegacion, srv: d.servicios,
}, null, 1));

// Passive run - always picks the first option to time the engine.
const t = Date.now();
while (!s.mandate.resultado) {
  s.clock.openMonth(); s.buenasNoticias.tirar();
  let ev;
  while (!s.clock.cierrePendiente && (ev = s.events.getPending().find((e) => !e.delegadoA))) { s.events.resolve(ev.id, ev.options[0].id); s.clock.afterDecision(); }
  s.clock.closeMonth();
}
console.log('ms', Date.now() - t, j({ ...s.mandate.resultado, desglose: 0 }));
