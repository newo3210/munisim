// Dependencies - engine harness and vote valuer.
const { E, MAP, load } = require('./harness.cjs');
const { Valuer, sum, clamp } = require('./valuer.cjs');

// Map helpers - blocks per zone and candidate sites for placed works.
const byZone = {};
for (const c of MAP.cuadras) if (c.x !== undefined) (byZone[c.zone] ??= []).push(c);
const sites = {};
for (const p of MAP.puntos) if (!p.privado) (sites[p.zone] ??= []).push(p);
const block = (c) => ({ id: c.id, pts: [c.x, c.y, c.x, c.y], cls: 'residential', lanes: 2 });

// Visible hints - the arrows and amounts the decision card shows to a player.
function arrows(x, mid, hi) { return x === 0 ? 0 : Math.sign(x) * (Math.abs(x) >= hi ? 3 : Math.abs(x) >= mid ? 2 : 1); }
function hints(s, ev, o, tipos) {
  const p = s.data.pistas;
  let ap = 0, ct = 0, cash = 0, fixed = 0, tax = 0, threat = s.amenaza.def()?.opciones[`${ev.templateId}_${o.id}`] ?? 0;
  for (const c of o.consequences) {
    if (c.kind === 'approval') ap += c.zone ? c.delta / 2 : c.delta;
    else if (c.kind === 'politicalControl') ct += c.delta;
    else if (c.kind === 'budget' || c.kind === 'pagoDiferido') cash += c.amount;
    else if (c.kind === 'allocation') fixed += ((s.budget.state.allocations[c.secretaria] ?? 0) * c.percent) / 100;
    else if (c.kind === 'tasas' && c.percent > 0) tax = 1;
    else if (c.kind === 'amenaza') threat += c.delta;
    else if (c.kind === 'obra' && !c.financiada && tipos[c.tipo]) cash -= s.actions.costo(tipos[c.tipo].costo);
    else if (c.kind === 'ledQuemadas') cash -= s.actions.presupuestoCuadras(tipos.alumbrado, s.alumbrado.quemadas().ids.length).costo * (1 - (c.descuento ?? 0.3));
  }
  return { ap: arrows(ap, p.aprobacionMedia, p.aprobacionFuerte), ct: arrows(ct, p.controlMedia, p.controlFuerte), cash, fixed, tax, threat: s.amenaza.st?.resultado ? 0 : Math.sign(threat) };
}

// Player - one strategy playing a single seeded game.
class Bot {
  constructor(s, cfg, seed) {
    this.s = s;
    this.cfg = cfg;
    this.v = new Valuer(s, cfg);
    this.r = new E.fl(E.gl('bot:' + seed)).next;
    this.zones = [...this.v.zones].sort((a, b) => b.poblacion - a.poblacion).map((z) => z.id);
    this.stats = {};
    this.site = 0;
    this.trait = {};
    for (const a of s.data.npc.atributos) { this.trait[a.alto.texto] = [a.id, 75]; this.trait[a.bajo.texto] = [a.id, 25]; }
  }
  count(k, n = 1) { this.stats[k] = (this.stats[k] ?? 0) + n; }
  get left() { return this.s.mandate.mesesParaEleccion; }
  afford(c, reserve = this.cfg.reserve ?? 0.3) { return this.s.budget.balance - c > reserve * this.v.income; }

  // Noise - roughly normal jitter for imperfect judgement.
  jitter(sd) { return sd ? (this.r() + this.r() + this.r() - 1.5) * 2 * sd : 0; }

  // Screen judgement - scores an option from its visible hints only.
  screen(ev, o) {
    const c = this.cfg, h = hints(this.s, ev, o, this.v.tipos);
    const tight = this.s.budget.balance < 0.3 * this.v.income ? 2.5 : 1;
    const perB = (c.thrift ?? 1.5) * tight / (1e9 * this.v.f);
    let v = h.ap * 1.2 + h.ct * 0.9 + h.cash * perB - h.fixed * 12 * perB + h.tax * 1.5 - h.threat * 2;
    if (o.promesa) v -= 0.5;
    if (this.s.data.entrevistas.hizoMal.includes(`${ev.templateId}_${o.id}`)) v -= c.clean ? 20 : 2;
    if (c.clean && o.consequences.some((x) => x.kind === 'deuda' || (x.kind === 'followUp' && /escandalo/.test(x.templateId)))) v -= 4;
    if (c.fixedWeight) v -= h.fixed * 12 * perB * c.fixedWeight;
    const dump = o.consequences.find((x) => x.kind === 'basural');
    if (dump && this.s.campana.st.elegidas.includes('basurales')) v += (dump.limpia ?? 0) >= this.left * 30 ? -5 : dump.vuelve ? 0 : 1.5;
    return v + this.jitter(c.noise ?? 1.2);
  }

