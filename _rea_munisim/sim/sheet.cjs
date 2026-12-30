// Vote sheet - value in election-day votes of each lever, measured on the engine.
const { E, load } = require('./harness.cjs');
const { sum } = require('./valuer.cjs');
const H = [36, 24, 12, 6, 3, 1];
const f = (x) => (Math.abs(x) < 0.005 ? '0' : x.toFixed(2));
const row = (name, fn) => console.log(name.padEnd(44) + H.map((h) => f(fn(h)).padStart(8)).join(''));
const s0 = load(1);
const inc0 = sum(s0.budget.projectNextMonth().income);
const incEnd = inc0 * 1.02 ** 36;
const perPeso = 4.5 / incEnd;
const M = (x) => Math.round(x / 1e6);
console.log('income now', M(inc0), 'end', M(incEnd), 'votes per 1000M end', f(perPeso * 1e9), 'cap', M(2 * incEnd));
const imp = (h) => (h <= 12 ? 2 : 1);
const keep = (h) => 0.88 ** h;
const smoke = (h) => 0.6 ** h * 0.88 ** h;
const grow = (h, k = 1.02) => Array.from({ length: h }, (_, i) => k ** (36 - h + i)).reduce((a, b) => a + b, 0);

// Direct effects - approval and control after drift.
console.log(''.padEnd(44) + H.map((h) => String(h).padStart(8)).join(''));
row('ap +1 real', (h) => 0.45 * keep(h));
row('ap -1 real', (h) => -0.45 * keep(h));
row('ct +1 real', (h) => 0.27 * keep(h));
row('decision ap +2 (level<=60)', (h) => 0.45 * 1 * imp(h) * keep(h));
row('decision ap -2', (h) => -0.45 * 2 * imp(h) * keep(h));
row('decision ct +2', (h) => 0.27 * 2 * imp(h) * keep(h));
row('smoke ap +1', (h) => 0.45 * smoke(h));
row('floor ap +1', (h) => 0.45 * (1 - keep(h)));
row('floor ct +1', (h) => 0.27 * (1 - keep(h)));
row('stream ap +1/month', (h) => 0.45 * 0.88 * (1 - keep(h)) / 0.12);
row('cash 1000M nominal', () => perPeso * 1e9);
row('cash 1000M ref', (h) => perPeso * 1e9 * 1.268 * 1.02 ** (36 - h));
row('fixed 100M/month ref', (h) => -perPeso * 1e8 * 1.268 * grow(h));

// Measured actions - applies each action to a fresh copy at a neutral approval level.
const level = (s, x) => { for (const z in s.approval.state.byZone) s.approval.state.byZone[z] = x; s.approval.recomputeGlobal(); };
const measure = (name, fn, x = 60) => {
  const s = load(1);
  level(s, x);
  s.clock.openMonth();
  level(s, x);
  const a = s.approval.getState().global, c = s.approval.getState().controlPolitico, o = s.politics.oposicion.fuerza, b = s.budget.balance;
  const n0 = s.budget.projectNextMonth().net, t0 = s.approval.getTargets();
  fn(s);
  const d = { ap: s.approval.getState().global - a, ct: s.approval.getState().controlPolitico - c, op: s.politics.oposicion.fuerza - o, cash: s.budget.balance - b, smoke: s.approval.aprobacionComprada, net: s.budget.projectNextMonth().net - n0, fap: s.approval.getTargets().aprobacion - t0.aprobacion, fct: s.approval.getTargets().control - t0.control };
  console.log(`  ${name}: ap ${f(d.ap)} (smoke ${f(d.smoke)}) ct ${f(d.ct)} op ${f(d.op)} cash ${M(d.cash)} net ${M(d.net)} floor ${f(d.fap)}/${f(d.fct)}`);
  return d;
};
const Z = '0641001001';
const val = (d, h, scaled = false) => {
  const k = scaled ? imp(h) : 1;
  const idx = 1.02 ** (36 - h);
  return 0.45 * ((d.ap - d.smoke) * k * keep(h) + d.smoke * smoke(h)) + 0.27 * d.ct * k * keep(h) - 0.2 * d.op + perPeso * d.cash * idx + 0.27 * d.fct * (1 - keep(h)) + 0.45 * d.fap * (1 - keep(h));
};
const acts = [
  ['inaug Norte', (s) => s.actions.inaugurar(s.works.porInaugurar[0].id)],
  ['pauta', (s) => s.politics.pauta(), true],
  ['nego', (s) => s.politics.negociarOposicion(), true],
  ['rally', (s) => s.actions.campana(Z)],
  ['ads redes', (s) => s.actions.publicidad('redes')],
  ['ads via', (s) => s.actions.publicidad('via-publica')],
  ['ads tv', (s) => s.actions.publicidad('tv')],
  ['meet', (s) => s.actions.reunion(s.cargaDe)],
];
for (const x of [60, 75]) {
  console.log('level', x);
  for (const [n, fn, sc] of acts) {
    const d = measure(n, fn, x);
    if (n === 'inaug Norte') { const w = 104838 / 180232; d.ap = (5 * w + 1) * (x > 60 ? (100 - x) / 40 : 1); }
    row(n, (h) => val(d, h, sc));
    row(n + ' (free cash)', (h) => val({ ...d, cash: 0 }, h, sc));
  }
}

