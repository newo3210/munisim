// Experiments - runs the full En-ROADS battery and writes compact results plus a text summary.
import { config, spec, run, runAll, close, runCount, at, firstYear, peak, r3, save, csv, toUrl, socialCost, refData, OUT, outputIds } from './harness.mjs';
import { LEVERS, L, POLICY, ALL, TIMED, ADVANCED, STOPPABLE, rangeLabel, valueAt, scen, delayed, temporary, mix, isApprox } from './levers.mjs';
import { greedy, beam, exhaustive, prune, minStrength } from './search.mjs';

// Bookkeeping - run counts per experiment and the text summary buffer.
const t0 = Date.now();
const counts = {};
const lines = [];
const log = (...a) => { const s = a.join(' '); lines.push(s); console.log(s); };
async function stage(name, fn) {
  const before = runCount();
  log(`\n== ${name} ==`);
  await fn();
  counts[name] = runCount() - before;
  log(`(${counts[name]} runs)`);
}
const table = (rows, cols) => rows.forEach((r) => log(cols.map((c) => `${c}=${r[c]}`).join('  ')));

// Shared metrics - baseline run and helpers for cooling and percentage change.
const base = await run({});
const T0 = at(base, 'temp');
const cool = (r, ref = base, y = 2100) => at(ref, 'temp', y) - at(r, 'temp', y);
const pct = (r, k, y) => r3((100 * (at(r, k, y) - at(base, k, y))) / at(base, k, y), 1);
const avoided = (r, ref = base) => at(ref, 'cumco2') - at(r, 'cumco2');
const summary = (r) => {
  const p = peak(r, 'temp', 2025);
  return {
    temp2100: r3(at(r, 'temp')), temp2050: r3(at(r, 'temp', 2050)), peakTemp: r3(p.value), peakYear: p.year,
    ghg2030: r3(at(r, 'ghg', 2030), 1), ghg2050: r3(at(r, 'ghg', 2050), 1), ghg2100: r3(at(r, 'ghg'), 1),
    netZeroCO2: firstYear((y) => at(r, 'co2', y) <= 0, 2027), ppm2100: r3(at(r, 'ppm'), 0), avoidedCO2: r3(avoided(r), 0),
    slr2100: r3(at(r, 'slr'), 2), price2040: r3(at(r, 'price', 2040), 1), price2100: r3(at(r, 'price'), 1),
    spend2040: r3(at(r, 'spend', 2040), 1), gdp2100: r3(at(r, 'gdp'), 0), damage2100: r3(at(r, 'damage'), 1),
    pvloss: r3(at(r, 'pvloss'), 0), heatdeaths2100: r3(at(r, 'heatdeaths'), 1), pm25_2050: r3(at(r, 'pm25', 2050), 1),
    cdr2100: r3(at(r, 'cdr'), 1), backBelow15: firstYear((y) => y > p.year && at(r, 'temp', y) < 1.5, 2027),
  };
};

