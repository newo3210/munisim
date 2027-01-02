// Quality reader - unset Dendry qualities count as 0.
const n = (Q, k) => { const v = Q[k]; return typeof v === 'number' && v === v ? v : (v ? Number(v) || 0 : 0); };

// Vote model - recomputes party shares from raw class points, as post_event does.
function votes(Q) {
  const out = {};
  let total = 0;
  const parties = Q.parties || [];
  for (const p of parties) out[p] = 0;
  for (const c of Q.classes || []) {
    let sum = 0;
    for (const p of parties) { const v = n(Q, c + '_' + p); if (v > 0) sum += v; }
    const w = Math.max(0, n(Q, c));
    if (sum <= 0) continue;
    total += w;
    for (const p of parties) { const v = n(Q, c + '_' + p); if (v > 0) out[p] += (w * v) / sum; }
  }
  for (const p of parties) out[p] = total ? (100 * out[p]) / total : 0;
  return out;
}

// Faction model - normalized strengths and weighted dissent.
function factions(Q) {
  const names = ['left', 'center', 'labor', 'reformist'];
  if (Q.neorevisionism) names.push('neorevisionist');
  if (Q.social_patriot) names.push('social_patriot');
  let tot = 0;
  for (const f of names) tot += Math.max(0, n(Q, f + '_strength'));
  const s = {}, d = {};
  let dis = 0;
  for (const f of names) {
    s[f] = tot ? (100 * Math.max(0, n(Q, f + '_strength'))) / tot : 0;
    d[f] = Math.min(99, Math.max(0, n(Q, f + '_dissent')));
    dis += (s[f] * d[f]) / 100;
  }
  return { s, d, dissent: dis };
}

// Outcome classifier - mirrors the survival test in game_over and ending_slides.
function outcome(Q) {
  const nazi = Q.chancellor_party === 'NSDAP' || Q.chancellor === 'Hitler' ||
    (Q.nsdap_chancellor && Q.chancellor === Q.nsdap_chancellor) ||
    ['Göring', 'Frick', 'Hitler'].includes(Q.president);
  const dictator = ['Hammerstein', 'Seldte'].includes(Q.president) || !!Q.hammerstein_win ||
    (Q.president === 'Hergt' && Q.chancellor === 'Seldte') || !!Q.papen_win;
  let kind;
  if (Q.republic_victory) kind = 'civil_war_won';
  else if (Q.long_war) kind = 'long_war';
  else if (nazi) kind = 'nazi';
  else if (dictator) kind = 'dictatorship';
  else if (Q.total_defeat) kind = 'defeat';
  else kind = 'survived';
  const survived = kind === 'survived' || kind === 'civil_war_won';
  const spdWin = survived && Q.spd_in_government == 1 && Q.chancellor_party === 'SPD' && !Q.schleicher_spd;
  const strong = kind === 'survived' && !Q.rubicon &&
    (!!Q.return_to_normalcy || n(Q, 'spd_votes') >= 50 || n(Q, 'spd_r') >= 50 || n(Q, 'pro_republic') >= 80 || n(Q, 'nsdap_votes') < 8);
  return { kind, survived: survived ? 1 : 0, spdWin: spdWin ? 1 : 0, strong: strong ? 1 : 0 };
}

module.exports = { n, votes, factions, outcome };
