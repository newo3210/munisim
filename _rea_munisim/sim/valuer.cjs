// Dependencies - engine helpers shared with the game.
const { E } = require('./harness.cjs');

// Vote weights - points of vote per unit, straight from the election formula.
const V = { ap: 0.45, ct: 0.27, op: -0.2 };
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Valuer - converts any game effect into expected votes on election day.
class Valuer {
  constructor(s, cfg = {}) {
    this.s = s;
    this.cfg = cfg;
    this.zones = s.approval.getZones();
    const pop = this.zones.reduce((a, z) => a + z.poblacion, 0);
    this.w = Object.fromEntries(this.zones.map((z) => [z.id, z.poblacion / pop]));
    const sens = s.data.secretarias;
    const tot = sens.reduce((a, x) => a + x.sensibilidad, 0);
    this.sens = Object.fromEntries(sens.map((x) => [x.id, x.sensibilidad / tot]));
    this.tipos = Object.fromEntries(s.data.acciones.obras.tipos.map((t) => [t.id, t]));
    this.cache = new Map();
    this.refresh();
  }

  // Context refresh - horizon, decay and the price of money for this month.
  refresh() {
    const s = this.s;
    this.left = Math.max(1, s.mandate.mesesParaEleccion);
    this.imp = s.mandate.impacto;
    this.f = s.budget.factorMontos;
    const p = s.budget.projectNextMonth();
    this.income = sum(p.income);
    this.net = p.net;
    this.proj = p;
    this.cache.clear();
    this.ctx = null;
    const drift = 1 - s.data.approval.deriva;
    const floor = this.cfg.floor ?? 0.2;
    this.decay = Math.max(floor, drift ** this.left);
    this.smoke = 0.6 ** this.left * drift ** this.left;
    this.perm = 1 - drift ** this.left;
    this.stream = (1 - drift ** this.left) / (1 - drift);
    this.baseMoney = 4.5 / this.income;
    const projected = s.budget.balance + (p.net - (this.cfg.burn ?? 4e8) * this.f) * this.left;
    const cap = 2 * this.income;
    let mult = this.cfg.money ?? 1;
    if (this.cfg.adaptive && projected > cap) mult *= clamp(1 - (projected - cap) / cap, 0.25, 1);
    if (s.budget.balance < 0.25 * this.income) mult *= 2.5;
    else if (s.budget.balance < 0.45 * this.income) mult *= 1.4;
    this.money = this.baseMoney * mult;
  }

  // Primitive prices - votes for approval, control, opposition and cash.
  cash(x) { return x * this.money; }
  monthly(x) { return x * this.left * this.money; }
  eff(d, z) {
    const st = this.s.approval.getState();
    const one = (id) => { const l = st.byZone[id]; return d > 0 && l > 60 ? (d * (100 - l)) / 40 : d; };
    if (z && this.w[z]) return one(z) * this.w[z];
    return this.zones.reduce((a, q) => a + one(q.id) * this.w[q.id], 0);
  }
  ap(d, z, smoke = false) {
    const e = this.eff(d, z);
    const side = e * 0.004 * this.s.budget.state.tasasEmision * Math.min(this.left, 8);
    return e * V.ap * (smoke ? this.smoke : this.decay) + this.cash(side);
  }
  ct(d) {
    const side = d * 0.015 * this.s.budget.state.transferenciasBase * Math.min(this.left, 8);
    return d * V.ct * this.decay + this.cash(side);
  }
  op(d) {
    const f = this.s.politics.oposicion.fuerza;
    const real = clamp(f + d, 0, 100) - f;
    return real * V.op * (1 + 0.02 * Math.min(this.left, 20));
  }
  apFloor(d) { return d * V.ap * this.perm; }
  ctFloor(d) { return d * V.ct * this.perm; }
  bonus(z, b) {
    const cur = this.s.approval.zoneBonus[z] ?? 0;
    const g = (x) => 12 * (1 - Math.exp(-x / 12));
    return this.apFloor((g(cur + b) - g(cur)) * this.w[z]);
  }

  // Budget prices - recurring spending, tax changes and threat level.
  alloc(sec, pct) {
    const cur = this.s.budget.state.allocations[sec];
    if (!cur) return 0;
    const r = this.s.budget.fundingRatio(sec);
    const fin = this.s.data.npc.financiamiento;
    const dg = E.Js(r * (1 + pct / 100), fin) - E.Js(r, fin);
    return this.monthly((-cur * pct) / 100) + this.apFloor(dg * this.sens[sec] * 0.8);
  }
  tax(pct) {
    const b = this.s.budget;
    const next = b.projectNextMonth({ tasasPercent: pct, allocationPercent: {} });
    return this.monthly(next.income.tasas - this.proj.income.tasas);
  }
  threat(d) {
    const st = this.s.amenaza.st;
    if (!d || !st || st.resultado) return 0;
    const months = Math.max(0, st.limite - this.s.engine.elapsedMonths);
    const g = this.s.budget.balance > 0.6 * this.s.data.budget.saldoInicial ? -0.6 : 1.2;
    const end = st.nivel + g * months;
    const val = (x) => 4.5 / (1 + Math.exp((x - 40) / 6)) + 4.5 / (1 + Math.exp((x - 70) / 6));
    return val(end + d) - val(end);
  }