// 1. Sanity checks and baseline.
await stage('sanity and baseline', async () => {
  const ref = (id, y) => refData.ComparisonData[id].find((p) => p.x === y)?.y;
  const again = await run({}, { noCache: true });
  const b = await run({}, { extra: ['_co2_equivalent_net_emissions_excluding_bioenergy', '_cumulative_co2_from_1850_for_66_pct_chance_below_2_deg', '__cumulative_co2_from_1850_for_66_pct_chance_below_1_5_deg_', '_co2_ff_and_industry_emissions', '_lulucf_net_emissions', '_co2eq_emissions_from_total_ch4', '_co2eq_emissions_from_n2o', '_co2eq_emissions_from_f_gases', '_percent_share_of_transport_new_capital_that_uses_electric', '_adjusted_source_cost_kwh[_solar]', '_adjusted_source_cost_kwh[_ecoal]', '_adjusted_source_cost_kwh[_nuclear]', '_adjusted_source_cost_kwh[_egas]', '_gdp_if_no_climate_damage', '_global_gdp_loss', '_dac_cost_display', '_fossil_ccs_average_cost_per_tonco2', '_global_deforestation_mha', '_final_consumption_of_electricity_for_data_centers_in_twh', '_co2_emissions_from_energy_for_data_centers', '_natural_ch4_emissions', '_net_uptake_and_net_sequestration', '_co2_gross_emissions', '_government_cost_for_subsidies', '_government_revenue_from_taxes', '_adjusted_other_forcings', '_global_gdp_per_capita', '_average_total_final_consumption_intensity_of_gdp', '_carbon_intensity_of_final_energy', '_co2_energy_and_industry_emissions', '_total_nonco2_ghg_emissions', '_percent_share_of_transport_capital_that_uses_electric', '_gdp_per_capita_rate_of_change', '_lulucf_gross_co2_emissions_from_deforestation'] });
  const b15 = at(b, '__cumulative_co2_from_1850_for_66_pct_chance_below_1_5_deg_');
  const b20 = at(b, '_cumulative_co2_from_1850_for_66_pct_chance_below_2_deg');
  const checks = {
    version: config.version, inputs: config.inputs.length, outputs: outputIds.length, graphs: config.graphs.length,
    assumptionInputs: config.assumptionGroups.reduce((n, g) => n + g.inputIds.length, 0),
    deterministic: base.temp.every((v, i) => v === again.temp[i]),
    coal1990: [r3(at(base, 'coal', 1990), 1), ref('_iea_primary_energy_history[_primary_coal]', 1990)],
    oil1990: [r3(at(base, 'oil', 1990), 1), ref('_iea_primary_energy_history[_primary_oil]', 1990)],
    gas1990: [r3(at(base, 'gas', 1990), 1), ref('_iea_primary_energy_history[_primary_gas]', 1990)],
    coal2024: [r3(at(base, 'coal', 2024), 1), r3(ref('_iea_primary_energy_history[_primary_coal]', 2024), 1)],
    temp2025: [r3(at(base, 'temp', 2025)), r3(ref('_gistemp_anomaly_v1850', 2025)), r3(ref('_hadcrut5_anomaly_v1850', 2025))],
    ghgExclBio2024: [r3(at(b, '_co2_equivalent_net_emissions_excluding_bioenergy', 2024), 2), r3(ref('_historical_global_co2eq_emissions', 2024), 2)],
    ghg2024: r3(at(base, 'ghg', 2024), 2),
    budget15: b15, budget20: b20, cumco2_2025: r3(at(base, 'cumco2', 2025), 0),
    cross15: firstYear((y) => at(base, 'temp', y) >= 1.5), cross20: firstYear((y) => at(base, 'temp', y) >= 2), cross30: firstYear((y) => at(base, 'temp', y) >= 3),
    budget15Year: firstYear((y) => at(base, 'cumco2', y) >= b15), budget20Year: firstYear((y) => at(base, 'cumco2', y) >= b20),
    popPeak: { year: peak(base, 'pop').year, value: r3(peak(base, 'pop').value, 2) },
    ndc2030: refData.Constants._all_countries_follow_ndcs[0].y,
  };
  let lo = 2025;
  for (let y = 2025; y <= 2100; y++) if (at(base, 'coal', y) < at(base, 'coal', lo)) lo = y;
  checks.coalTrough = { year: lo, value: r3(at(base, 'coal', lo), 1) };
  checks.graphKinds = config.graphs.reduce((m, g) => ({ ...m, [g.kind]: (m[g.kind] || 0) + 1 }), {});
  checks.graphsWithBaseline = config.graphs.filter((g) => g.datasets.some((d) => d.source === 'Ref')).length;
  if (!checks.deterministic || Math.abs(checks.coal1990[0] - checks.coal1990[1]) > 0.5) throw new Error('Sanity check failed');
  const years = [1990, 2000, 2025, 2030, 2050, 2075, 2100];
  const rows = Object.keys(b).map((k) => ({ series: k, varId: OUT[k] || k, ...Object.fromEntries(years.map((y) => [`y${y}`, r3(at(b, k, y), 3)])) }));
  save('sanity.json', checks);
  save('baseline.csv', csv(rows));
  log(JSON.stringify(checks));
});

// 2. Lever map and one-at-a-time effects.
const solo = {};
await stage('single levers', async () => {
  save('levers.csv', csv(LEVERS.map((l) => ({
    key: l.key, section: l.section, group: l.title, short: l.short, inputId: l.id, varId: l.varId, label: l.spec.label, units: l.spec.units,
    min: l.spec.minValue, default: l.def, max: l.spec.maxValue, step: l.spec.step, reversed: !!l.spec.reversed, full: l.full,
    defaultLabel: rangeLabel(l.spec, l.def), fullLabel: rangeLabel(l.spec, l.full),
    bands: l.spec.rangeLabels.map((t, i) => (i ? `${l.spec.rangeDividers[i - 1]}:${t}` : t)).join(' | '),
    startVar: l.startVar || '', stopVar: l.stopVar || '',
  }))));
  const rs = await runAll(ALL.map((k) => scen([k])));
  const os = await runAll(ALL.map((k) => (L[k].opp == null ? {} : { [L[k].varId]: L[k].opp })));
  const rows = ALL.map((k, i) => {
    const r = (solo[k] = rs[i]);
    const row = {
      key: k, value: L[k].full, temp2100: r3(at(r, 'temp')), cool: r3(cool(r)), cool2050: r3(cool(r, base, 2050)),
      warmOpp: L[k].opp == null ? null : r3(-cool(os[i])),
      ghg2035: r3(at(r, 'ghg', 2035) - at(base, 'ghg', 2035), 2), ghg2050: r3(at(r, 'ghg', 2050) - at(base, 'ghg', 2050), 2), ghg2100: r3(at(r, 'ghg') - at(base, 'ghg'), 2),
      avoidedCO2: r3(avoided(r), 0), price2040pct: pct(r, 'price', 2040), price2100pct: pct(r, 'price', 2100), elec2040pct: pct(r, 'elec', 2040),
      spend2040pct: pct(r, 'spend', 2040), spend2100pct: pct(r, 'spend', 2100), netrev2040: r3(at(r, 'netrev', 2040) - at(base, 'netrev', 2040), 2),
      gdp2100pct: pct(r, 'gdp', 2100), pvlossSaved: r3(at(base, 'pvloss') - at(r, 'pvloss'), 0), pm25_2050pct: pct(r, 'pm25', 2050),
    };
    for (const s of ['primary', 'final', 'coal', 'oil', 'gas', 'renew', 'bio', 'nuclear', 'newtech']) row[`d_${s}2060`] = r3(at(r, s, 2060) - at(base, s, 2060), 1);
    return row;
  }).sort((a, b) => b.cool - a.cool);
  save('single_levers.csv', csv(rows));
  table(rows, ['key', 'temp2100', 'cool', 'cool2050', 'warmOpp', 'ghg2050', 'ghg2100', 'avoidedCO2', 'price2040pct', 'price2100pct', 'elec2040pct', 'spend2040pct', 'netrev2040', 'gdp2100pct', 'pvlossSaved', 'pm25_2050pct']);
  log('-- energy shift in 2060 (EJ/yr)');
  table(rows, ['key', 'd_primary2060', 'd_final2060', 'd_coal2060', 'd_oil2060', 'd_gas2060', 'd_renew2060', 'd_bio2060', 'd_nuclear2060', 'd_newtech2060']);
});

