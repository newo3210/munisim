// Usage: node sim/check.cjs  -> results/check.txt
const fs = require('fs');
const path = require('path');
const { Session, loadEngine } = require('./engine.cjs');
const { votes, factions, outcome } = require('./metrics.cjs');
const { playGame } = require('./play.cjs');
const { SUITES } = require('./experiments.cjs');

// Check recorder - collects pass/fail lines and observed values.
const lines = [];
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; lines.push(`${ok ? 'OK  ' : 'FAIL'} ${name}${detail !== '' ? ' -> ' + detail : ''}`); };
const r1 = (x) => Math.round(x * 10) / 10;

// Opening helper - advances a fresh session to the first hand.
function open(seed) {
  const g = new Session(seed);
  g.start();
  for (let i = 0; i < 50 && !g.isHand; i++) g.chooseAt(g.choices()[0].i);
  return g;
}

// Initial state - values set by root.1928_mod_mode.
const g = open(1), Q = g.Q;
check('date January 1928', Q.year === 1928 && Q.month === 1);
check('dynamic mode', Q.dynamic_mode === 1 && Q.difficulty === -1);
check('resources 3, dues 3, budget 2', Q.resources === 3 && Q.dues === 3 && Q.budget === 2);
check('hand of 4', g.maxCards === 4, g.sceneId);
check('starting advisors', !!(Q.muller_advisor && Q.hilferding_advisor && Q.wels_advisor));
check('pro_republic 59', Q.pro_republic === 59);
const v = votes(Q);
lines.push('     votes: ' + Object.entries(v).filter(([, x]) => x > 0).map(([k, x]) => `${k} ${r1(x)}`).join(', '));
for (const p of ['spd', 'kpd', 'z', 'nsdap']) check(`vote model matches engine (${p})`, Math.abs(v[p] - Q[p + '_votes']) < 0.15, `${r1(v[p])} vs ${Q[p + '_votes']}`);
for (const c of Q.classes) {
  const raw = (p) => Math.max(0, Q[`${c}_${p}`] || 0);
  const tot = Q.parties.reduce((s, p) => s + raw(p), 0);
  lines.push(`     ${c} (weight ${Q[c]}): ` + Q.parties.filter((p) => (100 * raw(p)) / tot >= 1).map((p) => `${p} ${Math.round((100 * raw(p)) / tot)}`).join(', '));
}
const F = factions(Q);
lines.push('     factions: ' + Object.entries(F.s).map(([k, x]) => `${k} ${r1(x)}/${F.d[k]}`).join(', ') + ` dissent ${r1(F.dissent)}`);
lines.push(`     economy: growth ${Q.economic_growth}, inflation ${Q.inflation}, unemployed ${Q.unemployed}`);

// Known action - Juchacz fundraising adds 2 resources and starts the shared timer.
g.pin('shuffle_leadership_pinned');
for (const id of ['remove_hilferding', 'add_advisors', 'reformist', 'add_juchacz', 'remove_none']) {
  const c = g.choices().find((x) => x.id.endsWith('.' + id));
  if (c) g.chooseAt(c.i);
}
for (let i = 0; i < 10 && !g.isHand; i++) g.chooseAt(g.choices()[g.choices().length - 1].i);
const before = g.Q.resources;
g.pin('juchacz');
g.choose('juchacz.emergency_fundraising');
for (let i = 0; i < 10 && !g.isHand; i++) g.chooseAt(g.choices()[0].i);
check('juchacz fundraising +2 resources', g.Q.resources === before + 2, `${before} -> ${g.Q.resources}`);
check('advisor timer 6', g.Q.advisor_action_timer === 6, g.Q.advisor_action_timer);
check('advisor action keeps the month', g.Q.month === 1);

// Lookahead isolation - a branch must not leak into the real state.
const snap = g.snapshot();
g.branch(snap);
g.Q.resources = 99;
g.restore(snap);
check('branch isolation', g.Q.resources === before + 2);

// Outcome classifier - known terminal states.
check('nazi chancellor is a loss', outcome({ chancellor: 'Hitler', chancellor_party: 'NSDAP' }).kind === 'nazi');
check('normalcy is a strong win', outcome({ return_to_normalcy: 1, nsdap_votes: 10 }).strong === 1);

// Full games - determinism, calendar and the 1928 election.
const strip = (r) => JSON.stringify({ ...r, ms: 0 });
const a = playGame(1001, { mode: 'random' }), b = playGame(1001, { mode: 'random' });
check('same seed repeats the game', strip(a.res) === strip(b.res), `${a.res.kind} m${a.res.m}`);
const best = playGame(1001, SUITES.main.cfgs.best);
const e = best.elections[0] || {};
check('first election May 1928', e.m === 4, `SPD ${e.spd}, NSDAP ${e.nsdap}, Weimar ${e.w}, grand ${e.gc}, ${e.c}/${e.ch}`);
check('best game reaches August 1934', best.res.end === 'over' && best.res.m === 79, `${best.res.kind} m${best.res.m} SPD ${best.res.spd}`);
const prev = path.join(__dirname, '..', 'results', 'main.jsonl');
if (fs.existsSync(prev)) {
  const rec = fs.readFileSync(prev, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).find((r) => r.cfg === 'best' && r.seed === 1001);
  if (rec) check('replay matches stored result', rec.spd === best.res.spd && rec.kind === best.res.kind, `${rec.spd} vs ${best.res.spd}`);
}
lines.push('     engine errors: ' + JSON.stringify(loadEngine().errors));

// Output - console and results file.
const text = lines.join('\n') + '\n';
fs.mkdirSync(path.join(__dirname, '..', 'results'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'results', 'check.txt'), text);
console.log(text);
process.exitCode = failed ? 1 : 0;
