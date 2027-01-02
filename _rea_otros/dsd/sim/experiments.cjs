// Strategy presets - coherent bundles of plan, faction and advisors.
const WTB = { plan: 'wtb', faction: 'labor', advisors: ['breitscheid', 'woytinsky', 'leipart'], taxCap: 3 };
const LEFT = { plan: 'left', faction: 'left', advisors: ['levi', 'sender', 'rosenfeld'], taxCap: 3 };
const FRONT = { coalition: 'left', faction: 'left', dvpPrussia: false, advisors: ['levi', 'breitscheid', 'rosenfeld'], lateAdvisors: ['rosenfeld', 'breitscheid', 'sender'] };

// Search phase - candidate strategies compared on training seeds.
const search = {
  mod_base: {},
  mod_wels: { advisors: ['braun', 'wels', 'aufhauser'] },
  mod_sender: { advisors: ['braun', 'sender', 'aufhauser'] },
  mod_radio: { radio: true },
  mod_reserve: { extraReserve: 2 },
  mod_spend: { save: false },
  mod_joos: { joos: true },
  mod_keepleft: { keepLeft: true },
  mod_gov2: { govCards: 2 },
  mod_nopoor: { poorTax: 0 },
  wtb_a: WTB,
  wtb_b: { ...WTB, advisors: ['wels', 'woytinsky', 'leipart'] },
  wtb_c: { ...WTB, advisors: ['hilferding', 'breitscheid', 'woytinsky'], midAdvisors: ['breitscheid', 'woytinsky', 'leipart'] },
  wtb_d: { ...WTB, advisors: ['breitscheid', 'woytinsky', 'wissell'] },
  wtb_e: { ...WTB, advisors: ['muller', 'woytinsky', 'leipart'], ministries: ['labor', 'finance', 'economic', 'interior', 'foreign'], poorTax: 2 },
  wtb_f: { ...WTB, advisors: ['braun', 'breitscheid', 'woytinsky'], midAdvisors: ['breitscheid', 'woytinsky', 'baade'], poorTax: 2 },
  wtb_g: { ...WTB, advisors: ['breitscheid', 'woytinsky', 'leipart'], lateAdvisors: ['breitscheid', 'woytinsky', 'wissell'], poorTax: 2 },
  left_a: LEFT,
  front_a: { ...FRONT, plan: 'wtb', lateAdvisors: ['woytinsky', 'breitscheid', 'rosenfeld'] },
};

// Second search round - combinations of round-one winners and scripted openings.
const WELS = ['braun', 'wels', 'aufhauser'];
const RUSH = { ...WTB, rush: true, poorTax: 2, advisors: ['hilferding', 'breitscheid', 'woytinsky'], midAdvisors: ['breitscheid', 'woytinsky', 'leipart'], lateAdvisors: ['breitscheid', 'woytinsky', 'wissell'] };
const FRONT2 = { coalition: 'left', front2: true, faction: 'reformist', dvpPrussia: false, snap: true, advisors: ['levi', 'breitscheid', 'muller'], lateAdvisors: ['rosenfeld', 'breitscheid', 'aufhauser'] };
const search2 = {
  mod_base: {},
  mod_wels_spend: { advisors: WELS, save: false },
  mod_wels_reserve: { advisors: WELS, extraReserve: 2 },
  mod_wels_juchacz: { advisors: ['juchacz', 'wels', 'aufhauser'], save: false },
  mod_wels_leipart: { advisors: ['leipart', 'wels', 'aufhauser'], save: false },
  mod_juchacz: { advisors: ['braun', 'juchacz', 'aufhauser'], save: false },
  mod_wels_radio: { advisors: WELS, save: false, radio: true },
  mod_court: { advisors: WELS, save: false, court: true },
  mod_court_noprussia: { advisors: WELS, save: false, court: true, dvpPrussia: false },
  wtb_r1: RUSH,
  wtb_r2: { ...RUSH, advisors: ['braun', 'breitscheid', 'woytinsky'], midAdvisors: ['braun', 'woytinsky', 'leipart'] },
  wtb_r3: { ...RUSH, advisors: ['hilferding', 'woytinsky', 'leipart'], midAdvisors: ['braun', 'woytinsky', 'leipart'], ministries: ['labor', 'finance', 'economic', 'interior', 'foreign'] },
  wtb_r4: { ...RUSH, advisors: ['severing', 'hilferding', 'woytinsky'], midAdvisors: ['muller', 'woytinsky', 'leipart'], midAt: 20, ministries: ['labor', 'finance', 'economic', 'interior'] },
  wtb_r5: { ...RUSH, advisors: ['braun', 'woytinsky', 'leipart'], midAdvisors: ['braun', 'woytinsky', 'baade'], ministries: ['labor', 'finance', 'economic', 'interior', 'foreign'], boldDeficit: true },
  wtb_r6: { ...RUSH, advisors: ['hilferding', 'breitscheid', 'woytinsky'], midAdvisors: ['breitscheid', 'woytinsky', 'leipart'], midAt: 20, holdAt: 100, boldDeficit: true },
  wtb_r7: { ...RUSH, advisors: ['muller', 'woytinsky', 'leipart'], midAdvisors: null, ministries: ['labor', 'finance', 'economic', 'interior', 'foreign'], extraReserve: -2, boldDeficit: true },
  left_b: { ...LEFT, rush: true, poorTax: 2, ministries: ['labor', 'finance', 'economic', 'interior', 'foreign'] },
  left_c: { ...LEFT, rush: true, poorTax: 2, advisors: ['levi', 'sender', 'hilferding'], midAdvisors: ['levi', 'sender', 'aufhauser'], midAt: 20 },
  front_b: FRONT2,
  front_c: { ...FRONT2, court: true, advisors: ['levi', 'braun', 'breitscheid'], midAdvisors: ['levi', 'breitscheid', 'muller'] },
  front_d: { ...FRONT2, plan: 'left', faction: 'left', lateAdvisors: ['rosenfeld', 'breitscheid', 'sender'] },
  front_e: { ...FRONT2, advisors: ['levi', 'breitscheid', 'aufhauser'], snap: false },
};