  // Decisions - pick the option worth the most votes.
  decide(ev) {
    if (this.cfg.random || (this.cfg.slip && this.r() < this.cfg.slip)) return ev.options[Math.floor(this.r() * ev.options.length)];
    let best = null, bv = -Infinity;
    for (const o of ev.options) {
      let v = this.cfg.screen ? this.screen(ev, o) : this.v.option(ev, o) + this.jitter(this.cfg.noise);
      if (this.cfg.greedy) v += o.consequences.reduce((a, c) => a + (c.kind === 'approval' ? c.delta * 0.3 : 0), 0);
      if (v > bv) { bv = v; best = o; }
    }
    return best;
  }

  // Interviews - look ahead through the question tree.
  interview() {
    const it = this.s.entrevistas;
    if (!it.pend) return;
    const debate = it.pend.tema === this.s.data.campana.debate.tema;
    if (debate ? this.cfg.noDebate ?? this.cfg.noInterview : this.cfg.noInterview) { it.rechazar(); return; }
    const zone = it.pend.zona;
    it.atender();
    const route = (tr, n, vars) => { for (let i = 0; n && i < 5; i++) { const q = tr.preguntas[n]; if (!q?.ruta) return q ? n : null; n = q.ruta.find((x) => it.cumple(x.si, vars))?.pregunta ?? null; } return n; };
    const score = (tr, a, vars, d) => {
      let x = it.elegir(a.efecto, 'efecto', vars) ?? 0;
      const nv = { ...vars };
      for (const m of [a.marca ?? []].flat()) nv[m] = true;
      if (!vars.dijoNoHayPlata && nv.dijoNoHayPlata && nv.cajaHolgada) x -= 3;
      if (a.promesa && zone && it.cumple(a.promesa.si, nv)) x += this.v.promiseCost(a.promesa.obras, zone) * 5;
      const n = a.va === undefined ? null : route(tr, it.elegir(a.va, 'pregunta', nv) ?? null, nv);
      if (n && d < 4 && tr.preguntas[n].respuestas) x += Math.max(...tr.preguntas[n].respuestas.map((b) => score(tr, b, nv, d + 1)));
      return x;
    };
    for (let i = 0; i < 30; i++) {
      const q = it.preguntaActual();
      if (!q?.respuestas) break;
      const ses = it.sesion;
      let bi = 0;
      if (this.cfg.random) bi = Math.floor(this.r() * q.respuestas.length);
      else {
        let bv = -Infinity;
        const n = this.cfg.talkNoise;
        q.respuestas.forEach((a, k) => { const x = score(ses.tramos[ses.tramo], a, ses.vars, n ? 4 : 0) + this.jitter(n); if (x > bv) { bv = x; bi = k; } });
      }
      it.responder(bi);
    }
    const res = it.terminar();
    this.count('entrevistas');
    if (res) this.count(debate ? 'debate' : 'entrevistaAp', res.delta);
  }