// 3. Response curves.
await stage('response curves', async () => {
  const fr = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
  const rows = [], shape = [];
  for (const k of ALL) {
    const vals = [...new Set(fr.map((f) => valueAt(k, f)))].filter((v) => v !== L[k].def);
    const rs = await runAll(vals.map((v) => ({ [L[k].varId]: v })));
    const pts = vals.map((v, i) => ({ f: (v - L[k].def) / (L[k].full - L[k].def), v, c: cool(rs[i]), p: pct(rs[i], 'price', 2040) }));
    pts.forEach((p) => rows.push({ key: k, strength: r3(p.f, 2), value: p.v, label: rangeLabel(L[k].spec, p.v), cool: r3(p.c, 4), price2040pct: p.p }));
    const full = pts.at(-1).c;
    const near = (f) => pts.reduce((a, b) => (Math.abs(b.f - f) < Math.abs(a.f - f) ? b : a));
    const half = near(0.5), q = near(0.2);
    const best = pts.reduce((a, b) => (b.c > a.c ? b : a));
    shape.push({ key: k, full: r3(full), shareAt20: r3(q.c / full, 2), f20: r3(q.f, 2), shareAt50: r3(half.c / full, 2), f50: r3(half.f, 2), bestValue: best.v, bestCool: r3(best.c) });
  }
  save('response_curves.csv', csv(rows));
  save('response_shape.csv', csv(shape));
  table(shape, Object.keys(shape[0]));

  // Extended carbon price curve - up to $250 on the main slider, beyond that via the final-price input.
  const prices = [0, 10, 20, 40, 60, 80, 100, 150, 200, 250, 300, 400, 600, 800, 1000, 1200];
  const mk = (p) => (p <= 250 ? { 39: p } : { 39: 250, 42: p, 43: 2037 });
  const cp = (await runAll(prices.map(mk))).map((r, i) => ({ price: prices[i], temp2100: r3(at(r, 'temp')), cool: r3(cool(r)), coolPer100: prices[i] > 5 ? r3((100 * cool(r)) / (prices[i] - 5)) : null, price2040pct: pct(r, 'price', 2040), price2050pct: pct(r, 'price', 2050), netrev2050: r3(at(r, 'netrev', 2050), 2), coal2060: r3(at(r, 'coal', 2060), 0), oil2060: r3(at(r, 'oil', 2060), 0), gas2060: r3(at(r, 'gas', 2060), 0), ghg2100: r3(at(r, 'ghg'), 1) }));
  save('carbon_price_curve.csv', csv(cp));
  table(cp, Object.keys(cp[0]));

  // Uniform effort across all 17 policy levers.
  const uni = (await runAll(fr.map((f) => scen(POLICY, f)))).map((r, i) => ({ strength: fr[i], temp2100: r3(at(r, 'temp')), peakTemp: r3(peak(r, 'temp', 2025).value), ghg2050: r3(at(r, 'ghg', 2050), 1), price2040pct: pct(r, 'price', 2040) }));
  save('uniform_effort.csv', csv(uni));
  table(uni, Object.keys(uni[0]));
});

// 4. Timing of the same policy.
await stage('timing', async () => {
  const years = [2027, 2030, 2035, 2040, 2045, 2050, 2060, 2070, 2080];
  const rows = [], kept = [];
  const sets = [...TIMED.map((k) => [k, [k]]), ['ALL17', TIMED], ['cprice+waste+eff_b', ['cprice', 'waste', 'eff_b']]];
  for (const [name, keys] of sets) {
    const rs = await runAll(years.map((y) => delayed(keys, y)));
    const c0 = cool(rs[0]);
    rs.forEach((r, i) => rows.push({ set: name, start: years[i], temp2100: r3(at(r, 'temp')), cool: r3(cool(r), 4), kept: r3(cool(r) / c0, 3), peakTemp: r3(peak(r, 'temp', 2025).value) }));
    const k = (y) => r3(cool(rs[years.indexOf(y)]) / c0, 2);
    kept.push({ set: name, approx: keys.some(isApprox) ? 1 : 0, cool2027: r3(c0), coolMain: r3(keys.length === 1 ? cool(solo[name]) : cool(await run(scen(keys)))), kept2035: k(2035), kept2040: k(2040), kept2050: k(2050), kept2060: k(2060), kept2080: k(2080) });
  }
  save('timing.csv', csv(rows));
  save('timing_summary.csv', csv(kept));
  table(kept, Object.keys(kept[0]));
  table(rows.filter((r) => r.set === 'ALL17'), ['start', 'temp2100', 'peakTemp']);
  // Latest start year that still ends below 2 C with all 17 levers.
  const ys = Array.from({ length: 30 }, (_, i) => 2027 + i);
  const ts = (await runAll(ys.map((y) => delayed(TIMED, y)))).map((r) => at(r, 'temp'));
  const last = ys.filter((_, i) => ts[i] < 2).at(-1);
  save('timing_deadline.json', { latestStartBelow2C: last ?? null, series: ys.map((y, i) => [y, r3(ts[i])]) });
  log('latest start for <2C with all 17:', last);
});

