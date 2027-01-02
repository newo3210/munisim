// Strategy search - greedy and beam selection of lever sets that minimise 2100 temperature.
import { run, runAll, at } from './harness.mjs';
import { ADVANCED, mix } from './levers.mjs';

// Candidate filter - skips chosen levers and advanced modifiers whose parent lever is missing.
const candidates = (pool, chosen) => pool.filter((k) => !chosen.includes(k) && (!ADVANCED[k]?.needs || chosen.includes(ADVANCED[k].needs)));

// Greedy forward selection - adds the lever with the largest marginal cooling until nothing helps.
export async function greedy(pool, { f = 1, extra = {}, stopAt = -Infinity, minGain = 0.0005, maxSteps = 60 } = {}) {
  const build = (keys) => ({ ...mix(keys, f), ...extra });
  let chosen = [];
  let temp = at(await run(build(chosen)), 'temp');
  const path = [];
  while (path.length < maxSteps && temp >= stopAt) {
    const cands = candidates(pool, chosen);
    if (!cands.length) break;
    const temps = (await runAll(cands.map((k) => build([...chosen, k])))).map((r) => at(r, 'temp'));
    const i = temps.indexOf(Math.min(...temps));
    if (temp - temps[i] < minGain) break;
    chosen = [...chosen, cands[i]];
    path.push({ step: path.length + 1, added: cands[i], temp: temps[i], gain: temp - temps[i] });
    temp = temps[i];
  }
  return { path, chosen, temp };
}

// Beam search - keeps the `width` coolest sets per size and returns every set that crosses `target`.
export async function beam(pool, target, { width = 6, maxDepth = 10, f = 1 } = {}) {
  let frontier = [[]];
  const best = [];
  for (let depth = 1; depth <= maxDepth; depth++) {
    const seen = new Map();
    for (const set of frontier) for (const k of candidates(pool, set)) {
      const next = [...set, k].sort();
      seen.set(next.join('+'), next);
    }
    const sets = [...seen.values()];
    const temps = (await runAll(sets.map((s) => mix(s, f)))).map((r) => at(r, 'temp'));
    const ranked = sets.map((keys, i) => ({ keys, temp: temps[i] })).sort((a, b) => a.temp - b.temp);
    best.push({ size: depth, evaluated: sets.length, ...ranked[0] });
    const hits = ranked.filter((x) => x.temp < target);
    if (hits.length) return { best, hits };
    frontier = ranked.slice(0, width).map((x) => x.keys);
  }
  return { best, hits: [] };
}

// Exhaustive check - evaluates every combination of `size` levers from `pool` added to a fixed core.
export async function exhaustive(core, pool, size) {
  const sets = [];
  const rec = (start, acc) => {
    if (acc.length === size) { sets.push([...core, ...acc]); return; }
    for (let i = start; i < pool.length; i++) rec(i + 1, [...acc, pool[i]]);
  };
  rec(0, []);
  const temps = (await runAll(sets.map((s) => mix(s)))).map((r) => at(r, 'temp'));
  return sets.map((keys, i) => ({ keys, temp: temps[i] })).sort((a, b) => a.temp - b.temp);
}

// Backward pruning - drops any lever whose removal keeps the set below `target`.
export async function prune(keys, target) {
  let cur = [...keys];
  for (let changed = true; changed;) {
    changed = false;
    const tries = cur.filter((k) => !cur.some((o) => ADVANCED[o]?.needs === k)).map((k) => cur.filter((o) => o !== k));
    const temps = (await runAll(tries.map((s) => mix(s)))).map((r) => at(r, 'temp'));
    const i = temps.indexOf(Math.min(...temps));
    if (temps[i] < target) { cur = tries[i]; changed = true; }
  }
  return { keys: cur, temp: at(await run(mix(cur)), 'temp') };
}

// Minimum uniform strength - bisects the shared fraction of full strength that reaches `target`.
export async function minStrength(keys, target, extra = {}) {
  const t = async (f) => at(await run({ ...mix(keys, f), ...extra }), 'temp');
  if ((await t(1)) >= target) return null;
  let lo = 0, hi = 1;
  for (let i = 0; i < 8; i++) {
    const mid = (lo + hi) / 2;
    if ((await t(mid)) < target) hi = mid; else lo = mid;
  }
  return hi;
}
