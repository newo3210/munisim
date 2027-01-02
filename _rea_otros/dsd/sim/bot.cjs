const { n, votes, factions, outcome } = require('./metrics.cjs');

// Default strategy - every ablation overrides exactly one of these knobs.
const DEFAULTS = {
  mode: 'lookahead',          // random | greedy | lookahead
  coalition: 'weimar',        // weimar | grand | left | opposition
  chancellor: 'spd',          // spd | z
  dvpPrussia: true,
  ministries: ['labor', 'finance', 'foreign', 'interior', 'economic', 'justice', 'agriculture'],
  plan: 'moderate',           // wtb | moderate | left | none
  planFrom: 0,                // earliest month index to enact the plan
  faction: 'reformist',       // labor | reformist | left | center | balanced
  advisors: ['braun', 'breitscheid', 'aufhauser'],
  midAdvisors: null,          // roster from month 12 until the plan is adopted
  lateAdvisors: null,
  useAdvisors: true,
  holdAdvisor: true,          // keep the advisor action free for the crash
  joos: false,                // campaign for Joos as Zentrum chair in 1928
  save: true,                 // forbid side spending before the first works program
  poorTax: 1,                 // maximum consumption-tax rises
  earlyTax: true,
  ship: 'anti_ship',
  shipVote: null,
  tax: true,
  taxCap: 2,                  // maximum upper tax level the bot raises to
  reparations: true,
  police: true,
  deficit: true,
  snap: false,
  president: 'auto',          // auto | braun | hindenburg
  tolerate: true,
  breakGov: false,            // bring the coalition down at the 1930 insurance crisis
  keepLeft: false,            // protect the left faction from splitting
  radio: false,
  rush: false,                // aggressive funding and faction push for the WTB plan
  court: false,               // scripted 1928 courtship of the Zentrum for Joos
  quiet: false,               // hide the left turn until the 1928 cabinet is formed
  front2: false,              // scripted path to a conciliator KPD and a popular front
  w: {},
};

// Evaluation weights - in SPD vote-share points.
const WEIGHTS = {
  spd: 1, nsdap: 1.3, ally: 0.5, dissent: 0.12, rel: 1, coal: 1.5, res: 0.9, budget: 1,
  unemp: 1, rep: 0.25, anger: 0.15, risk: 1, gov: 15, faction: 0.3, force: 0.06, goal: 2,
};

// Lookup tables - advisor factions, goals, and choices the bot never takes.
const ADV = {
  centrist: ['hilferding', 'wels', 'muller', 'breitscheid'],
  reformist: ['severing', 'braun', 'juchacz', 'pfulf'],
  left: ['levi', 'sender', 'rosenfeld', 'seydewitz', 'siemsen'],
  labor: ['leipart', 'aufhauser', 'wissell', 'woytinsky'],
  neorev: ['mierendorff', 'schumacher', 'leber', 'wirth'],
  nonfactional: ['baade', 'hirschfeld', 'radbruch', 'stampfer'],
};
const ADV_GROUP = {};
for (const g in ADV) for (const a of ADV[g]) ADV_GROUP[a] = g;
const GOALS = ['welfare', 'economy', 'finance', 'labor', 'unemployment', 'women', 'education', 'economic_plan', 'agriculture', 'reichswehr'].map((k) => k + '_goal_spd');
const PGOALS = ['economy', 'labor', 'finance', 'tariff', 'education', 'agriculture', 'foreign'].map((k) => k + '_goal_spd_peoples');
const SPLIT = { left: 'left_split', center: 'centrists_resign', labor: 'unions_independent', reformist: 'reformists_resign' };
const SKIP = /^(easy_discard|cancel_advisor_action|prevScene)$|return_hand|easy_discard_1/;
const BAN = /snap_election|against_toleration|clear_agenda|money_printer|stimulation|bring_down|coalition_affairs\.elections|break_toleration|election_1928\.no_govt|bruning_oppo|\.vonc$|against_right_and_left|unban_sa|unban_sh|shuffle_cabinet\.shuffle|economic_policy\.austerity|customs_union|foreign_policy\.expose|secularize|cut_funding|cancel_elections|boycott_elections|international_relations\.america|thalmann_chancellor|support_thalmann|round2_thalmann|give_up_prussia|vote_threshold|ideology\.socpat|\.drop_|far_right_win|reichsbanner\.cut_rb|view_candidates$|fiscal_policy\.(raise_tariffs|raise_overall)|labor_rights\.unemployment_insurance|expel_|confronting_nazis\.not_a_big_deal|unban_rfb|fiscal_menu$|labor_rights_menu$|fp_menu$|economic_plan_menu$/;
const SPEND = /increase_spending|womens_rights\.welfare|public_hs|education_science\.(kwg|applied|medical)|judiciary\.reform|agricultural_policy\.(land|agri|pro_|state)|military_policy\.(increase|reform)|support_austria_2|awaken_2/;
const NOOP = /^(return|fundraising\.maintain|reichsbanner\.same|party_organizations\.nothing|inter_party_relationships\.spd_alone)$/;
const IDEOLOGY = { labor: 'labor', reformist: 'reform', left: 'class_struggle', center: 'centrist' };
const COALITIONS = {
  weimar: ['spd_majority', 'weimar_coalition', 'weimar_coalition_liberal_parliament', 'social_catholic_coalition', 'social_liberal_coalition', 'grand_coalition', 'social_liberal_coalition_cvp', 'social_catholic_coalition_cvp', 'unity_government', 'popular_front_coalition', 'brauns_dilemma', 'spd_minority', 'left_coalition'],
  grand: ['spd_majority', 'grand_coalition', 'weimar_coalition', 'weimar_coalition_liberal_parliament', 'social_catholic_coalition', 'social_liberal_coalition', 'social_liberal_coalition_cvp', 'social_catholic_coalition_cvp', 'unity_government', 'popular_front_coalition', 'brauns_dilemma', 'spd_minority', 'left_coalition'],
  left: ['spd_majority', 'left_coalition', 'popular_front_coalition', 'spd_minority', 'weimar_coalition', 'weimar_coalition_liberal_parliament', 'social_catholic_coalition', 'social_liberal_coalition', 'grand_coalition', 'unity_government', 'brauns_dilemma'],
  opposition: ['right_coalition', 'center_right_coalition', 'bourgeois_coalition', 'no_majority', 'no_majority_moderate', 'no_majority_right', 'grand_coalition'],
};
const FALLBACK = ['no_majority', 'no_majority_moderate', 'no_majority_right', 'bourgeois_coalition', 'center_right_coalition', 'right_coalition', 'srpd_weimar_coalition', 'srpd_grand_coalition', 'srpd_unity_government', 'schleicher_left_coalition', 'far_right_coalition'];

// Helpers - seeded RNG for the random baseline and id splitting.
function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const sub = (id) => id.slice(id.indexOf('.') + 1);
const top = (id) => { const i = id.indexOf('.'); return i < 0 ? id : id.slice(0, i); };
const monthIdx = (Q) => (n(Q, 'year') - 1928) * 12 + n(Q, 'month') - 1;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Bot - chooses cards, advisors and event options for one playthrough.
class Bot {
  constructor(g, cfg, seed) {
    this.g = g;
    this.c = { ...DEFAULTS, ...cfg };
    this.w = { ...WEIGHTS, ...(cfg.w || {}) };
    this.rand = rng(seed);
    this.tried = new Set();
    this.evals = 0;
  }
  pick(a) { return a[Math.floor(this.rand() * a.length)]; }