  // Works launcher - supplies the placement data the UI would attach.
  launch(id, z, n = 1, pick) {
    const s = this.s, t = this.v.tipos[id];
    let place;
    if (t.cuadras) {
      const list = (pick ?? this.blocks(t, z, n));
      if (!list.length) return false;
      place = { tiles: [], x: list[0].x, y: list[0].y, cuadras: list.map(block) };
    } else if (t.mejora) {
      const used = new Set(s.works.list().filter((w) => w.tipo.id === id && w.lugar?.mejora).map((w) => w.lugar.mejora.id));
      const c = MAP.mejoras[id].find((m) => m.zone === z && !used.has(m.id));
      if (!c) return false;
      place = { tiles: [], x: c.x, y: c.y, mejora: { id: c.id, edificio: c.edificio, nombre: c.nombre } };
    } else if (t.lugar) {
      const l = sites[z];
      const p = l[(this.site++ * 97) % l.length];
      place = { tiles: [], x: p.x, y: p.y };
    }
    const r = s.actions.lanzarObra(id, z, place);
    if (r.ok) { this.count('obras'); this.count('gastoObras', this.price(id, place?.cuadras?.length ?? 1) / 1e6); }
    return r.ok;
  }
  busy() {
    const b = new Set();
    for (const w of this.s.works.enCurso) for (const c of w.lugar?.cuadras ?? []) b.add(c.id);
    return b;
  }
  blocks(t, z, n) {
    const s = this.s, q = t.cuadras, busy = this.busy();
    const out = [];
    for (const c of byZone[z]) {
      if (out.length >= n) break;
      if (busy.has(c.id)) continue;
      const st = s.calles.estadoDe(c.id);
      if (q.soloTierra && st !== null) continue;
      if (q.soloGastadas && st !== 'malo') continue;
      if (q.soloLuz && s.alumbrado.estadoDe(c.id) !== q.soloLuz) continue;
      if (!q.soloTierra && !q.soloLuz && st === null) continue;
      out.push(c);
    }
    return out;
  }
  price(id, n = 1) {
    const t = this.v.tipos[id], a = this.s.actions;
    return t.cuadras ? a.presupuestoCuadras(t, n).costo : t.gestion ? a.aporteGestion(t) : a.costo(t.costo);
  }
  can(id, z) {
    const s = this.s, t = this.v.tipos[id];
    if (!t || t.soloDecision || t.desdeMandato) return false;
    if (t.gestion) return !s.actions.bloqueoGestion(t);
    if (s.actions.bloqueoInsignia(t)) return false;
    if (!t.insignia && !s.works.canLaunch()) return false;
    if (t.grande && !s.politics.votosEsperados(t.dificultadConcejo ?? 0).aprobada) return false;
    if (t.mejora) return MAP.mejoras[id].some((m) => m.zone === z && !s.works.list().some((w) => w.lugar?.mejora?.id === m.id && w.tipo.id === id));
    return true;
  }
  cheapest(ids, z) {
    return ids.filter((id) => this.can(id, z) && !this.v.tipos[id].gestion).sort((a, b) => this.price(a) - this.price(b))[0];
  }

  // Frequent actions - free upkeep and anything on cooldown.
  tick(opening = false) {
    const s = this.s, c = this.cfg, a = s.actions, p = s.politics;
    this.interview();
    if (c.passive) return;
    const holding = c.hold && this.left > c.hold && this.left <= (c.holdFrom ?? 99) && this.left !== 1;
    if (c.inaug !== false && !holding) {
      for (const w of s.works.porInaugurar) if (s.budget.balance > 1e8 && a.inaugurar(w.id).ok) this.count('inaug');
    }
    if (c.every && !(opening && s.engine.elapsedMonths % c.every === 0)) return this.late();
    if (c.reunion !== false && a.reunionDisponibleEn === 0) a.reunion(s.cargaDe);
    if (c.rosca === false) return this.late();
    for (const r of c.refs === false ? [] : p.listaReferentes) {
      if (p.esperaReferente(r.zona, 'visita') > 0) continue;
      const target = c.refTarget ?? 80;
      if (r.lealtad >= target && !r.opositor) continue;
      const paid = (r.opositor || r.lealtad < target - 8) && this.afford(25e6 * this.v.f, 0.15);
      p.atenderReferente(r.zona, paid ? 'plata' : 'visita');
    }
    const f = p.oposicion.fuerza;
    if (c.pauta !== false && p.esperaPauta === 0 && this.afford(7e7 * this.v.f, 0.2)) {
      const val = this.v.ap(2 * this.v.imp) + this.v.op(-2) - this.v.cash(7e7 * this.v.f);
      if (c.pauta === 'always' || val > 0) { p.pauta(); this.count('pauta'); }
    }
    if (c.confront !== false && f > 8 && p.esperaConfrontar === 0) {
      const pr = p.probabilidadConfrontar();
      const ev = pr * (this.v.op(-14) + this.v.ct(3 * this.v.imp)) + (1 - pr) * (this.v.op(8) + this.v.ap(-3 * this.v.imp));
      if (c.screen ? f > 50 && pr > 0.55 : ev > 0.2) { p.confrontarOposicion(); this.count('confront'); }
    }
    if (c.nego !== false && p.oposicion.fuerza > 12 && p.esperaNegociarOposicion === 0 && s.approval.getState().controlPolitico > 40) {
      if (c.screen ? p.oposicion.fuerza > 60 : this.v.op(-10) + this.v.ct(-3 * this.v.imp) > 0.2) { p.negociarOposicion(); this.count('nego'); }
    }
    this.late();
  }