  // Works prices - completion, inauguration, upkeep and extras.
  work(id, z, { scale = 1, free = false, cost, days, inaug = true } = {}) {
    const t = this.tipos[id];
    if (!t || !this.w[z]) return 0;
    const c = cost ?? (free ? 0 : this.s.actions.costo(t.costo));
    const d = days ?? t.dias;
    let v = this.cash(-c);
    if (d > this.left * 30) return v;
    const after = Math.max(0, this.left - d / 30);
    const later = Math.max(this.cfg.floor ?? 0.2, 0.88 ** after);
    const k = later / this.decay;
    v += this.ap(t.aprobacionAlTerminar * scale, z) * k;
    v += this.bonus(z, t.aprobacionPermanente * scale);
    v += (-this.s.actions.mantenimiento(t)) * after * this.money;
    if (inaug && !t.cuadras?.inmediata) v += this.inaug(z) * k;
    for (const x of t.alTerminar ?? []) {
      if (x.kind === 'approval') v += this.ap(x.delta * 0.5) * k;
      if (x.kind === 'ingresoFijo') v += x.monto.indexed * this.f * after * this.money;
      if (x.kind === 'allocation') v += this.alloc(x.secretaria, x.percent);
      if (x.kind === 'prevenir') v += 0.3;
    }
    return v + this.threat(this.s.amenaza.efectoObra(id));
  }
  inaug(z) {
    const i = this.s.data.acciones.inauguracion;
    return this.ap(i.aprobacionZona, z) + this.ap(i.aprobacionGlobal) + this.ct(i.control) - this.cash(i.costo * this.f);
  }
  promiseCost(obras, z) {
    if (!z || !this.w[z]) return 0;
    let best = Infinity;
    for (const id of obras) {
      for (const t of id === '*' ? [this.tipos.veredas] : [this.tipos[id]]) {
        if (!t || t.soloDecision || t.desdeMandato || t.gestion || t.insignia) continue;
        best = Math.min(best, t.cuadras ? this.s.actions.presupuestoCuadras(t, 1).costo : this.s.actions.costo(t.costo));
      }
    }
    const broken = this.ap(-2 * this.imp, z) - 0.1 + this.future('promesa-rota', z, 1, 1);
    if (best === Infinity || this.cfg.noWorks) return broken;
    return Math.max(broken, this.cash(-best) + this.ap(1.5 * this.imp, z) + this.inaug(z) * 0.5);
  }

  // Follow-up prices - expected value of a later event, discounted by timing.
  future(id, z, months, depth) {
    if (months >= this.left || depth > 2) return 0;
    const key = id + '|' + (z ?? '') + '|' + depth;
    if (this.cache.has(key)) return this.cache.get(key);
    const ev = this.s.events;
    const tpl = ev.templates.get(id);
    if (!tpl) return 0;
    this.ctx ??= { ...ev.generationContext({ date: this.s.engine.currentDate, elapsedMonths: this.s.engine.elapsedMonths }), random: () => 0.5 };
    let v = 0;
    try {
      const inst = { ...tpl.build({ ...this.ctx, forced: z ? { zoneId: z } : undefined }), templateId: id };
      v = Math.max(...inst.options.map((o) => this.option(inst, o, depth + 1)));
    } catch { v = 0; }
    this.cache.set(key, v);
    return v;
  }