  // State evaluation - scalar value of a game state.
  evaluate(Q) {
    const w = this.w, c = this.c, v = votes(Q);
    const o = outcome(Q);
    let s = w.spd * (v.spd || 0) - w.nsdap * ((v.nsdap || 0) + 0.6 * (v.dnf || 0) + 0.5 * (v.dnef || 0));
    if (Q.dnvp_ideology === 'Radical') s -= 0.2 * w.nsdap * (v.dnvp || 0);
    if (o.kind === 'civil_war_won') s += 60;
    else if (o.kind === 'long_war') s -= 60;
    else if (!o.survived) s -= 100;
    if (c.mode === 'greedy') return s + 0.5 * clamp(n(Q, 'resources'), 0, 8) + (Q.spd_in_government ? 3 : 0);

    const left = c.coalition === 'left';
    const allies = (v.z || 0) + (v.ddp || 0) + (v.lvp || 0) + (v.srpd || 0) + 0.6 * (v.dvp || 0);
    s += left ? w.ally * ((v.kpd || 0) + (v.sapd || 0)) : w.ally * allies;
    const m = monthIdx(Q);

    // Factions and dissent.
    const F = factions(Q);
    s -= w.dissent * F.dissent;
    for (const f in F.d) {
      const vital = f === 'labor' || (c.keepLeft && f === 'left') || (f === c.faction);
      if (SPLIT[f] && Q[SPLIT[f]]) { s -= (vital ? 14 : 4) * w.risk * (w.dissent ? 1 : 0); continue; }
      const d = F.d[f];
      if (d > 25 && w.dissent) s -= (d - 25) * (vital ? 0.35 : f === 'center' ? 0.25 : 0.15) * (w.dissent / 0.12);
      if (d >= 57 && w.dissent) s -= (vital ? 14 : f === 'center' ? 8 : 4);
    }
    if (c.faction === 'balanced') {
      for (const f of ['left', 'center', 'labor', 'reformist']) s -= 0.08 * Math.abs(F.s[f] - 25);
    } else {
      const tgt = c.faction === 'left' ? 55 : c.faction === 'labor' ? 40 : 45;
      s += w.faction * Math.min(F.s[c.faction] || 0, tgt);
    }
    if (c.rush && c.plan === 'wtb' && !Q.economic_plan) {
      s += 0.6 * clamp(F.s.labor - F.s.center - F.s.left, -25, 6);
    } else if (c.plan === 'wtb' && !Q.economic_plan) {
      const gap = F.s.labor - Math.max(F.s.center, F.s.left);
      s += 0.4 * clamp(gap, -15, 8);
    } else if (c.plan === 'moderate' && !Q.economic_plan) {
      s += 0.4 * clamp(F.s.reformist - Math.max(F.s.center, F.s.left), -15, 8);
    } else if (c.plan === 'left' && !Q.economic_plan) {
      s += 0.4 * clamp(F.s.left - Math.max(F.s.center, F.s.labor, F.s.reformist), -20, 8);
    }
    // The 1930 insurance compromise needs reformist + center >= left + labor.
    if (!left && (Q.in_grand_coalition || (Q.lvp_formed && Q.in_weimar_coalition)) && m >= 18 && m < 50 && n(Q, 'unemployment_insurance_crisis') < 2 && !c.breakGov && !c.rush) {
      const bal = F.s.reformist + F.s.center - F.s.left - F.s.labor;
      if (c.plan === 'wtb') s += 0.4 * clamp(F.s.reformist + F.s.center - F.s.left - F.s.labor / 2, -15, 22);
      else s += 0.25 * clamp(bal, -20, 6);
    }

    // Relations with other parties.
    const rel = (p, cap, k) => k * w.rel * clamp(n(Q, p + '_relation'), 0, cap);
    const zCap = c.joos && m < 12 ? 72 : 60;
    const lib = Q.lvp_formed ? 'lvp' : 'dvp';
    if (left && c.front2) s += rel('kpd', 60, 0.4) + rel('z', c.court && m < 12 ? 64 : 62, c.court && m < 12 ? 0.8 : 0.3) + rel(lib === 'dvp' ? 'ddp' : lib, 55, 0.12) + 2 * Math.min(4, n(Q, 'communist_coalition')) + (Q.wittorf_soviet_union ? 10 : 0) + (Q.comintern_seen ? 5 : 0) + w.ally * allies;
    else if (left) s += rel('kpd', 75, 0.3) + rel('z', 60, 0.12) + rel(lib === 'dvp' ? 'ddp' : lib, 55, 0.08) + 2 * Math.min(4, n(Q, 'communist_coalition')) + (Q.wittorf_soviet_union ? 10 : 0) + (Q.comintern_seen ? 5 : 0);
    else {
      s += rel('z', zCap, c.court && m < 12 ? 0.8 : c.joos && m < 12 ? 0.3 : 0.14) + rel(lib, 65, 0.14) + (Q.lvp_formed ? 0 : rel('ddp', 65, 0.1));
      s += (m < 11 ? 1 : 0.5) * w.rel * clamp(n(Q, lib + '_left') - n(Q, lib + '_right'), -10, m < 11 ? 6 : 10);
      if (!Q.lvp_formed) s += 0.2 * w.rel * clamp(n(Q, 'ddp_left') - n(Q, 'ddp_right'), -8, 8);
      s += rel('kpd', 40, 0.02);
    }
    if (Q.kpd_leader === 'Conciliators') s += left ? 10 : 3;
    if (Q.z_ideology === 'Left') s += c.court ? 30 : 6;

    // Government stability.
    const gov = !!Q.spd_in_government;
    if (gov) s += c.coalition === 'opposition' ? 0 : w.gov + (Q.chancellor_party === 'SPD' ? 4 : 0);
    else if (Q.spd_toleration) s += c.tolerate ? 4 : -2;
    if (Q.spd_prussia) s += 6 + (Q.prussia_leader === 'Braun' || Q.prussia_leader === 'Rosenfeld' ? 4 : 0);
    if (gov) {
      const cd = (p, lim) => { const d = Math.max(0, n(Q, p + '_coalition_dissent')); return w.coal * (1.6 * d + 0.6 * d * d + (d >= lim ? 10 : 0)); };
      const g1 = Q.in_grand_coalition, w1 = Q.in_weimar_coalition;
      if (g1 || w1 || Q.in_popular_front) s -= cd('z', g1 ? 3 : 4);
      if (g1 || w1) s -= Q.lvp_formed ? cd('lvp', 3) : cd('ddp', 4);
      if (Q.in_social_catholic_coalition) s -= cd('z', 4);
      if (g1 && !Q.lvp_formed) s -= cd('dvp', 3) * (m < 11 ? 1.8 : 1);
      if (Q.in_left_front || Q.in_popular_front) s -= cd('kpd', 3);
      if (Q.president === 'Hindenburg' && Q.chancellor !== 'Brüning') s -= w.anger * clamp(n(Q, 'hindenburg_angry'), 0, 130) + (n(Q, 'hindenburg_angry') >= 115 ? 10 : 0);
      if (Q.spd_government_burden_seen) {
        let goals = 0;
        for (const k of GOALS) if (Q[k] >= 1) goals++;
        if (n(Q, 'goal_spd_cancel') >= 1) s -= 1.5 * w.goal; else s += w.goal * Math.min(2, goals);
        if (Q.spd_government_burden_peoples) {
          if (n(Q, 'goal_spd_cancel_peoples') >= 1) s -= w.goal; else if (PGOALS.some((k) => Q[k] >= 1)) s += w.goal;
        }
      }
      if (Q.foreign_minister_party === 'SPD' && n(Q, 'reparations') <= -2) s += 10 + (Q.reparations_resolved ? 15 : 0);
    } else s -= 0.06 * clamp(n(Q, 'hindenburg_angry_bruning'), 0, 220);

    // Resources and budget.
    const r = Math.max(0, n(Q, 'resources'));
    s += w.res * (1.3 * Math.min(r, 2) + 0.8 * clamp(r - 2, 0, 3) + 0.3 * Math.max(0, r - 5));
    if ((c.court && m < 12) || (c.front2 && m < 24)) s += 2 * Math.min(r, 3);
    s += 0.8 * w.res * clamp(n(Q, 'dues'), 0, 5) * Math.max(0, (72 - m) / 36);
    const b = n(Q, 'budget');
    const saving = this.saving(Q);
    const later = !saving && c.plan !== 'none' && m < 66 && n(Q, 'unemployed') > 9;
    const need = saving ? this.reserve(Q) : later ? 2 : 1;
    const bv = (saving ? 5 : later ? 3 : 1.2) * w.budget;
    const bval = (x) => bv * clamp(x, 0, need) + 0.6 * clamp(x - need, 0, 4) - (saving ? 5 : 3) * Math.max(0, -x) - (x <= -5 ? 15 : 0);
    s += (gov || m < 6 ? 1 : 0.2) * bval(b);

    // Economy.
    const u = n(Q, 'unemployed');
    const eu = Math.max(0, u - n(Q, 'workers_aid') * n(Q, 'workers_aid_support'));
    const pre = m < 21 ? 0.5 : 1;
    s -= pre * w.unemp * (0.9 * Math.max(0, u - 6) + 0.6 * Math.max(0, u - 13) + 0.3 * Math.max(0, eu - 12) + (u >= 15 ? 3 : 0));
    s += pre * w.unemp * 0.9 * clamp(n(Q, 'economic_growth'), -10, 7);
    const inf = n(Q, 'inflation');
    s -= w.unemp * (1.2 * Math.max(0, inf - 4.5) + (inf >= 7 ? 5 : 0) + 0.3 * Math.max(0, -inf - 1));
    const wp = n(Q, 'works_program');
    if (c.plan !== 'none' || !gov) s += (wp >= 1 ? 60 : 0) + (wp >= 2 ? 8 : 0) + 2 * clamp(wp - 2, 0, 3);
    s += 1.2 * Math.max(0, n(Q, 'wtb_enactment_continuation_finish') - n(Q, 'time')) + 0.4 * Math.max(0, n(Q, 'reformist_plan_time') - n(Q, 'time'));
    s += 0.4 * clamp(n(Q, 'welfare'), -3, 3);
    if (!Q.economic_plan) {
      if (c.plan === 'wtb') {
        s += 3 * Math.min(10, n(Q, 'wtb_support')) + 0.15 * Math.min(200, n(Q, 'wtb_points')) + 1.5 * Math.min(3, n(Q, 'crisis_urgency'));
        if (F.s.labor >= F.s.center + F.s.left) s += 3;
      }
      if (c.plan === 'moderate') s += 4 * Math.min(3, n(Q, 'moderate_plan_support')) + n(Q, 'crisis_urgency');
      if (c.plan === 'left') s += 3 * Math.min(5, n(Q, 'nationalization_support')) + n(Q, 'crisis_urgency');
    } else if (c.plan !== 'none') s += 60;
    if (c.plan === 'wtb' && saving && m >= 11) s += 4 * Math.min(2, Math.max(0, n(Q, 'pro_labor')));
    if (gov && Q.interior_minister_party === 'SPD') s += 10 * Math.min(0.7, n(Q, 'interior_police_loyalty')) + 3 * Math.min(3, n(Q, 'investigate_far_right'));
    if (Q.sa_banned) s += 3;

    // Risks and republic support.
    const risk = (x, k) => w.risk * (k * Math.max(0, x) + 0.25 * Math.max(0, x - 5) ** 2 + (x >= 10 ? 15 : 0));
    s -= risk(n(Q, 'capital_strike_progress'), 1.3) + risk(n(Q, 'coup_progress'), 2);
    const anti = (v.kpd || 0) + (v.nsdap || 0) + (v.dnvp || 0) + (v.other || 0) + (v.dnf || 0);
    s += w.rep * clamp(n(Q, 'pro_republic'), 0, Math.max(60, 108 - anti)) - 0.08 * n(Q, 'nationalism');
    s += 0.4 * Math.min(4, n(Q, 'democratization')) + 0.3 * Math.min(4, n(Q, 'pacifism')) + 0.5 * Math.min(4, n(Q, 'nazi_urgency'));
    if (m < 36) s += (c.radio ? 4 : 1.5) * Math.min(4, n(Q, 'radio'));
    if (gov && Q.foreign_minister_party === 'SPD' && c.reparations) s += 1.5 * Math.min(7, n(Q, 'west_relation')) + 2 * Math.min(4, n(Q, 'reparations_negotiation'));
    else s += 0.2 * Math.min(5, n(Q, 'west_relation'));
    if (Q.rubicon) s -= 15;
    if (Q.president_ideology === 'Left') s += 10;

    // Paramilitary balance.
    const rb = Math.max(0, n(Q, 'rb_strength') * n(Q, 'rb_militancy'));
    const pr = Q.spd_prussia ? Math.max(0, n(Q, 'prussian_police_strength') * n(Q, 'prussian_police_militancy') * n(Q, 'prussian_police_loyalty')) : 0;
    const fr = Math.max(0, n(Q, 'sa_strength') * n(Q, 'sa_militancy')) + Math.max(0, n(Q, 'sh_strength') * n(Q, 'sh_militancy'));
    const rfb = Math.max(0, n(Q, 'rfb_strength') * n(Q, 'rfb_militancy'));
    const tot = rb + pr + fr + rfb;
    if (tot > 0) s += w.force * (100 * (rb + pr + (left ? rfb : 0) - fr)) / tot;
    s -= 0.15 * n(Q, 'strife');
    return s;
  }