  // Campaign push - rallies and ads in the final stretch.
  late() {
    const s = this.s, c = this.cfg, a = s.actions;
    const win = c.push ?? 0;
    if (!win || this.left > win || this.left < (c.pushTo ?? 0)) return;
    const z = this.zones[0];
    const cost = a.costo(7e7);
    if (c.rallies !== false && a.campanaDisponibleEn(z) === 0 && a.campanaRendimiento(z) > 0.5 && this.afford(cost, 0.1)) { a.campana(z); this.count('actos'); }
    if (c.ads && a.publicidadDisponibleEn === 0) {
      for (const t of [...a.cfg.publicidad.tipos].reverse()) {
        if (this.afford(a.costo(t.costo), c.adsReserve ?? 0.3)) { a.publicidad(t.id); this.count('ads'); break; }
      }
    }
  }

  // Council - buy the missing votes with clean offers.
  secure(diff, extra = 0) {
    const p = this.s.politics;
    for (let i = 0; i < 4; i++) {
      const v = p.votosEsperados(diff);
      if (v.aFavor >= v.mayoria + extra) return true;
      const cands = p.concejales.filter((k) => p.inclinacion(k, diff) < 50 && p.inclinacion(k, diff) + 22 >= 52 && p.esperaConcejal(k.id, 'obra-barrio') === 0)
        .sort((x, y) => y.lealtad - x.lealtad);
      if (cands.length < v.mayoria + extra - v.aFavor || !this.afford(9e7 * this.v.f, 0.1)) return v.aprobada;
      p.negociarConcejal(cands[0].id, 'obra-barrio');
      this.count('concejales');
    }
    return p.votosEsperados(diff).aprobada;
  }

  // Budget - tax updates and recurring spending changes.
  budget() {
    const s = this.s, c = this.cfg, b = s.budget;
    if (c.taxCut && !this.cut && this.left <= c.taxCut.at && b.monthsUntilTasasUpdate === 0) {
      this.cut = true;
      E.lx(s, { tasasPercent: -c.taxCut.pct, allocationPercent: {} });
      this.count('tasa', -c.taxCut.pct);
    }
    if (c.tax !== false && !this.cut && b.monthsUntilTasasUpdate === 0 && this.left > (c.taxUntil ?? 0)) {
      const pct = Math.min(Math.round(b.tasasPercentToCatchUp * (c.taxShare ?? 1)) + (c.taxExtra ?? 0), Math.floor(b.tasasPercentToTope / 5) * 5);
      if (pct >= 5) {
        const plan = { tasasPercent: pct, allocationPercent: {} };
        const cost = E.n0(s, plan);
        const val = this.v.tax(pct) + this.v.ap(cost.approval) + this.v.ct(cost.control);
        if ((c.tax === 'always' || val > 0) && this.secure(-pct / 100, 1)) {
          if (E.lx(s, plan).votacion?.aprobada) this.count('tasa', pct);
        }
      }
    }
    if (c.spend && !this.spent) {
      this.spent = true;
      const alloc = {};
      for (const k of c.spendAreas ?? b.secretarias) alloc[k] = c.spend;
      E.lx(s, { tasasPercent: 0, allocationPercent: alloc });
    }
    if (c.lateSpend && this.left === c.lateSpend.at && b.balance > (c.lateSpend.min ?? -9) * this.v.income) {
      const alloc = {};
      for (const k of c.lateSpend.areas ?? b.secretarias) alloc[k] = c.lateSpend.pct;
      E.lx(s, { tasasPercent: 0, allocationPercent: alloc });
    }
    // Surplus spending - raises funding in 5 % steps while the monthly balance allows it.
    if (c.surplus && this.left <= (c.surplus.from ?? 99)) {
      const alloc = {};
      let room = b.projectNextMonth().net - c.surplus.keep * this.v.income;
      for (const k of ['saludEducacion', 'desarrolloSocial', 'seguridad', 'obras']) {
        const step = b.state.allocations[k] * 0.05;
        if (b.fundingRatio(k) < c.surplus.max && room > step) { alloc[k] = 5; room -= step; this.count('aumentos'); }
      }
      E.lx(s, { tasasPercent: 0, allocationPercent: alloc });
    }
  }

