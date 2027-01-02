// Lever map - links each main UI slider to its model input, its cooling direction and its start-year input.
import { config, spec } from './harness.mjs';

// Per-group metadata - short key, UI section, which end cools (dir) and the advanced start-year input.
const META = {
  coalView: ['coal', 'supply', +1, '_source_tax_start_time_coal', '_source_tax_stop_time_coal'],
  oilView: ['oil', 'supply', +1, '_source_tax_start_time_oil', '_source_tax_stop_time_oil'],
  gasView: ['gas', 'supply', +1, '_source_tax_start_time_gas', '_source_tax_stop_time_gas'],
  bioenergyView: ['bio', 'supply', +1, '_source_tax_start_time_bio', '_source_tax_stop_time_bio'],
  renewablesView: ['renew', 'supply', -1, '_source_tax_start_time_renewables', '_source_tax_stop_time_renewables'],
  nuclearView: ['nuclear', 'supply', -1, '_source_tax_start_time_nuclear', '_source_tax_stop_time_nuclear'],
  newTechView: ['newtech', 'supply', +1, null, null],
  carbonPriceView: ['cprice', 'supply', +1, '_carbon_tax_phase_1_start', null],
  transportEfficiencyView: ['eff_t', 'demand', +1, '_start_year_for_intensity_improvement_transport', null],
  transportElectrificationView: ['elec_t', 'demand', +1, '_electric_equipment_subsidy_start_year_transport', '_electric_equipment_subsidy_end_year_transport'],
  stationaryEfficiencyView: ['eff_b', 'demand', +1, '_start_year_for_intensity_improvement_stationary', null],
  stationaryElectrificationView: ['elec_b', 'demand', +1, '_electric_equipment_subsidy_start_year_stationary', '_electric_equipment_subsidy_end_year_stationary'],
  populationView: ['pop', 'growth', -1, null, null],
  economicGrowthView: ['growth', 'growth', -1, null, null],
  leakageAndWasteView: ['waste', 'other', +1, '_other_ghg_emissions_change_start_year', null],
  foodAndAgView: ['agri', 'other', +1, '_start_year_for_agricultural_practice_adoption', null],
  deforestationView: ['deforest', 'other', -1, null, null],
  afforestationView: ['cdr_nat', 'removal', +1, null, null],
  cdrView: ['cdr_tech', 'removal', +1, null, null],
};

// Main slider resolution - same rule as the client: first input of the group, or the slider shown while its switch is off.
function mainSlider(group) {
  const first = spec(group.inputIds[0]);
  return first.kind === 'switch' ? spec(first.slidersActiveWhenOff[0]) : first;
}

// Qualitative label - mirrors the client's divider lookup.
export function rangeLabel(s, v) {
  if (!s.rangeDividers?.length) return '';
  const i = s.rangeDividers.findIndex((d) => v < d);
  return s.rangeLabels[i < 0 ? s.rangeLabels.length - 1 : i];
}

// Lever table - one entry per main slider.
export const LEVERS = config.policyGroups.map((g) => {
  const [key, section, dir, startVar, stopVar] = META[g.id];
  const s = mainSlider(g);
  const full = dir > 0 ? s.maxValue : s.minValue;
  const opp = dir > 0 ? s.minValue : s.maxValue;
  return { key, section, dir, startVar, stopVar, group: g.id, title: g.title, short: g.shortTitle, id: s.id, varId: s.varId, spec: s, def: s.defaultValue, full, opp: opp === s.defaultValue ? null : opp };
});
export const L = Object.fromEntries(LEVERS.map((l) => [l.key, l]));
export const POLICY = LEVERS.filter((l) => l.section !== 'growth').map((l) => l.key);
export const ALL = LEVERS.map((l) => l.key);

// Scenario builders - fractional strength between default and full, snapped to the slider step.
export function snap(s, v) {
  const q = Math.round(v / s.step) * s.step;
  return Math.min(s.maxValue, Math.max(s.minValue, Number(q.toFixed(6))));
}
export const valueAt = (key, f = 1) => snap(L[key].spec, L[key].def + f * (L[key].full - L[key].def));
export const scen = (keys, f = 1) => Object.fromEntries(keys.map((k) => [L[k].varId, valueAt(k, f)]));

// Detailed equivalents - full-strength versions of levers whose start year only exists in the detailed view.
// cdr_nat is exact; the other three are close approximations calibrated against the main slider.
const DETAILED = {
  newtech: { fixed: { 210: 1, 38: 1 }, starts: [36] },
  cdr_nat: { fixed: { 418: 1, 65: 100, 74: 100, 76: 100 }, starts: [66, 75, 77] },
  cdr_tech: { fixed: { 523: 1, 300: 1000, 501: 1000, 72: 100 }, starts: [71, 502, 73], offset: { 71: 3 } },
  deforest: { fixed: { 306: 1, 307: 100, 310: 100, 309: 22, 316: 22 }, starts: [308, 315] },
};
export const TIMED = POLICY;
export const isApprox = (k) => !!DETAILED[k] && k !== 'cdr_nat';