  // Budget planning - cash to hold for the first works program.
  saving(Q) { return this.c.plan !== 'none' && !n(Q, 'works_program') && monthIdx(Q) < 60; }
  cost(Q) {
    if (this.c.plan === 'moderate') return 2;
    if (this.c.plan === 'left') return 4 - (n(Q, 'works_councils') >= 2) - (n(Q, 'works_councils') >= 3) - (n(Q, 'socializations') + n(Q, 'nationalization_progress') >= 2);
    return n(Q, 'works_councils') >= 2 || n(Q, 'socializations') >= 1 || n(Q, 'pro_labor') >= 2 ? 3 : 4;
  }
  reserve(Q) {
    const m = monthIdx(Q);
    const foreign = this.c.reparations && Q.foreign_minister_party === 'SPD';
    if (this.c.plan === 'moderate' && this.c.planFrom < 26) return this.cost(Q) + (m < 21 ? 2 : 0) + (this.c.extraReserve || 0);
    if (this.c.rush) return this.cost(Q) + (m < 21 ? 2 : 0) + (m < 24 ? 2 : 0) + (m < 26 ? 1 : 0) + (this.c.extraReserve || 0);
    let r = this.cost(Q) + (m < 21 ? 2 : 0) + (m < 24 ? 2 : 0) + (this.c.extraReserve || 0);
    if (foreign && n(Q, 'reparations') > -2) r -= 2;
    return r;
  }

  // Tax policy - which tax rise, if any, the budget plan calls for.
  taxChoice(Q) {
    const c = this.c;
    if (!c.tax) return null;
    const m = monthIdx(Q), b = n(Q, 'budget');
    const want = this.saving(Q) ? this.reserve(Q) : (c.plan === 'moderate' || c.plan === 'left') && n(Q, 'unemployed') > 12 && m < 66 ? 2 : 0;
    if (b >= want) return null;
    const lib = Q.lvp_formed ? 'lvp' : 'dvp';
    const dvpIn = Q.in_grand_coalition || (Q.lvp_formed && Q.in_weimar_coalition);
    const d = n(Q, lib + '_coalition_dissent'), t = n(Q, 'upper_tax_rates');
    if (c.taxMode) return n(Q, 'lower_tax_rates') < c.taxCap ? c.taxMode : null;
    if (c.rush && this.saving(Q)) {
      if ((!dvpIn || d < 2) && t < c.taxCap && n(Q, 'capital_strike_progress') < 4) return 'raise_rich';
      if (n(Q, 'lower_tax_rates') < c.poorTax) return 'raise_poor';
      return null;
    }
    const calm = !dvpIn || (d < 1 && (m >= 10 || (c.earlyTax && Q.foreign_minister_party !== 'DVP')));
    if (calm && t < c.taxCap && n(Q, 'capital_strike_progress') < 3) return 'raise_rich';
    const short = this.saving(Q) && b < want && (m >= 14 || want - b > 2);
    if (short && n(Q, 'lower_tax_rates') < c.poorTax) return 'raise_poor';
    if (short && dvpIn && d < 2 && m >= 14 && t < c.taxCap && n(Q, 'capital_strike_progress') < 3) return 'raise_rich';
    return null;
  }