// Third search round - quieter left-front opening and calmer WTB funding.
const QUIET = { ...FRONT2, quiet: true, faction: 'center', ministries: ['foreign', 'economic', 'labor', 'interior'] };
const CALM = { ...search.wtb_f, noCuts: true, taxCap: 1, poorTax: 2, w: { anger: 0.4 } };
const search3 = {
  mod_base: {},
  mod_juchacz_save: { advisors: ['juchacz', 'wels', 'aufhauser'] },
  mod_breit_juchacz: { advisors: ['juchacz', 'breitscheid', 'aufhauser'] },
  wtb_s1: CALM,
  wtb_s2: { ...CALM, advisors: ['breitscheid', 'woytinsky', 'leipart'], midAdvisors: null, lateAdvisors: ['breitscheid', 'woytinsky', 'wissell'] },
  wtb_s3: { ...CALM, advisors: ['muller', 'breitscheid', 'woytinsky'], midAdvisors: ['breitscheid', 'woytinsky', 'leipart'], midAt: 20, chancellor: 'z' },
  wtb_s4: { ...CALM, rush: true, taxCap: 1, poorTax: 2, extraReserve: -3, boldDeficit: true, advisors: ['braun', 'breitscheid', 'woytinsky'], midAdvisors: ['breitscheid', 'woytinsky', 'leipart'], midAt: 20 },
  front_f: QUIET,
  front_g: { ...QUIET, snap: false, advisors: ['levi', 'breitscheid', 'aufhauser'] },
  front_h: { ...QUIET, plan: 'left', advisors: ['levi', 'breitscheid', 'muller'], lateAdvisors: ['rosenfeld', 'breitscheid', 'sender'] },
  front_i: { ...QUIET, dvpPrussia: true, court: true, advisors: ['levi', 'braun', 'breitscheid'], midAdvisors: ['levi', 'breitscheid', 'muller'] },
};

// Tiebreak - the two near-tied finalists and the base bot on separate seeds.
const tiebreak = { mod_base: {}, mod_wels_juchacz: search2.mod_wels_juchacz, mod_breit_juchacz: search3.mod_breit_juchacz };

// Chosen strategy - winner of the search phase, used as the reference for ablations.
const BEST = search3.mod_breit_juchacz;
const NOPLAN = { ...BEST, plan: 'none', tolRule: true };
const WTB_BEST = search3.wtb_s3;