// 5. Delays between policy start and response.
await stage('delays', async () => {
  const lag = (r, name) => {
    const g = (y) => at(base, 'ghg', y) - at(r, 'ghg', y);
    const c = (y) => cool(r, base, y);
    let gMax = -Infinity, gYear = 2027, gMin = 0;
    for (let y = 2027; y <= 2100; y++) { if (g(y) > gMax) { gMax = g(y); gYear = y; } gMin = Math.min(gMin, g(y)); }
    const d = (y) => (y == null ? null : y - 2027);
    return {
      key: name, ghgMaxCut: r3(gMax, 2), ghgMaxAfter: d(gYear), ghg10: d(firstYear((y) => g(y) >= 0.1 * gMax, 2027)), ghg50: d(firstYear((y) => g(y) >= 0.5 * gMax, 2027)),
      ghg1Gt: d(firstYear((y) => g(y) >= 1, 2027)), temp10: d(firstYear((y) => c(y) >= 0.1 * c(2100), 2027)), temp50: d(firstYear((y) => c(y) >= 0.5 * c(2100), 2027)),
      temp0_05: d(firstYear((y) => c(y) >= 0.05, 2027)), temp0_1: d(firstYear((y) => c(y) >= 0.1, 2027)), worstEarlyRise: r3(-gMin, 2),
    };
  };
  const rows = ALL.map((k) => lag(solo[k], k));
  rows.push(lag(await run(scen(POLICY)), 'ALL17'));
  rows.push(lag(await run({ 39: 250, 41: 1 }), 'cprice_1yr_ramp'));
  save('delays.csv', csv(rows));
  table(rows, Object.keys(rows[0]));

  // Stock turnover - sales share vs fleet share after a 10-year ban on fuel vehicle sales.
  const ex = ['_percent_share_of_transport_new_capital_that_uses_fuels', '_percent_share_of_transport_capital_that_uses_fuels', '_percent_share_of_stationary_new_capital_that_uses_fuels', '_percent_share_of_stationary_capital_that_uses_fuels'];
  const [b, r] = await runAll([{}, { 53: 0, 261: 10, 55: 0, 260: 10 }], { extra: ex });
  const st = [2027, 2030, 2033, 2037, 2040, 2045, 2050, 2060, 2070, 2080, 2100].map((y) => ({ year: y, tSales: r3(at(r, ex[0], y), 1), tStock: r3(at(r, ex[1], y), 1), tStockBase: r3(at(b, ex[1], y), 1), bSales: r3(at(r, ex[2], y), 1), bStock: r3(at(r, ex[3], y), 1), bStockBase: r3(at(b, ex[3], y), 1) }));
  save('stock_turnover.csv', csv(st));
  table(st, Object.keys(st[0]));

  // Removal profiles - when each CDR type delivers.
  const cx = ['_net_cdr_by_type[_afforestation]', '_net_cdr_by_type[_agricultural_soil_carbon]', '_net_cdr_by_type[_biochar]', '_net_cdr_by_type[_direct_air_capture]', '_net_removals_from_oae', '_net_cdr_by_type[_mineralization]', '_total_land_required_for_cdr', '_dac_capture_billion_dollars', '_mcdr_expenditure_billion_dollars', '_dac_cost_display', '_energy_use_by_dac_ej', '_energy_for_mcdr_ej', '_energy_use_by_mineralization_ej'];
  const cr = await run(scen(['cdr_nat', 'cdr_tech']), { extra: cx });
  const crow = [2030, 2035, 2040, 2050, 2060, 2080, 2100].map((y) => ({ year: y, ...Object.fromEntries(cx.map((id, i) => [['forest', 'soil', 'biochar', 'dac', 'oae', 'mineral', 'landMha', 'dacBn', 'oaeBn', 'dacCost', 'dacEJ', 'oaeEJ', 'minEJ'][i], r3(at(cr, id, y), 2)])) }));
  save('cdr_profile.csv', csv(crow));
  table(crow, Object.keys(crow[0]));
});

// 6. Impulse and decay - policies withdrawn after a fixed period.
await stage('impulse and decay', async () => {
  const rows = [];
  for (const stop of [2040, 2050]) {
    const rs = await runAll(STOPPABLE.map((k) => temporary(k, stop)));
    rs.forEach((r, i) => {
      const k = STOPPABLE[i];
      const g = (y) => at(base, 'ghg', y) - at(r, 'ghg', y);
      let gMax = 0, gYear = 2027, cMax = 0, cYear = 2027;
      for (let y = 2027; y <= 2100; y++) {
        if (g(y) > gMax) { gMax = g(y); gYear = y; }
        if (cool(r, base, y) > cMax) { cMax = cool(r, base, y); cYear = y; }
      }
      const half = firstYear((y) => g(y) <= gMax / 2, gYear);
      rows.push({ key: k, stop, ghgMaxCut: r3(gMax, 2), ghgMaxYear: gYear, halfLifeAfterPeak: half ? half - gYear : null, cut2060: r3(g(2060), 2), cut2100: r3(g(2100), 2), coolMax: r3(cMax), coolMaxYear: cYear, cool2100: r3(cool(r)), keptVsPermanent: r3(cool(r) / cool(solo[k]), 2) });
    });
  }
  save('impulse.csv', csv(rows));
  table(rows, Object.keys(rows[0]));
});