  // Scripted rules - fixed preferences for strategic menus.
  rule(scene, ids) {
    const Q = this.g.Q, c = this.c, t = top(scene);
    const has = (x) => ids.find((id) => id === x || sub(id) === x);
    const first = (list) => { for (const x of list) { const id = has(x); if (id && !this.tried.has(scene + '>' + id)) return id; } return null; };
    if (t === '1934_end') return has('game_over_1934');
    if (t === 'shuffle_leadership') return this.shuffleRule(scene, ids);
    if (c.mode === 'greedy') {
      if (scene === 'election_1928.ministries') return first([...c.ministries, 'no_more']);
      if (scene === 'election_1928.coalition_menu') return first([...COALITIONS.weimar, ...FALLBACK]);
      return null;
    }
    const left = c.coalition === 'left';
    if (c.rush || c.court || c.front2) { const r = this.script(t, scene, has, first); if (r) return r; }

    if (c.stayOut && t === 'dnvp_collapse_right_coalition') return first(['vonc_no', 'vonc_yes']);
    if (t === 'election_1928') {
      if (scene === 'election_1928') return has('election_algorithm');
      if (scene === 'election_1928.coalition_menu') return first([...(c.front2 ? ['spd_majority', 'popular_front_coalition'] : []), ...COALITIONS[c.coalition], ...FALLBACK]);
      if (scene === 'election_1928.ministries') return first([...(c.dvpPrussia ? ['dvp_prussia_1'] : []), ...c.ministries, 'no_more']);
      if (c.coalition === 'opposition') {
        const r = first(['right_coalition_sure', 'center_right_coalition_sure', 'no_govt', 'no_govt_goals', 'trap', 'bruning_oppo', 'right_coalition_2', 'center_right_coalition_2', 'reject_unity_government']);
        if (r) return r;
      }
      const ch = c.chancellor === 'z' ? ['z_chancellor_wirth', 'z_chancellor', 'muller', 'wels'] : ['muller', 'wels', 'breitscheid_coalition_chancellor', 'braun', 'braun_3', 'z_chancellor_wirth', 'z_chancellor'];
      const tol = c.tolerate ? ['toleration_wirth', 'toleration_bruning', 'toleration_bruning_right'] : ['new_elections'];
      const join = c.coalition === 'opposition' ? [] : ['join_bruning', 'unity_government', 'unity_government_2'];
      const r = first(['right_coalition_sure', 'center_right_coalition_sure', ...ch, 'z_chancellor_cvp', 'muller_majority_chancellor', 'wels_majority_chancellor',
        'left_coalition_possible', 'great_popular_front', 'popular_front_2', 'left_coalition_relations', 'left_coalition_resources', 'left_coalition_relations_2', 'left_coalition_resources_2',
        'popular_front_democracy', 'popular_front_braun', 'popular_front_resources', 'popular_front_relations', 'popular_front_resources_2',
        'popular_front_prussia_weimar', 'popular_front_prussia_groko', 'left_front_prussia_weimar', 'left_front_prussia_groko',
        'use_resources_weimar', 'use_resources_groko', 'dvp_prussia', 'beg_dvp', 'beg_lvp', 'beg_dvp_2',
        'emergency_braun', 'breitscheid_emergency_chancellor', 'finalize_cvp_demands', ...join, ...tol]);
      if (r) return r;
      if (scene.endsWith('cvp_demands_menu')) return first(['cvp_women', 'cvp_reichsbanner', 'cvp_ministers', 'cvp_chancellor', 'cvp_economy', 'refuse_cvp_demands']);
      return null;
    }
    if (t === 'prussia_election_1928') {
      if (scene.endsWith('.coalition_menu')) {
        const base = ['spd_majority', 'socialist_front', ...(c.dvpPrussia && monthIdx(Q) < 24 ? ['grand_coalition_prussia'] : []), 'weimar_coalition_prussia', 'social_christian_coalition_prussia', 'social_liberal_coalition_prussia', 'grand_coalition_prussia',
          'minority_weimar_coalition', 'minority_social_christian_coalition_prussia', 'minority_social_liberal_coalition_prussia', 'minority_grand_coalition_prussia', 'spd_minority', 'popular_front_coalition_prussia', 'left_coalition_prussia'];
        return first(left ? ['spd_majority', 'popular_front_coalition_prussia', ...base] : base);
      }
      if (has('give_up_prussia')) return ids.find((id) => !/give_up/.test(id));
      return null;
    }
    if (t.startsWith('presidential_election_1932')) {
      if (has('run_braun') || has('support_hindenburg') || has('run_eckener') || has('run_rosenfeld')) {
        const strong = n(Q, 'spd_votes') >= 30 && n(Q, 'nsdap_votes') < 25;
        const own = left ? ['run_rosenfeld', 'run_braun'] : ['run_braun', 'run_rosenfeld'];
        const safe = ['support_hindenburg', 'run_eckener', 'support_reactionary'];
        const go = c.president === 'braun' || (c.president === 'auto' && (strong || left));
        return first(go ? [...own, ...safe] : [...safe, ...own]);
      }
      const conv = ids.filter((id) => /convince|pay_|_relations|_resources|sapd_thalmann/.test(sub(id)) && !this.tried.has(scene + '>' + id));
      if (conv.length) return conv[0];
      if (has('round2_vote')) {
        const weak = n(Q, 'spd_votes') < 26 && n(Q, 'nsdap_votes') > 25;
        return (weak && first(['round2_hindenburg'])) || has('round2_vote');
      }
      return first(['hope', 'endorsements_braun', 'endorsements_rosenfeld', 'endorsements_eckener', 'round2_menu']);
    }

    // Plan and faction choices.
    const P = c.plan;
    switch (t) {
      case 'black_thursday': return has(P === 'none' ? 'cap' : 'do_something');
      case 'wtb_conceptualized': return first([{ wtb: 'wtb_plan', moderate: 'reformist_plan', left: 'left_plan', none: 'center_plan' }[P], 'center_plan']);
      case 'wtb_proposed': return P === 'wtb' ? first(['situation', 'wtb_support', ...(c.rush ? ['labor_influence'] : []), 'wtb_plan']) : has('center_plan');
      case 'crisis_program':
        if (P === 'wtb') return first(['support_labor', 'support_labor_pre', 'defer']);
        if (P === 'moderate') return first(['support_moderate', 'defer']);
        if (P === 'left') return first(['support_left', 'defer']);
        return first(['defer', 'support_centrist']);
      case 'economic_policy': {
        if (P === 'none' || monthIdx(Q) < c.planFrom) return has('root') || has('return');
        const order = ['implement_wtb_no_deficit', 'lautenbach_wtb', 'lautenbach_continuation', 'moderate_plan', 'moderate_plan_limited_budget'];
        order.push('wtb_continuation');
        if (n(Q, 'inflation') < 5) order.push('wtb_2');
        if (this.deficitOk(Q)) order.push('implement_wtb_deficit');

        if (n(Q, 'capital_strike_progress') < 6 && (n(Q, 'unemployed') > 9 || !n(Q, 'works_program'))) order.push('nationalize_1', 'nationalize_2', 'nationalize_deficit_1');
        return first([...order, 'root', 'return']);
      }
      case 'levi': case 'rosenfeld':
        if (left && (monthIdx(Q) < 20 || n(Q, 'kpd_relation') < 65) && n(Q, 'kpd_relation') < 70) return has('kpd_cooperation');
        return P === 'left' && !Q.economic_plan ? has('building_the_left') : null;
      case 'sender': return P === 'left' && !Q.economic_plan ? has('crisis') : null;
      case 'blutmai': return left ? has(n(Q, 'kpd_relation') < 40 ? 'allow' : 'allow_police') : null;
      case 'enemies':
        if (left) return has('far_right');
        if (P === 'wtb' && !Q.economic_plan) return has(n(Q, 'nsdap_votes') >= 8 ? 'nsdap' : 'anti_dem');
        return null;
      case 'labor_rights': {
        const lib = Q.lvp_formed ? 'lvp' : 'dvp';
        const d = Q.in_grand_coalition || (Q.lvp_formed && Q.in_weimar_coalition) ? n(Q, lib + '_coalition_dissent') : 0;
        if (has('balance')) return has('balance');
        if (this.preempt(Q) && has('unemployment_insurance')) return has('unemployment_insurance');
        if (P === 'wtb' && this.saving(Q) && this.cost(Q) > 3 && monthIdx(Q) < 16 && d < 1) return has('working_hours');
        return null;
      }
      case 'economic_democracy':
        if (P === 'left' && n(Q, 'capital_strike_progress') < 4) return first(['expand_councils', 'expand_councils_2', 'expand_councils_3']);
        return null;
      case 'leipart': case 'baade': return P === 'wtb' && !Q.economic_plan ? has('depression') : null;
      case 'hilferding':
        if (this.taxChoice(Q) && has('finance_ministry_')) return has('finance_ministry_');
        return c.faction === 'center' ? has('against_right_and_left') : null;
      case 'stampfer': return first(['support_' + ({ reformist: 'reform' }[c.faction] || c.faction), c.faction !== 'balanced' ? 'faction_support_' : '']);
      case 'wissell': return P === 'wtb' && this.preempt(Q) ? has('labor_rights_') : null;
      case 'muller': return left && c.snap && Q.kpd_leader === 'Conciliators' ? has('snap_election') : null;
      case 'media': return c.radio ? first(['radio_3', 'radio_2', 'radio']) : null;
      case 'peoples_party': return c.neo ? first(['support_peoples_party', 'build_support']) : null;
      case 'ideology':
        if (left && !Q.ideology) return has('class_struggle');
        return IDEOLOGY[c.faction] ? has(IDEOLOGY[c.faction]) : null;
      case 'center_party_conference': return c.joos || c.court ? first(['joos', 'joos_campaign', 'kaas']) : has('kaas');
      case 'unemployment_insurance_0': case 'unemployment_insurance_0_lvp':
        return first(['accept_compromise_good', 'accept_compromise_worse', 'compromise', 'accept']);
      case 'unemployment_insurance_1': case 'unemployment_insurance_1_lvp': {
        const ok = n(Q, 'reformist_strength') + n(Q, 'center_strength') >= n(Q, 'left_strength') + n(Q, 'labor_strength');
        if (c.breakGov) return first(['gift', 'destroy']);
        return first(['gift', ...(ok ? ['accept_compromise', 'compromise'] : []), 'prolong', 'accept', 'compromise', 'destroy']);
      }
      case 'schacht_vs_hilferding': return has('expose_him');
      case 'police':
        if (!c.police) return null;
        if (n(Q, 'interior_police_loyalty') < 0.55) return !left && !Q.rfb_banned && !Q.n_rfb_banned ? has('domestic_enemies') : has('loyalty');
        if (n(Q, 'investigate_far_right') < 1 || (n(Q, 'investigate_far_right') < 3 && !has('deport_hitler') && (Q.sa_banned || n(Q, 'nazi_urgency') < 3))) return has('investigate_far_right');
        return null;
      case 'domestic_enemies': return !left && c.police && n(Q, 'interior_police_loyalty') < 0.55 ? has('ban_rfb') : null;
      case 'education_science':
        if (left || monthIdx(Q) > 30) return null;
        return first(['vocational_major', 'vocational_minor', 'dem_minor', 'school_boards', 'curriculum', 'structure']);
      case 'labor_affairs': return !Q.labor_affairs_seen || !Q.strike_term_seen ? (P === 'wtb' || left ? has('support_labor') : has('balance')) : null;
      case 'panzerkreuzer_pre': return c.ship ? has(c.ship) : null;
      case 'panzerkreuzer': return c.shipVote ? has(c.shipVote) : null;
      case 'wittorf_affair': return left ? first(['secret', 'nothing']) : null;
      case 'kpd_conference': return has('conciliator_success');
      case 'neorevisionism': return first([c.neo ? 'support_neo' : 'no_new_ideas', 'root']);
      case 'inter_party_relationships':
        if (c.joos && !left && monthIdx(Q) < 11 && n(Q, 'z_relation') < 62 && has('center')) return has('center');
        if (left) return first(['yes_history', n(Q, 'kpd_relation') < 62 && (!Q.kpd_rectified_history || Q.kpd_coalition_success) ? 'kpd' : '']);
        return null;
      case 'international_relations':
        if (left && !Q.comintern_seen) return has('comintern');
        if (!Q.economic_plan && P === 'moderate') return has('fr_uk');
        if (!Q.economic_plan && P === 'wtb') return has('scandi');
        if (left) return has('austria');
        return null;
      case 'foreign_policy':
        if (left && Q.wittorf_secret && !Q.wittorf_soviet_union) return first(['wittorf', 'soviet_economic_aid_yes', 'improve_soviet']);
        if (left && monthIdx(Q) < 8) return has('root');
        if (!c.reparations) return null;
        return first(['settle_reparations', 'reduce_reparations', ...this.foreignPrep(Q)]);
      case 'fiscal_policy': {
        const x = this.taxChoice(Q);
        return x ? has(x) : null;
      }
      case 'breitscheid':
        if (left && !Q.comintern_seen) return has('breitscheid_international');
        if (left && Q.wittorf_secret && !Q.wittorf_soviet_union && n(Q, 'budget') >= 1) return has('breitscheid_foreign');
        if (left && monthIdx(Q) < 8) return null;
        if (c.reparations && Q.young_plan_ratified && n(Q, 'reparations') > -2 && n(Q, 'reparations_negotiation') >= 3 && n(Q, 'west_relation') >= 4) return has('breitscheid_foreign');
        if (c.reparations && Q.france_left_seen && !Q.reparations_resolved && !Q.lausanne_seen && n(Q, 'reparations') <= -2 && n(Q, 'west_relation') >= 6) return has('breitscheid_foreign');
        return null;
      case 'aufhauser':
        if (P === 'left' && !Q.economic_plan) return has('crisis');
        return P === 'moderate' && !Q.economic_plan ? has('moderate_economic_plan') : null;
      case 'woytinsky':
        if (P !== 'wtb') return null;
        if (has('plan')) return has('plan');
        if (has('carry_out_policy') && monthIdx(Q) >= c.planFrom && this.canEnact(Q)) return has('carry_out_policy');
        return Q.economic_plan ? null : has('depression');
      case 'confronting_nazis': return P !== 'none' && !Q.economic_plan ? has('economic_crisis') : null;
      case 'coalition_affairs': return c.dvpPrussia ? has('dvp_prussia_2') : null;
    }
    if (c.tolRule && t.startsWith('cabinet_')) { const r = first(c.tolerate ? ['tolerate'] : ['dont_tolerate', 'no_tolerate']); if (r) return r; }
    if (t.startsWith('vote_of_no_confidence')) return first(['resources', ...(c.dvpPrussia ? ['dvp_prussia_2'] : []), 'try_assuage']);
    return null;
  }