  // Cabinet - replace weak secretaries using only visible traits.
  cabinet() {
    const s = this.s;
    if (this.cfg.cabinet === false || this.left < 12) return;
    const W = { capacidad: 0.35, eficiencia: 0.35, velocidad: 0.15, resiliencia: 0.15 };
    for (const n of s.npcs.getGabinete()) {
      if (n.antiguedad < 6 || n.gestion > 50) continue;
      const cur = n.gestion - E.Js(n.financiamiento, s.data.npc.financiamiento);
      let best = null, bv = 0.6;
      for (const k of s.npcs.getCandidates(n.secretaria)) {
        const at = {};
        for (const t of k.rasgosPercibidos) { const m = this.trait[t.texto]; if (m) at[m[0]] = m[1]; }
        for (const t of k.atributosVisibles) at[t.id] = t.valor;
        if ((at.honestidad ?? 50) < 38) continue;
        const g = Object.entries(W).reduce((x, [id, w]) => x + (at[id] ?? 50) * w, 0);
        const pol = ((at.conexiones ?? 50) + (at.territorialidad ?? 50) - 100) / 15;
        const cost = s.npcs.dismissalImpact(n.secretaria);
        const val = this.v.apFloor((g - cur) * this.v.sens[n.secretaria] * 0.8) + this.v.ctFloor(pol * 0.8) + this.v.ap(cost.approval) + this.v.ct(cost.control) + (g - cur) * 0.03;
        if (val > bv) { bv = val; best = k; }
      }
      if (best && s.approval.getState().controlPolitico > 45 && E.cx(s, n.secretaria, best.id)) { this.count('cambios'); return; }
    }
  }

  // Obligations - neighbourhood promises, campaign promises and quarterly goals.
  obligations() {
    const s = this.s, c = this.cfg, m = s.mandate;
    const cheap = c.goalWorks ?? ['veredas', 'mejorar-plaza', 'plaza', 'camaras'];
    const size = (id) => (this.v.tipos[id].cuadras ? c.blocks ?? 1 : 1);
    for (const pr of c.keep === false ? [] : [...s.cronica.promesas]) {
      const ids = pr.obras.includes('*') ? cheap : pr.obras;
      const id = this.cheapest(ids, pr.zona);
      if (id && this.afford(this.price(id, size(id)), 0.05)) this.launch(id, pr.zona, size(id));
    }
    for (const pid of s.campana.st.elegidas) {
      const d = s.campana.def(pid);
      if (!d.obras) continue;
      const need = (d.cantidad ?? 1) - d.obras.reduce((a, i) => a + (s.campana.st.obras[i] ?? 0), 0) - s.works.enCurso.filter((w) => d.obras.includes(w.tipo.id)).length;
      if (need <= 0) continue;
      const id = d.obras[d.obras.length - 1] === 'parque-industrial' ? 'planta-reciclaje' : d.obras.filter((i) => !this.v.tipos[i].insignia).sort((x, y) => this.price(x) - this.price(y))[0];
      if (this.v.tipos[id].grande) this.secure(0);
      const z = this.zones.find((q) => this.can(id, q));
      if (z && this.afford(this.price(id), 0.1)) this.launch(id, z);
    }
    if (c.goals === false) return;
    const goals = [...(m.trimestreDef?.objetivo ?? [])];
    for (const g of goals) {
      const prog = m.vars()[g.path.slice(5)];
      if (g.path === 'vars.obrasLanzadasTrimestre' || g.path === 'vars.obrasTerminadasTrimestre') {
        let have = prog;
        if (g.path.includes('Terminadas')) have += s.works.enCurso.filter((w) => E.At(w) - w.avance < m.mesesParaFinTrimestre * 28).length;
        for (; have < g.value; have++) {
          const z = this.zones[0], id = this.cheapest(cheap, z);
          if (!id || !this.launch(id, z, size(id))) break;
        }
      }
      if (g.path === 'vars.obrasGrandesAnio' && prog + s.actions.gestiones.length * 0 < g.value) {
        this.secure(0);
        for (let i = prog; i < g.value; i++) {
          const id = this.cheapest(['caps', 'pluviales'], this.zones[0]);
          if (!id || !this.launch(id, this.zones[i % 3])) break;
        }
      }
      if (g.path === 'vars.concejoMayoria' && m.mesesParaFinTrimestre === 1) this.secure(0);
    }
  }