// 7. Interactions between pairs and groups.
await stage('interactions', async () => {
  const pairs = [];
  for (let i = 0; i < ALL.length; i++) for (let j = i + 1; j < ALL.length; j++) pairs.push([ALL[i], ALL[j]]);
  const rs = await runAll(pairs.map((p) => scen(p)));
  const rows = pairs.map(([a, b], i) => {
    const sum = cool(solo[a]) + cool(solo[b]), joint = cool(rs[i]);
    const sumC = avoided(solo[a]) + avoided(solo[b]), jointC = avoided(rs[i]);
    return { a, b, sum: r3(sum), joint: r3(joint), diff: r3(joint - sum), ratio: r3(joint / sum, 2), co2Ratio: sumC > 20 ? r3(jointC / sumC, 2) : null };
  }).sort((x, y) => x.diff - y.diff);
  save('pairs.csv', csv(rows));
  log('-- most sub-additive'); table(rows.slice(0, 12), Object.keys(rows[0]));
  log('-- most super-additive'); table(rows.slice(-12).reverse(), Object.keys(rows[0]));
  const stats = { pairs: rows.length, sub: rows.filter((r) => r.diff < -0.005).length, sup: rows.filter((r) => r.diff > 0.005).length, meanRatio: r3(rows.reduce((s, r) => s + r.ratio, 0) / rows.length, 3) };
  log(JSON.stringify(stats));

  const G = {
    fossil_taxes: ['coal', 'oil', 'gas'], clean_supply: ['renew', 'nuclear', 'newtech'], all_supply: POLICY.filter((k) => L[k].section === 'supply'),
    efficiency: ['eff_t', 'eff_b'], electrification: ['elec_t', 'elec_b'], all_demand: ['eff_t', 'eff_b', 'elec_t', 'elec_b'],
    all_energy: POLICY.filter((k) => ['supply', 'demand'].includes(L[k].section)), other_sources: ['waste', 'agri', 'deforest'], removal: ['cdr_nat', 'cdr_tech'],
    non_energy: ['waste', 'agri', 'deforest', 'cdr_nat', 'cdr_tech'], clean_plus_electrify: ['renew', 'nuclear', 'newtech', 'elec_t', 'elec_b'],
    growth: ['pop', 'growth'], all17: POLICY, all19: ALL,
  };
  const names = Object.keys(G);
  const gs = await runAll(names.map((n) => scen(G[n])));
  const grows = names.map((n, i) => {
    const sum = G[n].reduce((s, k) => s + cool(solo[k]), 0), joint = cool(gs[i]);
    const sumC = G[n].reduce((s, k) => s + avoided(solo[k]), 0);
    return { group: n, n: G[n].length, temp2100: r3(at(gs[i], 'temp')), sum: r3(sum), joint: r3(joint), ratio: r3(joint / sum, 2), co2Ratio: sumC > 20 ? r3(avoided(gs[i]) / sumC, 2) : null };
  });
  save('groups.csv', csv(grows));
  table(grows, Object.keys(grows[0]));

  // Conditional value - each lever added on top of a full carbon price, and removed from the full set.
  const all = gs[names.indexOf('all17')];
  const onCp = await runAll(ALL.map((k) => scen(['cprice', k])));
  const loo = await runAll(POLICY.map((k) => scen(POLICY.filter((x) => x !== k))));
  const cond = ALL.map((k, i) => ({ key: k, alone: r3(cool(solo[k])), onTopOfCprice: k === 'cprice' ? null : r3(cool(onCp[i], solo.cprice)), insideAll17: POLICY.includes(k) ? r3(cool(all, loo[POLICY.indexOf(k)])) : null }));
  save('conditional_value.csv', csv(cond));
  table(cond, Object.keys(cond[0]));
  save('interactions_stats.json', stats);
});