// Budget levers - recurring spending and taxes, with the one-off political cost.
const sens = Object.fromEntries(s0.data.secretarias.map((q) => [q.id, q.sensibilidad / 4.8]));
for (const pct of [10, -10]) for (const k of s0.budget.secretarias) {
  const plan = { tasasPercent: 0, allocationPercent: { [k]: pct } };
  const r = E.rx(s0, plan);
  const fl = (r.funding[k].effectAfter - r.funding[k].effectBefore) * sens[k] * 0.8;
  const dn = r.withPlan.net - r.base.net;
  console.log(`  ${k} ${pct}: floor ${f(fl)} net ${M(dn)} ap ${f(r.approvalDelta)} ct ${f(r.controlDelta)} ratio ${f(r.funding[k].before)}`);
  row(`${k} ${pct}`, (h) => 0.45 * fl * (1 - keep(h)) + (0.45 * r.approvalDelta + 0.27 * r.controlDelta) * keep(h) + perPeso * dn * grow(h));
  row(`${k} ${pct} free cash`, (h) => 0.45 * fl * (1 - keep(h)) + (0.45 * r.approvalDelta + 0.27 * r.controlDelta) * keep(h));
}
for (const pct of [10, -10, -20]) {
  const plan = { tasasPercent: pct, allocationPercent: {} };
  const r = E.rx(s0, plan);
  const dn = r.withPlan.net - r.base.net;
  console.log(`  tax ${pct}: net ${M(dn)} ap ${f(r.approvalDelta)} ct ${f(r.controlDelta)}`);
  row(`tax ${pct}`, (h) => (0.45 * r.approvalDelta * (r.approvalDelta > 0 ? 0.62 : 1) + 0.27 * r.controlDelta) * keep(h) + perPeso * dn * Array.from({ length: h }, () => 1.02 ** (36 - h)).reduce((a, b) => a + b, 0));
}
console.log('cabinet +10 gestion salud', f(10 * sens.saludEducacion * 0.8 * 0.45), 'all +10', f(10 * 0.8 * 0.45));

// Works - one work finished and inaugurated, by months before the election.
const w = 104838 / 180232;
for (const t of s0.actions.cfg.obras.tipos) {
  if (t.desdeMandato || t.soloDecision || t.gestion) continue;
  const n = t.cuadras ? t.cuadras.referencia : 1;
  const q = t.cuadras ? s0.actions.presupuestoCuadras(t, n) : { costo: s0.actions.costo(t.costo), dias: t.dias, escala: 1 };
  const up = s0.actions.mantenimiento(t);
  const g = (x) => 12 * (1 - Math.exp(-x / 12));
  const fl = (g(9 + t.aprobacionPermanente * q.escala) - g(9)) * w;
  const ina = t.cuadras?.inmediata ? 0 : 1;
  const calcV = (h, free) => {
    const a = h - (t.cuadras?.inmediata ? 0 : Math.floor(q.dias / 30));
    if (a < 1) return NaN;
    const idx = 1.02 ** (36 - h);
    const gain = 0.45 * ((t.aprobacionAlTerminar * q.escala + 5 * ina) * w + ina) * 0.62 * keep(a) + 0.27 * ina * keep(a) + 0.45 * fl * (1 - keep(a));
    return free ? gain : gain - perPeso * (q.costo + up * a + ina * 25e6) * idx;
  };
  console.log(`  ${t.id} x${n} cost ${M(q.costo)} days ${q.dias} upkeep ${M(up)} floor ${f(fl)}`);
  row(t.id, (h) => calcV(h));
  row(t.id + ' free', (h) => calcV(h, true));
}
console.log('light cost now', M(s0.actions.presupuestoCuadras(s0.actions.cfg.obras.tipos.find((t) => t.id === 'postes'), 1554).costo));
const st = s0.calles;
let av = 0, tot = 0;
st.cuadras.forEach((q, i) => { if (st.categoria(st.estado[i])) { tot++; if (q.avenida) av++; } });
console.log('avenues', av, tot);
