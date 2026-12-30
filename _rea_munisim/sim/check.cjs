// Cross-check - same scripted play in Node and in the browser engine.
const script = `(s)=>{const out=[];s.clock.diferirCierre=true;s.mandate.deps.unaVuelta=true;while(!s.mandate.resultado){s.clock.openMonth();s.buenasNoticias.tirar();let ev,i=0;while(!s.clock.cierrePendiente&&i++<60&&(ev=s.events.getPending().find(e=>!e.delegadoA))){s.events.resolve(ev.id,ev.options[0].id);s.clock.afterDecision()}s.clock.closeMonth();const a=s.approval.getState();out.push([s.engine.elapsedMonths,a.global.toFixed(4),a.controlPolitico.toFixed(4),Math.round(s.budget.balance),s.politics.oposicion.fuerza.toFixed(3),s.mandate.encuesta(true).votos].join(','))}return out.join(';')}`;

// Comparison - replays the browser's save locally and reports the first divergence.
if (require.main === module) {
  const fs = require('fs');
  const { E, MAP } = require('./harness.cjs');
  const dump = JSON.parse(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).result.value);
  fs.writeFileSync(__dirname + '/check_browser.json', JSON.stringify(dump));
  const save = E.g0(JSON.parse(dump.raw));
  const s = E.Xs(E.He, save.setup, new E.fl(E.gl('sim:7')).next);
  for (const [k, y] of Object.entries(E.m0(s))) if (save.state[k] !== undefined) y.loadState(save.state[k]);
  const withPos = MAP.cuadras.filter((c) => c.x !== undefined && c.y !== undefined);
  s.approval.setZones(MAP.zones);
  s.politics.setZones(MAP.zones);
  s.catastrofes.setGeografia(MAP.geo);
  s.calles.setCuadras(MAP.cuadras);
  s.alumbrado.setCuadras(withPos.map((c) => ({ id: c.id, zone: c.zone, tierra: c.tierra, avenida: c.avenida, x: c.x, y: c.y })));
  s.servicios.setMapa(MAP.puntos, MAP.edificios, withPos.map((c) => ({ id: c.id, zone: c.zone, x: c.x, y: c.y })));
  s.servicios.setSemaforos(MAP.semaforos);
  s.basurales.setBaldios(MAP.baldios.slice());
  const a = eval(script)(s).split(';'), b = dump.out.split(';');
  fs.writeFileSync(__dirname + '/check_node.txt', a.join(';'));
  const i = a.findIndex((x, k) => x !== b[k]);
  console.log('months', a.length, b.length, 'first diff', i);
  if (i >= 0) console.log(a[i], '\n', b[i]);
  console.log(a.at(-1), '\n', b.at(-1));
}