  // Route scripts - opening moves for the second-round strategies.
  script(t, scene, has, first) {
    const Q = this.g.Q, c = this.c, m = monthIdx(Q), P = c.plan;
    const court = c.court && m < 11 && n(Q, 'z_relation') < 62;
    const pre = c.front2 && m < 20 && Q.kpd_leader !== 'Conciliators';
    const soviet = c.front2 && Q.wittorf_secret && !Q.wittorf_soviet_union && m < 17;
    const snap = c.front2 && c.snap && Q.kpd_leader === 'Conciliators' && !Q.in_popular_front && !Q.in_left_front && m < 40;
    const lib = Q.lvp_formed ? 'lvp' : 'dvp';
    const cd = Math.max(n(Q, lib + '_coalition_dissent'), n(Q, 'z_coalition_dissent'));
    if (c.quiet) {
      if (t === 'inter_party_relationships') {
        if (has('yes_history')) return has('yes_history');
        if (pre && m >= 4 && n(Q, 'kpd_relation') < 40) return has('kpd');
        if (pre && m >= 14 && n(Q, 'kpd_relation') < 46) return has('kpd');
        if (n(Q, 'z_relation') < 58) return has('center');
        return null;
      }
      if (t === 'ideology' && m < 12) return has('centrist');
      if (t === 'ideology') return has(P === 'left' ? 'class_struggle' : 'centrist');
      if (t === 'international_relations' && Q.comintern_seen && pre) return n(Q, 'kpd_relation') < 48 ? has('comintern') : null;
      if (t === 'breitscheid' && !Q.comintern_seen) return has('breitscheid_international');
      if (t === 'blutmai') return first([n(Q, 'kpd_relation') < 45 ? 'allow' : 'allow_police', 'allow']);
      if ((t === 'levi' || t === 'rosenfeld') && !pre) return null;
    }
    switch (t) {
      case 'inter_party_relationships':
        if (court && (Q.spd_in_government || !c.front2)) return has('center');
        if (pre && n(Q, 'kpd_relation') < 50) return first(['yes_history', 'kpd']);
        if (c.front2 && !pre && n(Q, 'z_relation') < 58 && Q.z_ideology !== 'Left') return has('center');
        return null;
      case 'enemies':
        if (court && !c.front2) return has('kpd');
        if (c.front2) return has('far_right');
        return null;
      case 'ideology':
        if (c.front2 && c.court && m < 11) return has('centrist');
        if (c.front2 && !Q.ideology) return has('class_struggle');
        if (c.front2 && Q.ideology === 'centrist' && P === 'left') return has('class_struggle');
        return null;
      case 'braun': case 'muller':
        if (snap && has('snap_election')) return has('snap_election');
        if (court) return has('coalition');
        if (c.rush && cd >= 1) return has('coalition');
        return null;
      case 'panzerkreuzer': return c.court ? has('vote_yes') : c.front2 ? has('abstain') : null;
      case 'prussian_affairs': case 'prussian_affairs_dvp': return court && !c.front2 ? has('ban_rfb') : null;
      case 'severing': return c.rush && n(Q, 'investigate_far_right') < 1 && m < 22 ? has('police_affairs') : null;
      case 'police':
        if (c.rush && c.police && n(Q, 'interior_police_loyalty') < 0.55) return !Q.rfb_banned && !Q.n_rfb_banned ? has('domestic_enemies') : has('loyalty');
        return null;
      case 'leipart': return c.rush && m < 21 && n(Q, 'labor_strength') < n(Q, 'center_strength') + n(Q, 'left_strength') ? has('union_unity') : null;
      case 'labor_affairs': return c.front2 && pre ? has('balance') : null;
      case 'labor_rights':
        if (c.rush && P === 'wtb' && this.saving(Q) && this.cost(Q) > 3 && m < 22 && cd < 2) return has('working_hours');
        return null;
      case 'economic_democracy':
        if (c.rush && P === 'wtb' && this.saving(Q) && this.cost(Q) > 3 && m < 22 && cd < 2) return first(['expand_councils', 'expand_councils_2']);
        return null;
      case 'coalition_affairs':
        if (c.rush && this.saving(Q) && cd >= 2) return first(['resources', 'promise_cuts']);
        return null;
      case 'levi': case 'rosenfeld': return pre ? has('kpd_cooperation') : null;
      case 'blutmai': return c.front2 ? first([n(Q, 'kpd_relation') < 45 && cd < 1 ? 'allow' : 'allow_police', 'allow']) : null;
      case 'breitscheid':
        if (soviet) return has('breitscheid_foreign');
        if (pre) return has('party_discipline');
        return null;
      case 'foreign_policy':
        if (soviet) return first(['wittorf', 'soviet_economic_aid_yes', 'improve_soviet']);
        if (c.front2 && !Q.soviet_export && Q.kpd_leader === 'Conciliators' && n(Q, 'reparations') <= -2 && has('improve_soviet_eco')) return has('improve_soviet_eco');
        return null;
      case 'international_relations':
        if (c.front2 && Q.comintern_seen && pre) return has('comintern');
        return null;
    }
    return null;
  }

  // Foreign prep - steps still needed before reparations can be paused or settled.
  foreignPrep(Q) {
    // The Weltbühne trial (Aug 1929) costs one point of each.
    const pad = monthIdx(Q) < 19 && !Q.weltbuhne_seen ? 1 : 0;
    const west = n(Q, 'west_relation'), neg = n(Q, 'reparations_negotiation');
    if (n(Q, 'reparations') > -2) {
      if (neg >= 3 + pad && west >= 4 + pad) return [];
      if (neg >= 3) return ['improve_west'];
      const gain = 1 + (n(Q, 'pacifism') >= 3) + (n(Q, 'nationalism') <= 50) + (west + 1 >= 3);
      return gain >= 2 && (neg + gain >= 3 + pad || west >= 2) ? ['negotiate', 'improve_west'] : ['improve_west'];
    }
    return !Q.reparations_resolved && west < 6 && monthIdx(Q) >= 40 ? ['improve_west'] : [];
  }

