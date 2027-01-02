const { Session } = require('./engine.cjs');
const { Bot, monthIdx } = require('./bot.cjs');
const { n, votes, factions, outcome } = require('./metrics.cjs');

// Recording helpers - compact monthly sample and coalition label.
const r1 = (x) => Math.round(x * 10) / 10;
function sample(Q) {
  const v = votes(Q), F = factions(Q);
  return {
    m: monthIdx(Q), spd: r1(v.spd || 0), nsdap: r1((v.nsdap || 0) + (v.dnf || 0)), kpd: r1(v.kpd || 0),
    u: r1(n(Q, 'unemployed')), rep: r1(n(Q, 'pro_republic')), dis: r1(F.dissent), gov: Q.spd_in_government ? 1 : 0,
    b: n(Q, 'budget'), res: n(Q, 'resources'), g: r1(n(Q, 'economic_growth')), inf: r1(n(Q, 'inflation')),
    anger: r1(n(Q, 'hindenburg_angry')), wp: n(Q, 'works_program'),
  };
}
function coalition(Q) {
  for (const k of ['spd_majority', 'weimar_coalition', 'grand_coalition', 'left_front', 'popular_front', 'socialist_front', 'social_catholic_coalition', 'social_liberal_coalition', 'unity_government', 'emergency_government', 'minority_government', 'right_coalition', 'center_right_coalition', 'far_right_coalition'])
    if (Q['in_' + k]) return k;
  if (Q.spd_in_government) return 'other_gov';
  return Q.spd_toleration ? 'toleration' : 'out';
}
const FLAGS = ['left_split', 'centrists_resign', 'unions_independent', 'reformists_resign', 'capital_strike_seen', 'return_to_normalcy', 'rubicon', 'civil_war_seen', 'lvp_formed', 'march_on_berlin_seen', 'reparations_resolved', 'schacht_exposed', 'unemployment_insurance_gov_destroyed'];