// Delayed start - full-strength scenario for the given levers, all starting in `year`.
export function delayed(keys, year = 2027) {
  const out = {};
  for (const k of keys) {
    const d = DETAILED[k];
    if (!d) {
      out[L[k].varId] = L[k].full;
      out[L[k].startVar] = year;
      continue;
    }
    Object.assign(out, d.fixed);
    for (const id of d.starts) out[id] = Math.min(2100, Math.max(spec(id).minValue, year + (d.offset?.[id] || 0)));
  }
  return out;
}

// Temporary policies - lever active from 2027 until `stop`, then withdrawn.
export const STOPPABLE = [...LEVERS.filter((l) => l.stopVar).map((l) => l.key), 'cprice'];
export function temporary(key, stop) {
  const out = scen([key]);
  if (key === 'cprice') Object.assign(out, { 42: 5, 43: stop, 44: 1 });
  else out[L[key].stopVar] = stop;
  return out;
}

// Advanced levers - controls hidden in the advanced views, grouped into single actions.
// `needs` marks an action that modifies another lever and is only meaningful with it.
export const ADVANCED = {
  cp_fast: { label: 'Carbon price phased in over 1 year', needs: 'cprice', s: { 41: 1 } },
  cp_1200: { label: 'Carbon price rising to $1200/t', needs: 'cprice', s: { 42: 1200, 43: 2037 } },
  cp_bio: { label: 'Carbon price applies to bioenergy', needs: 'cprice', s: { 312: 1 } },
  ces_100: { label: 'Clean electricity standard 100% in 5 years', s: { 245: 1, 247: 100, 249: 5 } },
  eps_10: { label: 'Emissions performance standard 10 t/GWh', s: { 524: 1, 45: 10 } },
  no_new_fossil: { label: 'No new fossil infrastructure', s: { 211: 100, 212: 100, 213: 100 } },
  cut_fossil: { label: 'Cut fossil utilization 100% (40-year ramp)', s: { 196: 100, 198: 100, 200: 100 } },
  coal_retire: { label: 'Coal plant retirement +10%/year', s: { 4: 10 } },
  ccs_sub: { label: 'Fossil CCS subsidy $150/t', s: { 342: 150, 296: 150 } },
  beccs_sub: { label: 'BECCS subsidy $250/t', s: { 317: 250 } },
  clean_rd: { label: 'Renewables, storage and nuclear R&D breakthroughs in 2027', s: { 19: 50, 20: 2027, 21: 100, 22: 2027, 33: 50, 34: 2027, 455: 50 } },
  h2_sub: { label: 'Hydrogen subsidies at maximum', s: { 399: -3, 398: 50, 395: 50, 449: 50 } },
  ban_fuel_t: { label: 'Ban fuel-powered transport sales in 10 years', s: { 53: 0, 261: 10, 258: 0, 262: 10 } },
  ban_fuel_b: { label: 'Ban fuel-powered equipment sales in 10 years', s: { 55: 0, 260: 10 } },
  waste_fast: { label: 'Waste and leakage actions in 10 years', needs: 'waste', s: { 284: 10 } },
  agri_fast: { label: 'Agricultural actions in 10 years', needs: 'agri', s: { 422: 10 } },
  diet: { label: 'Animal food 10% of diet by 2100', s: { 287: 10 } },
  food_waste: { label: 'Food waste 10% by 2100', s: { 305: 10 } },
  deforest_fast: { label: 'End deforestation in 5 years', needs: 'deforest', s: { 306: 1, 307: 100, 310: 100, 309: 5, 316: 5 } },
  forest_fast: { label: 'Secure and plant land in 1 year each', needs: 'cdr_nat', s: { 418: 1, 65: 100, 74: 100, 76: 100, 218: 1, 219: 1 } },
  cdr_early: { label: 'Tech CDR at $1000/t starting 2027', needs: 'cdr_tech', s: { 523: 1, 300: 1000, 501: 1000, 72: 100, 502: 2027, 73: 2027 } },
  newtech_max: { label: 'New zero-carbon at 0.1x coal cost, 1 year to commercialize', needs: 'newtech', s: { 210: 1, 36: 2027, 37: 1, 38: 0.1 } },
};

// Mixed scenario - builds inputs from a list of main and advanced lever keys.
export function mix(keys, f = 1) {
  const out = scen(keys.filter((k) => L[k]), f);
  for (const k of keys) if (ADVANCED[k]) Object.assign(out, ADVANCED[k].s);
  if (keys.includes('cp_fast') && keys.includes('cp_1200')) Object.assign(out, { 43: 2028, 44: 1 });
  return out;
}