  // Insurance preemption - settle the insurance gap early when the compromise vote is out of reach.
  preempt(Q) {
    if (this.c.rush && monthIdx(Q) >= 22 && monthIdx(Q) < 52 && n(Q, 'unemployment_insurance_crisis') < 2 && (Q.in_grand_coalition || (Q.lvp_formed && Q.in_weimar_coalition))) return n(Q, 'unemployed') >= n(Q, 'unemployment_insurance_threshold') + 4;
    if (this.c.breakGov || monthIdx(Q) < 22 || monthIdx(Q) >= 52 || n(Q, 'unemployment_insurance_crisis') >= 2) return false;
    if (!(Q.in_grand_coalition || (Q.lvp_formed && Q.in_weimar_coalition)) || Q.president !== 'Hindenburg') return false;
    const ok = n(Q, 'reformist_strength') + n(Q, 'center_strength') >= n(Q, 'left_strength') + n(Q, 'labor_strength') + 5;
    return !ok && n(Q, 'unemployed') >= n(Q, 'unemployment_insurance_threshold') + 4 && (n(Q, 'unemployment_insurance_crisis') >= 1 || n(Q, 'reformist_strength') + n(Q, 'center_strength') < n(Q, 'left_strength') + n(Q, 'labor_strength') / 2 + 5);
  }

  // Leadership - target advisor roster and menu navigation.
  roster(Q) {
    const c = this.c;
    const late = Q.economic_plan || monthIdx(Q) >= 48;
    const want = [...((late && c.lateAdvisors) || (c.midAdvisors && monthIdx(Q) >= (c.midAt || 12) && c.midAdvisors) || c.advisors)];
    const ok = (a) => {
      const grp = ADV_GROUP[a];
      if (a === 'muller' && Q.muller_dead) return false;
      if (a === 'levi' && Q.levi_dead) return false;
      if (grp === 'centrist' && a !== 'breitscheid' && Q.centrists_resign) return false;
      if (grp === 'left' && a !== 'sender' && Q.left_split) return false;
      if (grp === 'labor' && a !== 'aufhauser' && Q.unions_independent) return false;
      if (grp === 'neorev' && !(n(Q, 'neorevisionism') > 0)) return false;
      return true;
    };
    const out = want.filter(ok);
    for (const a of ['breitscheid', 'sender', 'braun', 'juchacz', 'baade']) if (out.length < 3 && !out.includes(a)) out.push(a);
    return out;
  }
  needsShuffle(Q) {
    if (!this.c.advisors) return false;
    return this.roster(Q).some((a) => !Q[a + '_advisor']);
  }
  shuffleRule(scene, ids) {
    const Q = this.g.Q, want = this.roster(Q);
    const has = (x) => ids.find((id) => sub(id) === x);
    const missing = want.filter((a) => !Q[a + '_advisor']);
    const extra = ids.find((id) => sub(id).startsWith('remove_') && sub(id) !== 'remove_none' && !want.includes(sub(id).slice(7)));
    if (scene.endsWith('rm_main_menu')) {
      if (extra && missing.length) return extra;
      if (missing.length && n(Q, 'n_advisors') < 3 && has('add_advisors') && !this.tried.has('addfail')) return has('add_advisors');
      return has('remove_none');
    }
    if (scene.endsWith('advisor_menu')) {
      for (const a of missing) {
        const g = has(ADV_GROUP[a]);
        if (g && !this.tried.has('grp>' + a)) { this.target = a; this.tried.add('grp>' + a); return g; }
      }
      return has('remove_none');
    }
    if (this.target && has('add_' + this.target)) return has('add_' + this.target);
    return ids.find((id) => sub(id).startsWith('add_')) || has('rm_main') || ids[0];
  }

  // Option filter - drops undo options and known traps.
  filter(scene, ids, nested) {
    let f = ids.filter((id) => !SKIP.test(id));
    if (!f.length) return ids;
    if (this.c.mode === 'random') return f;
    let g = f.filter((id) => !BAN.test(id) || (this.c.snap && /snap_election/.test(id)) || (this.c.faction === 'center' && /against_right_and_left/.test(id)));
    if (this.c.mode === 'lookahead') {
      if (this.c.plan !== 'left') g = g.filter((id) => !/\.crisis$/.test(id));
      if (this.c.plan !== 'moderate') g = g.filter((id) => !/moderate_economic_plan/.test(id));
      if (this.c.plan !== 'wtb') g = g.filter((id) => !/\.depression$|woytinsky\.plan|carry_out_policy/.test(id));
      if (this.c.plan === 'none' || monthIdx(this.g.Q) < this.c.planFrom) g = g.filter((id) => !/carry_out_policy/.test(id));
      if (!this.c.tax) g = g.filter((id) => !/fiscal_policy\.(raise_rich|raise_poor|raise_overall|raise_tariffs)/.test(id));
      if (!this.c.reparations) g = g.filter((id) => !/reparations$/.test(id));
      if (this.c.coalition !== 'left') g = g.filter((id) => !/\.ban_sh$|persecute_sh|enemies\.bourgeois/.test(id));
      if (this.c.plan !== 'none' && this.c.plan !== 'left' && monthIdx(this.g.Q) < 60) g = g.filter((id) => !/fiscal_policy\.(cut_rich|cut_overall|lower_tariffs)/.test(id) || n(this.g.Q, 'budget') >= 5);
      if (!this.c.neo) g = g.filter((id) => !/build_peoples_party|support_peoples_party/.test(id));
      if (this.c.coalition !== 'left') g = g.filter((id) => !/support_kpd|inter_party_relationships\.kpd|comintern|improve_soviet/.test(id));
      if (!this.w.dissent) g = g.filter((id) => !/party_discipline|left_unity|union_unity|media\.ideological|party_organizations\.culture|enforce_unity|concessions_/.test(id));
      if (!this.c.dvpPrussia) g = g.filter((id) => !/dvp_prussia/.test(id));
      if (ADV_GROUP[top(scene)] && !this.canEnact(this.g.Q)) g = g.filter((id) => !/carry_out_policy/.test(id));
      const Q = this.g.Q;
      if (this.c.noCuts && this.saving(Q)) g = g.filter((id) => !/reduce_spending|promise_cuts/.test(id));
      if (this.c.rush) g = g.filter((id) => !/concessions_center|enemies\.kpd/.test(id) || Q.economic_plan);
      if (this.c.quiet && monthIdx(Q) < 4) g = g.filter((id) => !/class_struggle|kpd|bourgeois|far_right/.test(id));
      if (this.c.front2 && monthIdx(Q) < 20) g = g.filter((id) => !/reduce_spending|promise_cuts|support_employers/.test(id));
      if (this.c.plan !== 'left' && this.saving(Q)) g = g.filter((id) => !/fiscal_policy\.(cut_|lower_tariffs)|economic_democracy\.(cooperatives|nationalize)/.test(id));
      if (this.c.save && this.saving(Q) && n(Q, 'budget') <= this.reserve(Q)) g = g.filter((id) => !SPEND.test(id));
      if (n(Q, 'unemployed') >= 15 || n(Q, 'dues') > n(Q, 'base_dues')) g = g.filter((id) => id !== 'fundraising.increase');
      if (this.c.coalition === 'left') g = g.filter((id) => !/ban_rfb|persecute_rfb|enemies\.(kpd|anti_dem)/.test(id));
      if (this.c.plan === 'wtb' && !Q.economic_plan) g = g.filter((id) => !/enemies\.kpd|concessions_center/.test(id) || n(Q, 'center_dissent') > 45);
    }
    if (g.length) f = g;
    const fresh = f.filter((id) => !this.tried.has(scene + '>' + id));
    return fresh.length ? fresh : f;
  }

  // Lookahead - plays a branch forward and returns its best value.
  rollout(depth, budget) {
    const g = this.g;
    for (let i = 0; i < 40; i++) {
      if (g.halted || g.over) break;
      const scene = g.sceneId;
      if (g.isHand) break;
      const ch = g.choices();
      if (!ch.length) break;
      if (ch.length === 1) { g.chooseAt(ch[0].i); continue; }
      const ids = ch.map((x) => x.id);
      const r = this.rule(scene, ids);
      if (r) { g.chooseAt(ch[ids.indexOf(r)].i); continue; }
      if (scene.startsWith('modinfo')) break;
      let opts = this.filter(scene, ids, true);
      if (opts.length === 1) {
        if (NOOP.test(opts[0])) budget.noop = true;
        g.chooseAt(ch[ids.indexOf(opts[0])].i); continue;
      }
      if (depth <= 0 || budget.left <= 0) {
        // Out of search budget: take the first option and keep going a little.
        if (budget.left-- < -6) break;
        g.chooseAt(ch[ids.indexOf(opts[0])].i);
        continue;
      }
      const snap = g.snapshot();
      let best = -Infinity, pick = null, noop = false, memo = {};
      for (const id of opts.slice(0, 10)) {
        budget.left--;
        budget.noop = NOOP.test(id); budget.memo = {};
        g.branch(snap);
        const v = this.tryBranch(() => g.chooseAt(ch[ids.indexOf(id)].i), depth - 1, budget) - (budget.noop ? 1 : 0);
        if (v > best) { best = v; pick = id; noop = budget.noop; memo = budget.memo; }
      }
      budget.noop = noop; budget.memo = memo;
      if (pick) budget.memo[scene] = pick;
      g.restore(snap); g.sandbox = true;
      return best;
    }
    this.evals++;
    return this.evaluate(g.Q);
  }
  tryBranch(act, depth, budget) {
    try { act(); return this.rollout(depth, budget); } catch (e) { return -1e6; }
  }
  value(act, depth = 2) {
    const snap = this.g.snapshot();
    this.g.branch(snap);
    const budget = { left: 30, memo: {}, noop: false };
    const v = this.tryBranch(act, depth, budget);
    this.g.restore(snap);
    this.lastMemo = budget.memo; this.lastNoop = budget.noop;
    return v;
  }