// Playthrough - drives one seeded game to its end or a safety cap.
function playGame(seed, cfg = {}, opts = {}) {
  const g = new Session(seed);
  g.start();
  const bot = new Bot(g, cfg, seed);
  const series = [], log = [], elections = [], actions = {};
  const t0 = Date.now();
  const cap = opts.maxMs || 90000;
  let st = { pins: 0, played: {} }, lastM = -1, steps = 0, inner = 0, end = 'over';
  let peakN = 0, peakU = 0, govMonths = 0, wpAt = -1, planAt = -1, firstCoal = '', impulseDone = false;
  let pendingElection = null, ownAt = -1, repAt = -1, sackedAt = -1, leftMonths = 0;
  const say = (s) => { if (opts.log) log.push(`${g.Q.year}-${String(g.Q.month).padStart(2, '0')} ${s}`); };

  try {
    while (!g.over) {
      if (++steps > 20000) { end = 'steps'; break; }
      if (Date.now() - t0 > cap) { end = 'timeout'; break; }
      const Q = g.Q;
      if (g.isHand) {
        const m = monthIdx(Q);
        if (m !== lastM) {
          const dm = lastM < 0 ? 0 : m - lastM;
          lastM = m; st = { pins: 0, played: {} }; inner = 0; bot.tried.clear();
          if (cfg.impulse && !impulseDone && m >= cfg.impulse.at) { cfg.impulse.apply(Q); impulseDone = true; }
          if (pendingElection) {
            pendingElection.c = coalition(Q); pendingElection.ch = Q.chancellor;
            elections.push(pendingElection); if (!firstCoal) firstCoal = pendingElection.c;
            say(`  => ${pendingElection.c} / ${Q.chancellor}`);
            pendingElection = null;
          }
          const s = sample(Q);
          series.push(s);
          peakN = Math.max(peakN, s.nsdap); peakU = Math.max(peakU, s.u);
          if (s.gov) govMonths += dm;
          if (wpAt < 0 && s.wp > 0) wpAt = m;
          if (ownAt < 0 && s.wp > 0 && (Q.wtb_implemented || Q.moderate_plan_progress || (Q.nationalization_adopted && !Q.lautenbach_adopted))) ownAt = m;
          if (s.gov && (Q.in_left_front || Q.in_popular_front)) leftMonths += dm;
          if (repAt < 0 && n(Q, 'reparations') <= -2) repAt = m;
          if (sackedAt < 0 && Q.hindenburg_sacked) sackedAt = m;
          if (planAt < 0 && Q.economic_plan) planAt = m;
          if (opts.log) {
            const F = factions(Q);
            say(`SPD ${s.spd} NSDAP ${s.nsdap} u ${s.u} g ${s.g} inf ${s.inf} rep ${s.rep} dis ${s.dis} b ${s.b} r ${s.res} ang ${s.anger} wp ${s.wp} wtb ${Math.round(n(Q, 'wtb_points'))}/${n(Q, 'wtb_support')} mp ${n(Q, 'moderate_plan_support')} west ${n(Q, 'west_relation')}/${n(Q, 'reparations_negotiation')} goals ${n(Q, 'goal_spd_total')} fail ${n(Q, 'gov_burden_fail')} z ${Math.round(n(Q, 'z_relation'))} dvp ${Math.round(n(Q, 'dvp_relation'))}(${Q.dvp_ideology}) kpd ${Math.round(n(Q, 'kpd_relation'))} cd ${['z', 'ddp', 'dvp', 'kpd'].map((p) => n(Q, p + '_coalition_dissent')).join('/')} F ${Object.keys(F.s).map((f) => Math.round(F.s[f]) + ':' + Math.round(F.d[f])).join(' ')} cs ${n(Q, 'capital_strike_progress')} coup ${n(Q, 'coup_progress')} ${Q.chancellor}`);
          }
          if (opts.stopAt && m >= opts.stopAt) { end = 'stop'; break; }
        }
        let guard = 0, decks = g.decks.slice();
        while (g.hand.length < g.maxCards && decks.length && guard++ < 10) {
          const id = bot.deck(decks), d = g.draw(id);
          if (!d || !d.id) decks = decks.filter((x) => x.id !== id);
        }
        if (!g.hand.length) { end = 'nohand'; break; }
        const a = bot.turn(st);
        bot.tried.clear();
        if (a.pin) { st.pins++; say(`  * ${a.pin}`); g.pin(a.pin); }
        else { st.played[a.play] = (st.played[a.play] || 0) + 1; actions[a.play] = (actions[a.play] || 0) + 1; say(`  > ${a.play}`); g.play(a.play); }
        continue;
      }
      const ch = g.choices();
      if (!ch.length) { end = 'deadend:' + g.sceneId; break; }
      if (g.sceneId === 'election_1928.coalition_menu' && !pendingElection) {
        pendingElection = { m: monthIdx(Q), spd: r1(n(Q, 'spd_r')), nsdap: r1(n(Q, 'nsdap_r')), w: r1(n(Q, 'weimar_coalition')), gc: r1(n(Q, 'grand_coalition')) };
        say(`  ELECTION ${JSON.stringify(pendingElection)} [${ch.map((c) => c.id.split('.')[1]).join(',')}]`);
      }
      if (++inner > 400) { end = 'loop:' + g.sceneId; break; }
      const c = inner > 150 ? ch[ch.length - 1 - (inner % ch.length)] : bot.decide(ch);
      if (ch.length > 1) {
        say(`    ${c.id}`);
        if (c.id.includes('.')) actions[c.id] = (actions[c.id] || 0) + 1;
      } else if (opts.log && !ch[0].id.includes('.') && ch[0].id !== 'root') say(`  ! ${ch[0].id}`);
      g.chooseAt(c.i);
    }
  } catch (e) { end = 'error:' + g.sceneId + ':' + String(e.message).slice(0, 80); }

  // Final record - outcome, checkpoints and flags.
  const Q = g.Q, s = sample(Q), o = outcome(Q), F = factions(Q);
  if (end !== 'over' && end !== 'stop') { o.kind = 'aborted'; o.survived = o.spdWin = o.strong = 0; }
  const at = (m) => { let r = series[0] || s; for (const x of series) { if (x.m <= m) r = x; else break; } return m > s.m ? s : r; };
  const c32 = at(54), c31 = at(36);
  const res = {
    seed, end, ...o, m: s.m, spd: s.spd, nsdap: s.nsdap, kpd: s.kpd, peakN: Math.max(peakN, s.nsdap), peakU: Math.max(peakU, s.u),
    u: s.u, rep: s.rep, dis: s.dis, spd31: c31.spd, nsdap31: c31.nsdap, spd32: c32.spd, nsdap32: c32.nsdap, u32: c32.u,
    govMonths, leftMonths, wpAt, ownAt, repAt, sackedAt, planAt, plan: n(Q, 'economic_plan'), wp: s.wp, firstCoal, elections: elections.length,
    ch: String(Q.chancellor), pres: String(Q.president), z: String(Q.z_leader), dvp: String(Q.dvp_ideology), kpdL: String(Q.kpd_leader),
    flags: FLAGS.filter((f) => Q[f]).join('|'),
    fac: ['left', 'center', 'labor', 'reformist'].map((f) => Math.round(F.s[f])).join('/'),
    ms: Date.now() - t0,
  };
  return { res, series, log, elections, actions, Q };
}

module.exports = { playGame, sample };