  // Discretionary works - fill free slots according to the strategy.
  works() {
    const s = this.s, c = this.cfg, a = s.actions;
    const mode = c.works ?? 'none';
    if (c.flagship) for (const id of c.flagship) if (this.v.tipos[id].dias / 30 < this.left && this.can(id, this.zones[0]) && this.afford(this.price(id), 0.1)) this.launch(id, this.zones[0]);
    if (c.gestiones) {
      for (const id of ['agua', 'cloacas', 'escuela']) {
        const t = this.v.tipos[id];
        if ((t.dias + t.gestion.dias) / 30 > this.left - 0.5) continue;
        const z = this.zones.find((q) => !s.works.list().some((w) => w.tipo.id === id && w.zone === q) && !a.gestiones.some((g) => g.tipoId === id && g.zone === q));
        if (z && this.can(id, z) && this.afford(this.price(id), 0.2)) this.launch(id, z);
      }
    }
    if (mode === 'none' || this.left > (c.worksFrom ?? 99)) return;
    for (let i = 0; i < (c.perMonth ?? 4) && s.works.canLaunch(); i++) {
      let pick = null;
      if (mode === 'cheap') {
        const z = this.zones[0];
        pick = { id: 'veredas', z, n: c.blocks ?? 1 };
      } else if (mode === 'mix') {
        const list = c.mix ?? ['veredas', 'plaza', 'mejorar-plaza', 'camaras', 'mejorar-escuela', 'ciclovia', 'monitoreo', 'mejorar-salud', 'polideportivo', 'pluviales', 'caps'];
        const k = (this.turn = (this.turn ?? 0) + 1);
        const z = this.zones[[0, 1, 0, 2][k % 4]];
        for (let t = 0; t < list.length && !pick; t++) {
          const id = list[(k + t) % list.length], d = this.v.tipos[id], n = d.cuadras ? c.blocks ?? 10 : 1;
          const days = d.cuadras ? a.presupuestoCuadras(d, n).dias : d.dias;
          if (days < this.left * 30 - 15 && this.can(id, z) && this.afford(this.price(id, n))) pick = { id, z, n };
        }
      } else if (mode === 'big') {
        const list = ['caps', 'polideportivo', 'pluviales', 'monitoreo', 'plaza', 'camaras', 'mejorar-escuela'];
        const id = list[(this.stats.obras ?? 0) % list.length];
        const z = this.zones[(this.stats.obras ?? 0) % 3];
        if (this.v.tipos[id].dias / 30 > this.left) pick = { id: 'veredas', z, n: 10 };
        else if (this.can(id, z)) pick = { id, z, n: 1 };
        else pick = { id: 'camaras', z, n: 1 };
      } else {
        let bv = c.minValue ?? 0;
        for (const t of a.cfg.obras.tipos) {
          if (t.gestion || t.insignia || t.cuadras?.inmediata || t.id === 'asfalto' || t.id === 'repavimentacion' || t.id === 'bacheo') continue;
          for (const z of this.zones) {
            if (!this.can(t.id, z)) continue;
            const n = t.cuadras ? (c.blocks ?? 1) : 1;
            const q = t.cuadras ? a.presupuestoCuadras(t, n) : { costo: a.costo(t.costo), dias: t.dias, escala: 1 };
            if (q.dias > this.left * 30 - 20 || !this.afford(q.costo)) continue;
            const val = this.v.work(t.id, z, { scale: q.escala, cost: q.costo, days: q.dias });
            if (val > bv) { bv = val; pick = { id: t.id, z, n }; }
          }
        }
      }
      if (!pick || !this.afford(this.price(pick.id, pick.n)) || !this.launch(pick.id, pick.z, pick.n)) break;
    }
  }

  // Infrastructure promises - spend surplus on lighting and potholes.
  infra() {
    const s = this.s, c = this.cfg;
    if (c.light && this.left <= (c.lightFrom ?? 99)) {
      const t = this.v.tipos.postes;
      for (let i = 0; i < 200; i++) {
        const l = s.alumbrado.zona();
        const need = l.oscuras - Math.floor(l.total * 0.0099);
        if (need <= 0 || !s.works.canLaunch()) break;
        const z = this.zones.find((q) => s.alumbrado.zona(q).oscuras > 0);
        const n = Math.min(c.lightBatch ?? 15, need);
        if (!this.afford(s.actions.presupuestoCuadras(t, n).costo, c.infraReserve ?? 0.3)) break;
        if (!this.launch('postes', z, n)) break;
        this.count('postes', n);
      }
    }
    if (c.streets && this.left <= (c.streetsFrom ?? 99)) this.pave();
  }