  // Decision - picks one option in the current scene.
  decide(ch) {
    const g = this.g, scene = g.sceneId;
    const ids = ch.map((x) => x.id);
    if (scene.startsWith('post_event') || scene.startsWith('root')) this.memo = null;
    if (ch.length === 1) return ch[0];
    if (scene === '1934_end') return ch.find((x) => x.id === 'game_over_1934') || ch[0];
    const fin = ch.find((x) => x.id === 'game_over.end_game');
    if (fin) return fin;
    const byId = (id) => ch[ids.indexOf(id)];
    if (this.c.mode === 'random') return byId(this.pick(this.filter(scene, ids)));
    if (scene === 'post_event.events_choice') return ch[0];
    if (this.c.passiveFrom !== undefined && monthIdx(g.Q) >= this.c.passiveFrom) {
      const idle = ch.find((x) => /^(fundraising\.maintain|reichsbanner\.same|inter_party_relationships\.spd_alone|party_organizations\.nothing|rally\.local|media\.campaign|campaigning\.workers|party_disunity\.do_nothing)$/.test(x.id));
      if (idle) return idle;
      const r = this.rule(scene, ids);
      if (r) { this.tried.add(scene + '>' + r); return byId(r); }
      return byId(this.filter(scene, ids)[0]);
    }
    let id = this.rule(scene, ids);
    if (!id && this.memo && ids.includes(this.memo[scene])) { id = this.memo[scene]; delete this.memo[scene]; }
    if (!id) {
      const opts = this.filter(scene, ids);
      if (opts.length === 1) id = opts[0];
      else {
        let best = -Infinity;
        for (const o of opts) {
          const v = this.value(() => g.chooseAt(byId(o).i));
          if (v > best) { best = v; id = o; }
        }
      }
    }
    if (scene !== 'election_1928.ministries' && !scene.startsWith('shuffle_leadership')) this.tried.add(scene + '>' + id);
    return byId(id);
  }

  // Deck choice - which pile to draw from.
  deck(decks) {
    const Q = this.g.Q, ids = decks.map((d) => d.id);
    if (this.c.mode === 'random') return this.pick(ids);
    if (this.c.passiveFrom !== undefined && monthIdx(Q) >= this.c.passiveFrom && ids.includes('main.party')) return 'main.party';
    if (ids.includes('main.eco') && this.c.plan !== 'none' && monthIdx(Q) >= this.c.planFrom && this.canEnact(Q) && !this.g.hand.some((h) => h.id === 'economic_policy')) return 'main.eco';
    const rest = ids.filter((d) => d !== 'main.eco');
    if (!rest.length) return ids[0];
    if (rest.includes('main.govt') && rest.includes('main.party')) {
      const govCards = this.g.hand.filter((h) => this.g.game.tagLookup.govt_affairs[h.id]).length;
      if (Q.spd_in_government && ((this.c.court && monthIdx(Q) < 11) || (this.c.front2 && monthIdx(Q) < 18))) return govCards < 1 ? 'main.govt' : 'main.party';
      const want = Q.spd_in_government ? (this.c.govCards || (this.c.mode === 'lookahead' ? 3 : 2)) : 1;
      return govCards < want ? 'main.govt' : 'main.party';
    }
    return rest[0];
  }

  // Turn - optional advisor action, otherwise one card from hand.
  turn(state) {
    const g = this.g, Q = g.Q;
    const pins = g.pinned.filter((p) => p.canChoose).map((p) => p.id);
    const hand = g.hand.map((h) => h.id);
    if (this.c.mode === 'random') {
      if (pins.length && state.pins < 2 && this.rand() < 0.5) return { pin: this.pick(pins) };
      return { play: this.pick(hand) };
    }
    // Passive phase for impulse tests: pick a fixed-order card and never use advisors.
    if (this.c.passiveFrom !== undefined && monthIdx(Q) >= this.c.passiveFrom) {
      const order = ['fundraising', 'reichsbanner', 'inter_party_relationships', 'party_organizations', 'campaigning', 'rally', 'media'];
      return { play: order.find((h) => hand.includes(h)) || hand.slice().sort()[0] };
    }
    if (this.c.mode === 'lookahead') {
      if (pins.includes('shuffle_leadership_pinned') && state.pins < 3 && this.needsShuffle(Q)) return { pin: 'shuffle_leadership_pinned' };
      if (pins.includes('economic_policy_pinned') && state.pins < 3 && this.c.plan !== 'none' && monthIdx(Q) >= this.c.planFrom && this.canEnact(Q)) return { pin: 'economic_policy_pinned' };
    }
    this.memo = null;
    const c = this.c, m = monthIdx(Q), look = c.mode === 'lookahead';
    const base = this.evaluate(Q);
    const planner = { moderate: ['aufhauser'], wtb: ['woytinsky', 'leipart', 'baade'], left: ['sender', 'aufhauser', 'rosenfeld'] }[c.plan] || [];
    const hasPlanner = planner.some((p) => pins.includes(p));
    let hold = look && c.holdAdvisor && hasPlanner && !Q.economic_plan && m >= 16 && m < 21;
    if (look && c.holdAdvisor && c.plan === 'wtb' && pins.includes('woytinsky') && !Q.economic_plan && n(Q, 'wtb_points') >= 110) hold = n(Q, 'wtb_points') < 160;
    if (look && c.holdAdvisor && c.plan === 'wtb' && pins.includes('woytinsky') && Q.wtb_adopted && !n(Q, 'wtb_implemented') && m < 40 && Q.spd_in_government) hold = true;
    if (look && c.coalition === 'left' && c.snap && pins.includes('muller') && Q.kpd_leader === 'Conciliators') hold = false;
    if (look && c.coalition === 'left' && pins.includes('breitscheid') && !Q.wittorf_affair_seen && m >= 4 && m < 9 && Q.comintern_seen) hold = true;
    if (c.rush && c.holdAdvisor && pins.includes('woytinsky') && !Q.economic_plan && m >= 21) hold = n(Q, 'wtb_points') >= (c.holdAt || 60) && n(Q, 'wtb_points') < 160;
    if (c.quiet && pins.includes('muller') && c.snap && Q.wittorf_soviet_union && m >= 12 && m < 20 && Q.kpd_leader !== 'Conciliators') hold = true;
    else if (c.front2) hold = pins.includes('breitscheid') && !Q.wittorf_affair_seen && m >= 4 && m < 10 && !!Q.comintern_seen && n(Q, 'kpd_relation') >= 26;
    if (c.useAdvisors && n(Q, 'advisor_action_timer') <= 0 && state.pins < 3 && !hold) {
      let best = base + 0.3, bp = null;
      for (const p of pins) {
        if (!ADV_GROUP[p]) continue;
        let v = this.value(() => g.pin(p), 2);
        if (look) {
          if (c.court && (p === 'braun' || p === 'muller') && m < 11 && n(Q, 'z_relation') < 62) v += 40;
          if (c.rush && (p === 'braun' || p === 'muller') && Math.max(n(Q, 'dvp_coalition_dissent'), n(Q, 'lvp_coalition_dissent'), n(Q, 'z_coalition_dissent')) >= 1 && this.saving(Q)) v += 12;
          if (c.rush && p === 'severing' && n(Q, 'investigate_far_right') < 1 && m < 22) v += 25;
          if (c.rush && p === 'leipart' && m < 21) v += 12;
          if (c.front2 && (p === 'levi' || p === 'rosenfeld') && m < 20) v += 30;
          if (c.front2 && p === 'breitscheid' && m < 20) v -= c.quiet && (!Q.comintern_seen || (Q.wittorf_secret && !Q.wittorf_soviet_union)) ? -40 : 10;
          if (c.coalition === 'left' && (p === 'levi' || p === 'rosenfeld') && m < 20) v += 15;
          if (c.coalition === 'left' && p === 'breitscheid' && (!Q.comintern_seen || (Q.wittorf_secret && !Q.wittorf_soviet_union))) v += 30;
          if (c.coalition === 'left' && c.snap && p === 'muller' && Q.kpd_leader === 'Conciliators' && !Q.in_popular_front && !Q.in_left_front) v += 40;
          if (c.plan === 'left' && p === 'levi' && m < 21) v += 10;
          if (p === 'hilferding' && this.taxChoice(Q)) v += 10;
          if (p === 'wissell' && c.plan === 'wtb' && this.preempt(Q)) v += 10;
          if (p === 'breitscheid' && c.reparations && Q.foreign_minister_party === 'SPD' && n(Q, 'reparations') > -2 && m < 20 && this.foreignPrep(Q).length) v += 6;
          if (Q.black_thursday_seen && !Q.economic_plan && planner.includes(p)) v += 10;
          if (p === 'woytinsky' && Q.wtb_adopted && n(Q, 'wtb_implemented') <= 1 && m >= c.planFrom && this.canEnact(Q) && n(Q, 'economic_policy_timer') > 0) v += 50;
        }
        if (v > best) { best = v; bp = p; this.memo = this.lastMemo; }
      }
      if (bp) return { pin: bp };
    }
    let best = -Infinity, bc = hand[0];
    for (const h of hand) {
      let v = this.value(() => g.play(h), 2);
      if (look) v += this.cardBonus(h, Q, m) - (this.lastNoop ? 2 : 0);
      if (state.played[h]) v -= 5 * state.played[h];
      if (v > best) { best = v; bc = h; this.memo = this.lastMemo; }
    }
    return { play: bc };
  }