// 8. Advanced levers alone and on top of the full main set.
await stage('advanced levers', async () => {
  const keys = Object.keys(ADVANCED);
  const all = await run(scen(POLICY));
  const alone = await runAll(keys.map((k) => mix(ADVANCED[k].needs ? [ADVANCED[k].needs, k] : [k])));
  const top = await runAll(keys.map((k) => mix([...POLICY, k])));
  const rows = keys.map((k, i) => {
    const ref = ADVANCED[k].needs ? solo[ADVANCED[k].needs] : base;
    return { key: k, label: ADVANCED[k].label, needs: ADVANCED[k].needs || '', coolAlone: r3(cool(alone[i], ref)), price2040pct: pct(alone[i], 'price', 2040), price2060pct: pct(alone[i], 'price', 2060), coolOnAll17: r3(cool(top[i], all)) };
  }).sort((a, b) => b.coolAlone - a.coolAlone);
  save('advanced_levers.csv', csv(rows));
  table(rows, ['key', 'needs', 'coolAlone', 'price2040pct', 'price2060pct', 'coolOnAll17']);

  // Standards combined with electrification mandates.
  const combos = [['ces_100', 'ban_fuel_t'], ['ces_100', 'ban_fuel_b'], ['ces_100', 'ban_fuel_t', 'ban_fuel_b'], ['eps_10', 'ban_fuel_t', 'ban_fuel_b'], ['renew', 'ban_fuel_t', 'ban_fuel_b'], ['cprice', 'ban_fuel_t', 'ban_fuel_b']];
  const one = Object.fromEntries(keys.map((k, i) => [k, cool(alone[i])]));
  const cr = await runAll(combos.map((c) => mix(c)));
  const crows = combos.map((c, i) => { const sum = c.reduce((a, k) => a + (L[k] ? cool(solo[k]) : one[k]), 0); return { combo: c.join('+'), sum: r3(sum), joint: r3(cool(cr[i])), ratio: r3(cool(cr[i]) / sum, 2), elec2040pct: pct(cr[i], 'elec', 2040) }; });
  save('advanced_combos.csv', csv(crows));
  table(crows, Object.keys(crows[0]));

  // Components of composite levers.
  const parts = { waste_energy_ch4: { 209: 1, 405: 100 }, waste_waste: { 209: 1, 404: 100 }, waste_industry_co2: { 209: 1, 441: 100 }, waste_industry_n2o: { 209: 1, 406: 100 }, waste_fgas: { 209: 1, 415: 100 }, agri_livestock: { 401: 1, 402: 100 }, agri_crops: { 401: 1, 403: 100 }, cdr_forest: { 418: 1, 65: 100 }, cdr_soil: { 418: 1, 74: 100 }, cdr_biochar: { 418: 1, 76: 100 }, cdr_dac: { 523: 1, 300: 1000 }, cdr_oae: { 523: 1, 501: 1000 }, cdr_mineral: { 523: 1, 72: 100 }, ev_subsidy: { 372: 1, 332: 50 }, ev_charging: { 372: 1, 370: 100 }, cprice_no_ccs: { 39: 250, 298: 0 }, growth_near_low: { 64: 1.7 }, growth_near_high: { 64: 3.7 }, remove_fossil_subsidies: { 516: 0, 518: 0 }, remove_renew_subsidy: { 520: 0 }, ces_default_75: { 245: 1 }, eps_400: { 524: 1, 45: 400 }, ban_road_only: { 53: 0, 261: 10 }, ban_air_water_only: { 258: 0, 262: 10 }, bio_wood_tax: { 311: 1, 292: 200 }, bio_crop_tax: { 311: 1, 293: 200 }, bio_other_tax: { 311: 1, 294: 200 } };
  const pk = Object.keys(parts);
  const pr = await runAll(pk.map((k) => parts[k]));
  const prow = pk.map((k, i) => ({ part: k, cool: r3(cool(pr[i])), cool2050: r3(cool(pr[i], base, 2050)), price2040pct: pct(pr[i], 'price', 2040), elec2040pct: pct(pr[i], 'elec', 2040) }));
  save('components.csv', csv(prow));
  table(prow, Object.keys(prow[0]));
});

// 9. Strategy search.
const S = {};
await stage('strategy search', async () => {
  const fmt = (g) => g.path.map((p) => ({ step: p.step, added: p.added, temp: r3(p.temp), gain: r3(p.gain) }));
  const upTo = (g, t) => { const i = g.path.findIndex((p) => p.temp < t); return i < 0 ? null : g.path.slice(0, i + 1).map((p) => p.added); };
  const show = (n, g) => log(n, g.path.map((p) => `${p.added}:${r3(p.temp, 3)}`).join(' > '));

  const g = await greedy(POLICY); show('greedy full', g);
  const gHalf = await greedy(POLICY, { f: 0.5 }); show('greedy half', gHalf);
  const gAll = await greedy(ALL); show('greedy incl growth', gAll);
  const gNoCp = await greedy(POLICY.filter((k) => k !== 'cprice')); show('greedy no cprice', gNoCp);
  const gNoCdr = await greedy(POLICY.filter((k) => !k.startsWith('cdr'))); show('greedy no cdr', gNoCdr);
  const bm = await beam(POLICY, 2, { width: 6 });
  log('beam <2:', bm.hits.length, bm.hits.slice(0, 8).map((h) => `${h.keys.join('+')}=${r3(h.temp)}`).join('  '));

  // Exhaustive confirmation - every set of the same size minus one that includes the carbon price.
  const ex = await exhaustive(['cprice'], POLICY.filter((k) => k !== 'cprice'), Math.max(1, (upTo(g, 2)?.length || 5) - 2));
  log('exhaustive smaller sets:', ex.length, 'best', ex.slice(0, 3).map((h) => `${h.keys.join('+')}=${r3(h.temp)}`).join('  '));
  const bm95 = await beam(POLICY, 1.95, { width: 6 });
  log('beam <1.95:', bm95.hits.length, bm95.hits.slice(0, 5).map((h) => `${h.keys.join('+')}=${r3(h.temp)}`).join('  '));

  const ext = [...POLICY, ...Object.keys(ADVANCED)];
  const gExt = await greedy(ext, { minGain: 0.002 }); show('greedy extended', gExt);
  const gExt2 = await greedy(ext, { stopAt: 2 }); show('greedy extended <2', gExt2);
  const gExt3 = await greedy(ext.filter((k) => k !== 'cut_fossil'), { stopAt: 1.5 }); show('greedy extended no cut_fossil', gExt3);

  S.min2 = upTo(g, 2);
  S.best17 = g.chosen;
  S.min15 = upTo(gExt, 1.5);
  S.near15 = upTo(gExt, 1.55);
  S.bestExt = gExt.chosen;
  S.ext2 = upTo(gExt2, 2);
  S.margin2 = upTo(g, 1.95);
  S.alt15 = upTo(gExt3, 1.5);
  const pruned = {};
  for (const [n, t] of [['min15', 1.5], ['near15', 1.55], ['alt15', 1.5]]) if (S[n]) {
    const p = await prune(S[n], t);
    pruned[n] = { before: S[n].length, keys: p.keys, temp: r3(p.temp) };
    S[n] = p.keys;
    log('pruned', n, p.keys.length, r3(p.temp), p.keys.join('+'));
  }

  // Effort trade-off - lowest uniform strength reaching 2 C for each prefix of the greedy path.
  const effort = [];
  for (let n = S.min2?.length || 1; n <= g.chosen.length; n++) {
    const f = await minStrength(g.chosen.slice(0, n), 2);
    effort.push({ levers: n, strength: r3(f, 3) });
  }
  log('effort for <2:', effort.map((e) => `${e.levers}@${e.strength}`).join(' '));

  // Same search under other climate sensitivities.
  const bySens = {};
  for (const cs of [2.5, 4]) {
    const r = await greedy(POLICY, { extra: { 78: cs }, stopAt: 2 });
    bySens[cs] = { reached: r.temp < 2, temp: r3(r.temp), path: fmt(r) };
    show(`greedy cs=${cs}`, r);
  }
  const pack = (x) => ({ final: r3(x.temp), below2: upTo(x, 2), below1_55: upTo(x, 1.55), below1_5: upTo(x, 1.5), path: fmt(x) });
  save('search.json', {
    greedy: pack(g), greedyHalf: pack(gHalf), greedyWithGrowth: pack(gAll), greedyNoCarbonPrice: pack(gNoCp), greedyNoCdr: pack(gNoCdr),
    beam: { best: bm.best.map((b) => ({ ...b, temp: r3(b.temp) })), hits: bm.hits.map((h) => ({ keys: h.keys, temp: r3(h.temp) })) },
    exhaustiveSmaller: { evaluated: ex.length, top: ex.slice(0, 10).map((h) => ({ keys: h.keys, temp: r3(h.temp) })) },
    beam195: bm95.hits.map((h) => ({ keys: h.keys, temp: r3(h.temp) })),
    greedyExtended: pack(gExt), greedyExtended2C: pack(gExt2), greedyExtendedNoCut: pack(gExt3), pruned, effortFor2C: effort, bySensitivity: bySens,
  });
});