  // Pothole plan - patches every block expected to be broken on election day.
  pave() {
    const s = this.s, c = this.cfg, st = s.calles, t = this.v.tipos.bacheo;
    const busy = this.busy(), zones = {};
    let need = -Math.floor(st.resumen().total * 0.03);
    st.cuadras.forEach((q, i) => {
      const cat = st.categoria(st.estado[i]);
      if (!cat || cat === 'bueno' || q.x === undefined || busy.has(q.id)) return;
      const wear = ((q.avenida ? 1.8 : 0.9) * (st.bacheada[i] ? 1.3 : 1) + 0.4) * this.left;
      if (st.estado[i] - wear >= 30) return;
      (zones[q.zone] ??= []).push(q);
      need++;
    });
    let canMass = !s.works.list().some((w) => w.tipo.id === 'bacheo' && (w.estado === 'enCurso' || w.estado === 'pausada') && w.lugar.cuadras.length > 30);
    const unit = s.actions.presupuestoCuadras(t, 1).costo;
    while (need > 0 && s.works.canLaunch()) {
      const z = Object.keys(zones).sort((x, y) => zones[y].length - zones[x].length)[0];
      if (!z) break;
      const budget = Math.floor((s.budget.balance - (c.infraReserve ?? 0.3) * this.v.income) / unit);
      const n = Math.min(need, canMass ? 200 : 30, budget, Math.floor((this.left * 30 - 15) / 0.8));
      if (n < 10) break;
      const list = zones[z].splice(0, n);
      if (!this.launch('bacheo', z, list.length, list)) break;
      if (list.length > 30) canMass = false;
      need -= list.length;
      this.count('bacheo', list.length);
    }
  }

  // Threat prevention - pays the quarterly campaign and builds the works that lower it.
  prevent() {
    const s = this.s, st = s.amenaza.st, d = s.amenaza.def();
    if (!st || st.resultado || !d?.prevencion) return;
    const cost = s.actions.costo(d.prevencion.costo);
    if (st.nivel > 10 && s.amenaza.esperaPrevencion() === 0 && this.afford(cost, 0.1)) {
      s.amenaza.prevenir();
      s.budget.adjust({ amount: -cost, reason: d.prevencion.nombre });
      this.count('prev');
    }
    const id = { relleno: 'planta-reciclaje', cuenca: 'pluviales', dengue: 'caps' }[d.id];
    const z = this.zones.find((q) => !s.works.list().some((w) => w.tipo.id === id && w.zone === q));
    const done = s.works.list().filter((w) => w.tipo.id === id).length;
    if (z && st.nivel > 25 && done < 2 && (st.limite - s.engine.elapsedMonths) * 30 > this.v.tipos[id].dias && this.can(id, z) && this.afford(this.price(id), 0.15)) this.launch(id, z);
  }

  // Monthly routine - actions taken when the month opens.
  month() {
    const s = this.s, c = this.cfg;
    this.v.refresh();
    if (c.shock && this.left === c.shock.at) {
      if (c.shock.ap) s.approval.adjustApproval(c.shock.ap);
      if (c.shock.ct) s.approval.adjustControlPolitico(c.shock.ct);
      if (c.shock.op) s.politics.ajustarOposicion(c.shock.op);
      if (c.shock.cash) s.budget.adjust({ amount: c.shock.cash * 1e9, reason: 'shock' });
    }
    this.tick(true);
    if (c.passive) return;
    this.budget();
    this.v.refresh();
    if (c.project && !s.actions.proyectosEnTramite.includes('ordenanza-arbolado') && s.politics.votosEsperados(0.2).aprobada) s.actions.enviarProyecto('ordenanza-arbolado');
    if (c.income) for (const p of s.actions.cfg.proyectos) if (p.unaVez && !s.actions.proyectosVigentes.includes(p.id) && s.politics.votosEsperados(p.dificultad - 0.05).aprobada) s.actions.enviarProyecto(p.id);
    this.cabinet();
    if (c.prevent) this.prevent();
    if (c.works !== 'off') {
      this.obligations();
      this.infra();
      this.works();
    }
    this.tick();
  }
}