  // Card priorities - long-horizon bonuses the one-step evaluation cannot see.
  cardBonus(h, Q, m) {
    const c = this.c, left = c.coalition === 'left', res = n(Q, 'resources') >= 1;
    const court = c.court && m < 11 && n(Q, 'z_relation') < 62;
    if (court && h === 'inter_party_relationships' && res) return 40;
    if (court && !c.front2 && (h === 'enemies' || h.startsWith('prussian_affairs'))) return 25;
    if (c.quiet && m < 20) {
      if (h === 'ideology') return Q.ideology ? -10 : 20;
      if (h === 'inter_party_relationships' && res) return 30;
      if (h === 'international_relations' && res && n(Q, 'kpd_relation') < 48) return 30;
      if (h === 'foreign_policy' && Q.wittorf_secret && !Q.wittorf_soviet_union && m < 17) return 50;
      if (h === 'enemies' || h === 'social_welfare' || h === 'labor_rights' || h === 'fiscal_policy') return -15;
    } else if (c.front2 && m < 20) {
      if (h === 'inter_party_relationships' && res && n(Q, 'kpd_relation') < 50) return 40;
      if (h === 'international_relations' && res) return 40;
      if (h === 'foreign_policy' && Q.wittorf_secret && !Q.wittorf_soviet_union && m < 17) return 50;
      if (h === 'enemies' || h === 'social_welfare' || h === 'labor_rights') return -10;
    }
    if (c.rush && this.saving(Q)) {
      if (h === 'fiscal_policy' && this.taxChoice(Q)) return 30;
      if (h === 'police' && c.police && n(Q, 'investigate_far_right') < 1 && m < 22) return 30;
      if (h === 'economic_democracy' && c.plan === 'wtb' && this.cost(Q) > 3 && m < 22) return 12;
      if (h === 'labor_rights' && c.plan === 'wtb' && this.cost(Q) > 3 && m < 22) return 15;
      if (h === 'labor_rights' && this.preempt(Q)) return 30;
      if (h === 'ideology' && !Q.economic_plan) return 20;
      if (h === 'international_relations' && res && !Q.economic_plan) return 20;
      if (h === 'coalition_affairs' && Math.max(n(Q, 'dvp_coalition_dissent'), n(Q, 'lvp_coalition_dissent'), n(Q, 'z_coalition_dissent')) >= 2) return 20;
    }
    switch (h) {
      case 'economic_policy': return c.plan !== 'none' && m >= c.planFrom && this.canEnact(Q) ? 100 : -20;
      case 'fiscal_policy': return this.taxChoice(Q) ? 15 : 0;
      case 'labor_rights':
        if (this.preempt(Q) && n(Q, 'unemployment_insurance_timer') < 3) return 15;
        if (c.plan !== 'wtb' || !this.saving(Q)) return 0;
        return this.cost(Q) > 3 && m < 16 ? 12 : m >= 16 && m < 26 ? -10 : 0;
      case 'economic_democracy': return c.plan === 'left' ? 10 : 0;
      case 'media': return c.radio && n(Q, 'radio') < 4 && m < 30 ? 8 : 0;
      case 'rally': return c.plan === 'left' && !Q.economic_plan ? 4 : 0;
      case 'enemies': return left ? 6 : 0;
      case 'confronting_nazis': return c.plan !== 'none' && !Q.economic_plan ? 10 : 2;
      case 'coalition_affairs': return c.plan === 'wtb' && this.saving(Q) && res && n(Q, 'resources') >= 2 ? 4 : 0;
      case 'foreign_policy': {
        if (left && m < 8) return -20;
        if (left && Q.wittorf_secret && !Q.wittorf_soviet_union && m < 17) return 30;
        if (!c.reparations) return 0;
        if (this.foreignPrep(Q).length) return 14;
        if (n(Q, 'reparations') > -2) return Q.young_plan_ratified ? 30 : -20;
        if (!Q.reparations_resolved && !Q.lausanne_seen) return Q.france_left_seen ? 30 : m >= 44 ? -20 : 0;
        return 0;
      }
      case 'crisis_program': return c.plan !== 'none' && !Q.economic_plan ? 10 : -5;
      case 'international_relations':
        if (!res) return 0;
        if (left && m < 20 && !Q.comintern_seen) return 20;
        if (c.plan === 'moderate' && !Q.economic_plan && n(Q, 'moderate_plan_support') < 2) return 10;
        if (c.plan === 'wtb' && !Q.economic_plan && m < 30) return 12;
        return 0;
      case 'inter_party_relationships':
        if (!res) return 0;
        if (left) return n(Q, 'kpd_relation') < 55 && (!Q.kpd_rectified_history || Q.kpd_coalition_success) ? 20 : 0;
        return c.joos && m < 11 && n(Q, 'z_relation') < 62 ? 6 : 0;
      case 'ideology':
        if (c.faction === 'balanced') return 0;
        return !Q.ideology ? 12 : !Q.economic_plan && c.plan !== 'none' && m < 30 ? 8 : 0;
      case 'police': return c.police && n(Q, 'investigate_far_right') < 1 && m < 22 ? 14 : c.police && n(Q, 'investigate_far_right') < 3 ? 2 : 0;
      case 'labor_affairs': return !Q.labor_affairs_seen ? (c.plan === 'wtb' ? 12 : 4) : 0;
      case 'shuffle_cabinet': return -10;
      default: return 0;
    }
  }

  // Plan readiness - whether enacting the economic plan now is feasible and safe.
  deficitOk(Q) {
    if (!this.c.deficit || n(Q, 'budget') - this.cost(Q) <= -5) return false;
    const lib = Q.lvp_formed ? 'lvp' : 'dvp', L = lib.toUpperCase();
    const slack = monthIdx(Q) >= 40 ? 1 : 0;
    if (this.c.rush && this.c.boldDeficit) {
      if (Q.in_grand_coalition || (Q.lvp_formed && Q.in_weimar_coalition)) return Q[lib + '_ideology'] === 'Left' && Q.economic_minister_party !== L && Q.finance_minister_party !== L && n(Q, lib + '_coalition_dissent') <= 0;
      return true;
    }
    if (Q.in_grand_coalition || (Q.lvp_formed && Q.in_weimar_coalition)) {
      if (Q[lib + '_ideology'] !== 'Left' || Q.economic_minister_party === L || Q.finance_minister_party === L) return false;
      if (n(Q, lib + '_coalition_dissent') > slack) return false;
    }
    return n(Q, 'z_coalition_dissent') <= slack + (Q.in_grand_coalition ? 0 : 1) || !(Q.in_grand_coalition || Q.in_weimar_coalition);
  }
  canEnact(Q) {
    const u = n(Q, 'unemployed'), b = n(Q, 'budget');
    const cost = this.cost(Q);
    if (Q.lautenbach_adopted) return u >= 10;
    if (Q.wtb_adopted) {
      const k = n(Q, 'wtb_implemented');
      if (!k) {
        if (u <= 8) return false;
        if (b < cost) return this.deficitOk(Q);
        const lib = Q.lvp_formed ? 'lvp' : 'dvp', L = lib.toUpperCase(), ide = Q[lib + '_ideology'];
        if (!(Q.in_grand_coalition || (Q.lvp_formed && Q.in_weimar_coalition))) return true;
        return ide !== 'Right' && (ide === 'Left' || (Q.economic_minister_party !== L && Q.finance_minister_party !== L));
      }
      if (k <= 2) return u >= 6 && n(Q, 'inflation') < 6;
      return u > 8 && n(Q, 'inflation') < 5 && b >= 3;
    }
    if (Q.moderate_plan_adopted) return n(Q, 'inflation') < 5 && u >= 8 && (b >= 2 || (b >= 1 && !n(Q, 'works_program')));
    if (Q.nationalization_adopted) {
      if (n(Q, 'capital_strike_progress') >= 6 || !(u > 9 || !n(Q, 'works_program'))) return false;
      return b >= cost || (b - cost > -5 && (n(Q, 'left_strength') > n(Q, 'reformist_strength') + n(Q, 'center_strength') || !!Q.woytinsky_advisor));
    }
    return false;
  }
}

module.exports = { Bot, DEFAULTS, WEIGHTS, monthIdx, rng };