// 10. Sensitivity to assumptions.
await stage('sensitivity', async () => {
  const ctx = { baseline: {}, min2: mix(S.min2 || POLICY), all17: scen(POLICY) };
  const ref = Object.fromEntries(await Promise.all(Object.entries(ctx).map(async ([n, s]) => [n, await run(s)])));
  const skip = new Set(['243', '242', '252', '534', '535', '349', '539', '369']);
  const items = config.assumptionGroups.flatMap((g) => g.inputIds.map((id) => ({ g: g.title, s: spec(id) }))).filter(({ s }) => s.kind === 'slider' && !skip.has(s.id));
  const rows = [];
  for (const { g, s } of items) {
    const row = { id: s.id, group: g, label: s.listingLabel, min: s.minValue, default: s.defaultValue, max: s.maxValue };
    for (const [n, c] of Object.entries(ctx)) {
      const [lo, hi] = await runAll([{ ...c, [s.id]: s.minValue }, { ...c, [s.id]: s.maxValue }]);
      row[`${n}_lo`] = r3(at(lo, 'temp') - at(ref[n], 'temp'));
      row[`${n}_hi`] = r3(at(hi, 'temp') - at(ref[n], 'temp'));
      if (n === 'baseline') { row.slr_lo = r3(at(lo, 'slr') - at(base, 'slr'), 2); row.slr_hi = r3(at(hi, 'slr') - at(base, 'slr'), 2); }
    }
    row.span = r3(Math.max(...Object.keys(ctx).map((n) => Math.abs(row[`${n}_hi`] - row[`${n}_lo`]))));
    rows.push(row);
  }
  rows.sort((a, b) => b.span - a.span);
  save('sensitivity.csv', csv(rows));
  table(rows.slice(0, 25), ['id', 'label', 'min', 'default', 'max', 'baseline_lo', 'baseline_hi', 'min2_lo', 'min2_hi', 'all17_lo', 'all17_hi']);
  table(rows.filter((r) => Math.abs(r.slr_hi - r.slr_lo) > 0.1), ['id', 'label', 'slr_lo', 'slr_hi']);

  // Climate sensitivity sweep.
  const cs = [2, 2.5, 3, 3.5, 4, 4.5, 5];
  const ctx2 = { ...ctx, cprice: scen(['cprice']), ...(S.min15 ? { min15: mix(S.min15) } : {}) };
  const sweep = [];
  for (const v of cs) {
    const row = { sensitivity: v };
    for (const [n, c] of Object.entries(ctx2)) row[n] = r3(at(await run({ ...c, 78: v }), 'temp'));
    sweep.push(row);
  }
  save('climate_sensitivity.csv', csv(sweep));
  table(sweep, Object.keys(sweep[0]));

  // Categorical assumptions and the social cost of carbon.
  const cat = { burke2018: {}, burke2015: { 349: 2 }, dietz_stern: { 349: 3 }, howard_sterner: { 349: 4 }, no_damage: { 369: 0 }, ssp1_19_forcing: { 539: 1 }, ssp3_70_forcing: { 539: 3 } };
  const crow = [];
  for (const [n, a] of Object.entries(cat)) {
    const [b, m, f] = await runAll(Object.values(ctx).map((c) => ({ ...c, ...a })));
    crow.push({ case: n, baseline: r3(at(b, 'temp')), min2: r3(at(m, 'temp')), all17: r3(at(f, 'temp')), damage2100: r3(at(b, 'damage'), 1), gdp2100: r3(at(b, 'gdp'), 0), pvloss: r3(at(b, 'pvloss'), 0), pvlossSavedMin2: r3(at(b, 'pvloss') - at(m, 'pvloss'), 0) });
  }
  save('sensitivity_cases.csv', csv(crow));
  table(crow, Object.keys(crow[0]));
  const scc = [];
  for (const d of [0, 1, 2, 3, 5]) {
    const r = await run({ 252: d });
    scc.push({ discount: d, scc: r3(await socialCost({ 252: d }), 0), pvloss: r3(at(r, 'pvloss'), 0) });
  }
  for (const [n, a] of [['burke2015', { 349: 2 }], ['dietz_stern', { 349: 3 }], ['howard_sterner', { 349: 4 }]]) scc.push({ discount: 2, damage: n, scc: r3(await socialCost({ 252: 2, ...a }), 0), pvloss: r3(at(await run({ 252: 2, ...a }), 'pvloss'), 0) });
  save('social_cost.csv', csv(scc));
  // Damage curves shipped with the client, interpolated at whole degrees.
  const interp = (pts, x) => { const i = Math.max(1, pts.findIndex((p) => p.x >= x)); const a = pts[i - 1], b = pts[i]; return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x); };
  const dmg = Object.entries(refData.DamageLiterature).map(([id, pts]) => ({ curve: id, ...Object.fromEntries([1, 1.5, 2, 3, 4, 5].map((t) => [`t${t}`, r3(interp(pts, t), 1)])) }));
  save('damage_curves.csv', csv(dmg));
  table(dmg, Object.keys(dmg[0]));
  table(scc, ['discount', 'damage', 'scc', 'pvloss']);
});

