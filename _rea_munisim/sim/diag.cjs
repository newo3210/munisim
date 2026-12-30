// Diagnostic run - traces a passive game and attributes gains to their source.
const { load, E } = require('./harness.cjs');
const { Bot, snap } = require('./bot.cjs');
const { sum } = require('./valuer.cjs');
const s = load(3);
const bot = new Bot(s, { passive: true }, 3);
const src = {};
let tag = 'other';
const add = (k, d) => { src[tag + ':' + k] = (src[tag + ':' + k] ?? 0) + d; };
const wrap = (o, m, t) => { const f = o[m].bind(o); o[m] = (...a) => { const p = tag; tag = typeof t === 'function' ? t(...a) : t; try { return f(...a); } finally { tag = p; } }; };
const ap0 = s.approval.adjustApproval.bind(s.approval), ct0 = s.approval.adjustControlPolitico.bind(s.approval), op0 = s.politics.ajustarOposicion.bind(s.politics);
s.approval.adjustApproval = (...a) => { const b = s.approval.getState().global; ap0(...a); add('ap', s.approval.getState().global - b); };
s.approval.adjustControlPolitico = (...a) => { const b = s.approval.getState().controlPolitico; ct0(...a); add('ct', s.approval.getState().controlPolitico - b); };
s.politics.ajustarOposicion = (...a) => { const b = s.politics.oposicion.fuerza; op0(...a); add('op', s.politics.oposicion.fuerza - b); };
wrap(s.events, 'resolveInternal', (id) => { const e = s.events.getPending().find((x) => x.id === id); return e?.resueltoPor ? 'team' : 'me'; });
wrap(s.elenco, 'onCierre', 'cast'); wrap(s.politics, 'onMonth', 'pol'); wrap(s.buenasNoticias, 'tirar', 'good');
wrap(s.entrevistas, 'terminar', 'int'); wrap(s.mandate, 'onMonthClosed', 'mand');
const dec = {};
while (!s.mandate.resultado) {
  s.clock.openMonth(); s.buenasNoticias.tirar(); bot.month();
  for (let i = 0; i < 60 && !s.clock.cierrePendiente; i++) {
    const ev = s.events.getPending().find((e) => !e.delegadoA);
    if (!ev) break;
    const o = bot.decide(ev);
    const k = ev.templateId + '/' + o.id;
    (dec[k] ??= { n: 0, v: bot.v.option(ev, o), c: JSON.stringify(o.consequences) }).n++;
    s.events.resolve(ev.id, o.id); s.clock.afterDecision(); bot.tick();
  }
  s.clock.closeMonth();
  if (s.engine.elapsedMonths % 3 === 0) {
    const h = s.budget.getHistory().at(-1);
    console.log(JSON.stringify(Object.fromEntries(Object.entries(snap(s)).map(([k, v]) => [k, Math.round(v)]))), 'inc', Math.round(sum(h.income) / 1e6), 'sp', Math.round(sum(h.spending) / 1e6), 'adj', Math.round(h.adjustments.reduce((a, b) => a + b.amount, 0) / 1e6), JSON.stringify(s.elenco.estado.map((e) => Math.round(e.relacion))));
  }
}
console.log(src);
console.log(s.budget.secretarias.map((k) => k + ' ' + s.budget.fundingRatio(k).toFixed(2)).join(' '));
Object.entries(dec).sort((a, b) => b[1].v * b[1].n - a[1].v * a[1].n).slice(0, 25).forEach(([k, d]) => console.log(d.n, d.v.toFixed(2), k, d.c));
console.log(Object.values(dec).reduce((a, d) => a + d.n, 0));
const agg = {};
for (const h of s.budget.getHistory().slice(12)) for (const a of h.adjustments) { const k = a.reason.slice(0, 30); agg[k] = (agg[k] ?? 0) + a.amount / 1e6; }
console.log(Object.entries(agg).sort((a, b) => b[1] - a[1]).slice(0, 12));