  // Consequence prices - one branch per engine handler.
  cons(c, depth = 0) {
    const s = this.s;
    switch (c.kind) {
      case 'approval': return this.ap((c.delta > 0 ? c.delta * 0.5 : c.delta) * this.imp, c.zone);
      case 'politicalControl': return this.ct(c.delta * this.imp);
      case 'budget': return this.cash(c.amount);
      case 'pagoDiferido': return c.meses <= this.left ? this.cash(c.amount) : 0;
      case 'allocation': return this.alloc(c.secretaria, c.percent);
      case 'tasas': return this.tax(c.percent);
      case 'oposicion': return this.op(c.fuerza ?? 0);
      case 'concejo': return c.delta * (c.bloque ? 0.01 : 0.03);
      case 'referente': return c.delta * (c.zone ? 0.006 * (this.w[c.zone] ?? 0.3) * 3 : 0.018);
      case 'amenaza': return this.threat(c.delta);
      case 'gremio': return -c.delta * 0.004;
      case 'pausarObra': return -c.dias * 0.003;
      case 'prevenir': return (1 - (c.factor ?? 0.3)) * Math.min(c.dias ?? 180, this.left * 30) / 365 * (c.zone ? 0.1 : 0.25);
      case 'dismiss': { const n = s.npcs.getSecretario(c.secretario); return n ? this.apFloor((50 - n.gestion) * this.sens[n.secretaria] * 0.8) : 0; }
      case 'npcAttribute': return ['lealtad', 'conexiones', 'territorialidad'].includes(c.attribute) ? this.ctFloor((c.delta / 15) * 0.8) : 0;
      case 'obra': return c.financiada || s.works.canLaunch() ? this.work(c.tipo, c.zone, { free: c.financiada === true }) : 0;
      case 'followUp': {
        const ch = c.chance ?? 1, m = c.inMonths ?? 1;
        const lat = c.latente ? 1 - (1 - c.latente) ** Math.max(0, this.left - m - 1) : 0;
        return (ch + (1 - ch) * lat) * this.future(c.templateId, undefined, m, depth);
      }
      case 'secuela': return c.zone ? (c.chance ?? 1) * this.future(c.evento, c.zone, 0.2, depth) : 0;
      case 'deuda': return this.left > 2 ? 0.9 * this.future(c.cobro, c.zone, 2, depth) : 0;
      case 'ledQuemadas': {
        const q = s.alumbrado.quemadas();
        if (!q.ids.length) return 0;
        const cost = s.actions.presupuestoCuadras(this.tipos.alumbrado, q.ids.length).costo * (1 - (c.descuento ?? 0.3));
        return this.work(c.tipo, q.zona, { cost, scale: clamp(q.ids.length / 10, 0.3, 1.5) });
      }
      case 'basural': {
        if (!s.campana.st.elegidas.includes('basurales')) return 0;
        const days = this.left * 30;
        if ((c.limpia ?? 0) >= days) return -5.5;
        const [a, b] = c.vuelveEnDias ?? [60, 120];
        const risk = c.vuelve ? c.vuelve * clamp((days - (c.limpia ?? 0) - a) / (b - a), 0, 1) : 0;
        return -risk * (this.left <= 6 ? 1.5 : 0.1);
      }
      default: return 0;
    }
  }

  // Cast prices - monthly effect of pleasing or ignoring advisers.
  cast(ev, opt) {
    const el = this.s.elenco, cfg = el.cfg;
    const d = {};
    const adv = cfg.consejos[ev.templateId];
    if (adv) {
      const ids = new Set(ev.options.map((o) => o.id));
      for (const v of adv.voces) if (ids.has(v.opcion) && !(v.quien in d)) d[v.quien] = v.opcion === opt ? cfg.deltas.seguir : cfg.deltas.ignorar;
    }
    for (const r of cfg.reacciones[`${ev.templateId}_${opt}`] ?? []) d[r.quien] = (d[r.quien] ?? 0) + r.delta;
    let v = 0;
    const e = cfg.efectos;
    for (const [who, x] of Object.entries(d)) {
      const cur = el.relacion(who);
      const n = (clamp(cur + x, 0, 100) - cur) / 50;
      const k = this.stream * 0.6;
      if (who === 'vecina') v += this.eff(1, el.barrio) * n * e.vecina * k * V.ap;
      else if (who === 'periodista') v += this.eff(1) * n * e.periodista * k * V.ap;
      else if (who === 'jefe') v += n * e.jefe * k * V.ct;
      else if (who === 'opositor') v -= n * e.opositor * Math.min(this.left, 15) * V.op;
      else if (cur < 40) v += n * 0.5;
    }
    return v;
  }

  // Option price - direct effects, derived events, promises and advisers.
  option(ev, o, depth = 0) {
    let v = 0;
    for (const c of o.consequences) v += this.cons(c, depth);
    const extra = this.s.amenaza.def()?.opciones[`${ev.templateId}_${o.id}`];
    if (extra) v += this.threat(extra);
    for (const d of this.s.events.templates.get(ev.templateId)?.derivados ?? []) {
      if (d.si === `opcion:${o.id}`) v += this.future(d.evento, ev.zone, d.dias / 30, depth);
    }
    if (o.promesa && depth < 2) v += this.promiseCost(o.promesa.obras, ev.zone);
    if (depth === 0) {
      v += this.cast(ev, o.id);
      if (this.s.campana.st.elegidas.includes('limpia') && this.s.data.entrevistas.hizoMal.includes(`${ev.templateId}_${o.id}`)) v -= 5.5;
    }
    return v;
  }
}

// Public API - valuer class and vote weights.
module.exports = { Valuer, V, sum, clamp };