// 11. Key scenarios and compact time series.
await stage('key scenarios', async () => {
  const K = {
    baseline: {}, carbon_price_250: scen(['cprice']), carbon_price_until_2040: temporary('cprice', 2040),
    all17: scen(POLICY), all17_from_2040: delayed(TIMED, 2040), all17_half: scen(POLICY, 0.5), all19: scen(ALL),
    worst19: Object.fromEntries(LEVERS.filter((l) => l.opp != null).map((l) => [l.varId, l.opp])),
    min_below_2: mix(S.min2 || POLICY), min_below_1_95: mix(S.margin2 || POLICY),
    ...(S.min15 ? { min_below_1_5: mix(S.min15) } : S.near15 ? { min_near_1_5: mix(S.near15) } : {}),
    ...(S.alt15 ? { below_1_5_no_cut: mix(S.alt15) } : {}),
    max_extended: mix(S.bestExt),
  };
  const regions = ['us', 'eu', 'china', 'india', 'other_developed', 'other_developing'].map((r) => `_semi_aggregated_gdp_per_capita[_${r}_6r]`);
  const heat = ['southeast_asia', 'west_asia', 'east_asia', 'south_europe', 'central_europe', 'north_europe', 'africa', 'south_america', 'north_america', 'central_america', 'australia'].map((r) => `_heat_related_excess_mortality[_${r}]`);
  const names = Object.keys(K);
  const rs = await runAll(names.map((n) => K[n]), { extra: [...regions, ...heat] });
  const out = {}, series = [], reg = [];
  names.forEach((n, i) => {
    const r = rs[i];
    out[n] = { ...summary(r), inputs: Object.fromEntries(Object.entries(K[n]).map(([k, v]) => [spec(k).id, v])), url: toUrl(K[n]) };
    for (let y = 2000; y <= 2100; y += 5) {
      series.push({ scenario: n, year: y, temp: r3(at(r, 'temp', y)), ghg: r3(at(r, 'ghg', y), 2), co2: r3(at(r, 'co2', y), 2), ppm: r3(at(r, 'ppm', y), 1), ch4ppm: r3(at(r, 'ch4ppm', y)), slr: r3(at(r, 'slr', y)), price: r3(at(r, 'price', y), 2), spend: r3(at(r, 'spend', y), 2), gdp: r3(at(r, 'gdp', y), 1), damage: r3(at(r, 'damage', y), 1), coal: r3(at(r, 'coal', y), 1), oil: r3(at(r, 'oil', y), 1), gas: r3(at(r, 'gas', y), 1), renew: r3(at(r, 'renew', y), 1), bio: r3(at(r, 'bio', y), 1), nuclear: r3(at(r, 'nuclear', y), 1), newtech: r3(at(r, 'newtech', y), 1), cdr: r3(at(r, 'cdr', y), 2), cprice: r3(at(r, 'cprice', y), 0) });
    }
    if (['baseline', 'min_below_2', 'all17'].includes(n)) for (const id of [...regions, ...heat]) reg.push({ scenario: n, series: id, y2025: r3(at(r, id, 2025), 1), y2100: r3(at(r, id), 1) });
    const { inputs, url, ...m } = out[n];
    log(n, JSON.stringify(m));
  });
  save('scenarios.json', out);
  save('timeseries.csv', csv(series));
  save('regions.csv', csv(reg));
  table(reg.filter((x) => x.scenario !== 'all17'), ['scenario', 'series', 'y2025', 'y2100']);
});

// Footer - totals.
const meta = { version: config.version, totalRuns: runCount(), seconds: Math.round((Date.now() - t0) / 1000), runsPerStage: counts };
save('meta.json', meta);
save('summary.txt', `En-ROADS ${config.version} - ${meta.totalRuns} model runs (${meta.seconds}s)\ncool = baseline minus scenario temperature in 2100 (C); positive is cooler.\n${lines.join('\n')}\n\n${JSON.stringify(meta)}\n`);
console.log(meta);
await close();