// Game loop - plays month by month until the election or an early defeat.
function play(cfg, seed, { trace = false } = {}) {
  const mutate = (sv) => {
    if (cfg.promises) sv.state.campana.elegidas = cfg.promises;
    if (cfg.noIncome) sv.state.budget.state ? (sv.state.budget.state.ingresosFijos = []) : (sv.state.budget.ingresosFijos = []);
  };
  const s = load(seed, mutate, cfg.fresh);
  if (cfg.fresh) s.campana.elegir(cfg.promises ?? ['calles', 'basurales', 'luz']);
  const bot = new Bot(s, cfg, seed);
  const out = { seed, trace: trace ? [] : undefined, leg: null, raw: null };
  const elect = s.mandate.eleccion.bind(s.mandate);
  s.mandate.eleccion = () => { out.raw = raw(s); out.parts = parts(s); return elect(); };
  while (!s.mandate.resultado) {
    s.rng.loadState(E.gl(`sim:${seed}:${s.engine.elapsedMonths}`));
    s.clock.openMonth();
    s.buenasNoticias.tirar();
    bot.month();
    for (let i = 0; i < (cfg.maxDec ?? 60) && !s.clock.cierrePendiente; i++) {
      const open = s.events.getPending().filter((e) => !e.delegadoA && !e.cajoneado);
      if (!open.length) break;
      const ev = open.find((e) => e.templateId.startsWith('catastrofe-')) ?? open[0];
      s.events.resolve(ev.id, bot.decide(ev).id);
      bot.count('dec');
      s.clock.afterDecision();
      if (!s.clock.cierrePendiente) { bot.tick(); if (cfg.streets) bot.infra(); }
    }
    bot.interview();
    s.clock.closeMonth();
    const leg = s.mandate.tomarLegislativa();
    if (leg) out.leg = leg;
    const q = s.mandate.tomarTrimestre();
    if (q && !q.ok) bot.count('fail:' + q.nombre);
    if (trace) out.trace.push(snap(s));
  }
  const r = s.mandate.resultado;
  return Object.assign(out, snap(s), {
    gano: r.gano, tipo: r.tipo, titulo: r.titulo, cat: r.categoria, votos: r.votos ?? 0, puntaje: r.puntaje, metas: r.objetivosCumplidos,
    amenazaRes: s.amenaza.st?.resultado, amId: s.amenaza.st?.id, debate: s.campana.votosDebate,
    prom: s.campana.estado().filter((p) => p.cumple).map((p) => p.id),
    cuenta: s.mandate.cuenta, stats: bot.stats, desglose: trace ? r.desglose : undefined,
  });
}

// Vote breakdown - each term of the election formula, without the 15-85 clamp.
function parts(s) {
  const m = s.mandate, o = m.cfg.eleccion, v = m.deps.vars(), k = o.porPuntoIndice;
  return {
    ap: (v.aprobacion - 50) * o.pesos.aprobacion * k, ct: (v.controlPolitico - 50) * o.pesos.control * k,
    caja: (m.saludPresupuesto() - 50) * o.pesos.presupuesto * k, op: -(m.deps.fuerzaOposicion() - 50) * o.porPuntoFuerzaOposicion,
    prom: s.campana.votos(true) - s.campana.votosDebate, deb: s.campana.votosDebate, am: s.amenaza.votos,
  };
}
const raw = (s) => 50 + sum(parts(s));

// Snapshot - headline numbers after a month closes.
function snap(s) {
  const a = s.approval.getState(), p = s.budget.projectNextMonth(), l = s.alumbrado.zona();
  return {
    mes: s.engine.elapsedMonths, rawNow: raw(s), ap: a.global, ct: a.controlPolitico, op: s.politics.oposicion.fuerza,
    caja: s.budget.balance / 1e6, inc: sum(p.income) / 1e6, net: p.net / 1e6, salud: s.mandate.saludPresupuesto(),
    enc: s.mandate.encuesta().votos, ele: s.mandate.encuesta(true).votos, am: s.amenaza.st?.nivel ?? 0,
    calles: s.calles.resumen().pctMalo, luz: (l.oscuras / l.total) * 100, bas: s.basurales.lista().length,
    fondo: s.approval.getTargets().aprobacion, fondoCt: s.approval.getTargets().control,
  };
}

// Public API - single-game runner.
module.exports = { play, Bot, snap };
