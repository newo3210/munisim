// Chronicle - follows one seeded game to the election and logs its milestones.
const { E, load } = require('./harness.cjs');
const { Bot, snap } = require('./bot.cjs');
const S = require('./final.cjs');
const [key = 's:base', seedArg = '1'] = process.argv.slice(2);
const seed = +seedArg, cfg = S[key];
const s = load(seed, cfg.promises ? (sv) => { sv.state.campana.elegidas = cfg.promises; } : undefined);
const bot = new Bot(s, cfg, seed);
const log = [];
const say = (t) => log.push(`[m${s.engine.elapsedMonths} d${s.clock.day}] ${t}`);

// Listeners - notices, debate answers and late-campaign decisions.
s.clock.events.on('notice', (n) => { if (!/^Arrancó la obra|^Terminó la obra/.test(n.texto)) say(n.texto); });
const it = s.entrevistas, resp = it.responder.bind(it);
it.responder = (i) => {
  if (it.sesion && bot.dbg) { const q = it.preguntaActual(); say(`Q: ${q.texto ?? q.pregunta} -> ${q.respuestas[i]?.texto}`); }
  return resp(i);
};
const iv = bot.interview.bind(bot);
bot.interview = () => { bot.dbg = it.pend?.tema === 'debate'; if (bot.dbg) say('DEBATE ' + JSON.stringify(it.pend)); iv(); bot.dbg = false; };

// Loop - same sequence as the batch runner.
const r1 = (x) => Math.round(x * 10) / 10;
while (!s.mandate.resultado) {
  s.rng.loadState(E.gl(`sim:${seed}:${s.engine.elapsedMonths}`));
  s.clock.openMonth();
  s.buenasNoticias.tirar();
  bot.month();
  for (let i = 0; i < (cfg.maxDec ?? 60) && !s.clock.cierrePendiente; i++) {
    const open = s.events.getPending().filter((e) => !e.delegadoA && !e.cajoneado);
    if (!open.length) break;
    const ev = open.find((e) => e.templateId.startsWith('catastrofe-')) ?? open[0];
    const o = bot.decide(ev);
    if (s.engine.elapsedMonths >= 45 || /amenaza|dilema/.test(ev.templateId)) say(`D: ${ev.title} -> ${o.label}`);
    s.events.resolve(ev.id, o.id);
    s.clock.afterDecision();
    if (!s.clock.cierrePendiente) bot.tick();
  }
  bot.interview();
  s.clock.closeMonth();
  const leg = s.mandate.tomarLegislativa();
  if (leg) say('LEG ' + JSON.stringify(leg));
  const q = s.mandate.tomarTrimestre();
  if (q) say(`Q${q.anio}.${q.trimestre} ${q.nombre} ${q.ok} ${JSON.stringify(q.aporte ?? '')}`);
  const n = snap(s);
  console.log(Object.entries(n).map(([k, v]) => `${k}=${r1(v)}`).join(' '));
}

// Outcome - result, promises, epilogue and score breakdown.
console.log(log.join('\n'));
const r = s.mandate.resultado;
console.log(JSON.stringify({ ...r, desglose: r.desglose.map((d) => `${d.concepto} ${d.detalle}: ${d.puntos}`) }, null, 1));
console.log(JSON.stringify(s.campana.estado()), JSON.stringify(s.amenaza.st), s.amenaza.votos, s.campana.votosDebate);
try { console.log(JSON.stringify(s.campana.epilogo(r.gano))); } catch (e) { console.log('epi', String(s.campana.epilogo)); }
console.log(JSON.stringify(bot.stats), JSON.stringify(s.politics.oposicion), JSON.stringify(s.politics.listaReferentes));
console.log(JSON.stringify(s.elenco.estado));