// Main phase - baselines, alternative routes and one-knob ablations on fresh seeds.
const main = {
  random: { mode: 'random' },
  greedy: { mode: 'greedy' },
  best: BEST,
  alt_base: {},
  alt_wels: search2.mod_wels_juchacz,
  coal_grand: { ...BEST, coalition: 'grand' },
  coal_opposition: { ...BEST, coalition: 'opposition' },
  coal_z_chancellor: { ...BEST, chancellor: 'z' },
  coal_no_dvp_prussia: { ...BEST, dvpPrussia: false },
  coal_joos: { ...BEST, court: true },
  eco_none: NOPLAN,
  none_break_1930: { ...NOPLAN, breakGov: true },
  none_break_notol: { ...NOPLAN, breakGov: true, tolerate: false },
  eco_no_tax: { ...BEST, tax: false },
  eco_no_reparations: { ...BEST, reparations: false },
  eco_no_saving: { ...BEST, save: false, w: { budget: 0.1 } },
  min_no_foreign: { ...BEST, ministries: ['labor', 'finance', 'interior', 'economic', 'justice'] },
  min_no_interior: { ...BEST, ministries: ['labor', 'finance', 'foreign', 'economic', 'justice'] },
  fac_labor: { ...BEST, faction: 'labor' },
  fac_left: { ...BEST, faction: 'left' },
  fac_center: { ...BEST, faction: 'center' },
  fac_balanced: { ...BEST, faction: 'balanced' },
  fac_ignore_dissent: { ...BEST, w: { dissent: 0 } },
  fac_keep_left: { ...BEST, keepLeft: true },
  adv_off: { ...BEST, useAdvisors: false },
  adv_no_hold: { ...BEST, holdAdvisor: false },
  time_1930_07: { ...BEST, planFrom: 30 },
  time_1931_01: { ...BEST, planFrom: 36 },
  time_1931_07: { ...BEST, planFrom: 42 },
  time_1932_01: { ...BEST, planFrom: 48 },
  pres_braun: { ...BEST, president: 'braun' },
  pres_hindenburg: { ...BEST, president: 'hindenburg' },
  route_wtb: WTB_BEST,
  route_wtb_spd: { ...WTB_BEST, chancellor: 'spd' },
  route_wtb_nodeficit: { ...WTB_BEST, deficit: false },
  route_left: LEFT,
  route_front: QUIET,
};

// Confirmation phase - retests promising ablations and combinations on fresh seeds.
const BRAUN = { ...BEST, president: 'braun' };
const SPEND = { save: false, w: { budget: 0.1 } };
const confirm = {
  best: BEST,
  c_braun: BRAUN,
  c_center: main.fac_center,
  c_labor: main.fac_labor,
  c_spend: main.eco_no_saving,
  c_braun_center: { ...BRAUN, faction: 'center' },
  c_braun_labor: { ...BRAUN, faction: 'labor' },
  c_braun_spend: { ...BRAUN, ...SPEND },
  c_braun_center_spend: { ...BRAUN, faction: 'center', ...SPEND },
  c_stay_out: { ...BEST, coalition: 'opposition', stayOut: true },
  c_none: NOPLAN,
  c_none_braun: { ...NOPLAN, president: 'braun' },
};

// Paired references - ablations compared against a context other than BEST.
const REFS = { c_none_braun: 'c_none', none_break_1930: 'eco_none', none_break_notol: 'none_break_1930', route_wtb_spd: 'route_wtb', route_wtb_nodeficit: 'route_wtb' };

// Impulse phase - one injected shock at month 24, then a passive player.
const FAC = ['left', 'center', 'labor', 'reformist'];
const imp = (apply) => ({ ...BEST, passiveFrom: 24, impulse: { at: 24, apply } });
const impulse = {
  imp_control: imp(() => {}),
  imp_votes: imp((Q) => { Q.workers_spd += 10; }),
  imp_unemp: imp((Q) => { Q.unemployed += 5; }),
  imp_dissent: imp((Q) => { for (const f of FAC) Q[f + '_dissent'] = (Q[f + '_dissent'] || 0) + 20; }),
  imp_anger: imp((Q) => { Q.hindenburg_angry += 40; }),
  imp_budget: imp((Q) => { Q.budget += 3; }),
  imp_nsdap: imp((Q) => { for (const c of Q.classes) Q[c + '_nsdap'] = (Q[c + '_nsdap'] || 0) + 10; }),
  imp_rep: imp((Q) => { Q.pro_republic -= 15; }),
};

// Suite table - default sample size, first seed and whether to keep monthly series.
const SUITES = {
  search: { cfgs: search, n: 6, seed0: 101 },
  search2: { cfgs: search2, n: 12, seed0: 201 },
  search3: { cfgs: search3, n: 12, seed0: 201 },
  tiebreak: { cfgs: tiebreak, n: 20, seed0: 301 },
  main: { cfgs: main, n: 24, seed0: 1001, series: ['random', 'greedy', 'best', 'eco_none', 'none_break_1930', 'time_1931_07', 'route_wtb', 'route_left', 'route_front', 'coal_opposition'] },
  confirm: { cfgs: confirm, n: 24, seed0: 3001 },
  impulse: { cfgs: impulse, n: 20, seed0: 2001, series: true, stopAt: 60 },
};

module.exports = { SUITES, REFS };
