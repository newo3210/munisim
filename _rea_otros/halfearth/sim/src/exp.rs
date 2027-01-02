//! Batch execution and aggregation.
use crate::bot::*;
use crate::climate::*;
use crate::game::*;
use hes_engine::*;
use serde_json::{Value, json};
use std::collections::BTreeMap;
use std::sync::Mutex;
use std::sync::atomic::{AtomicUsize, Ordering};

pub static RUNS: AtomicUsize = AtomicUsize::new(0);

#[derive(Clone)]
pub struct Res {
    pub outcome: String,
    pub rows: Vec<Row>,
    pub first_ok: [usize; 3],
    pub peak: f32,
    pub cum: f32,
    pub min_o: f32,
    pub spent: isize,
    pub events: Vec<(usize, String)>,
    pub done: Vec<(usize, String)>,
    pub log: Vec<(usize, String)>,
    pub allies: Vec<String>,
    pub traj: Vec<[f64; 3]>,
    pub mix: Vec<(String, usize)>,
    pub disasters: usize,
    pub ext_by: Vec<(String, f32)>,
    pub failed: bool,
}

pub fn run_one(base: &State, p: &Plan, o: Opts, c: &mut Climate) -> Res {
    let mut g = Game::new(base, o);
    let mut b = Player::new(p.clone());
    g.run(&mut b, c);
    RUNS.fetch_add(1, Ordering::Relaxed);
    Res {
        allies: g.s.npcs.iter().filter(|n| n.is_ally() && !n.locked).map(|n| n.name.replace("The ", "")).collect(),
        mix: g.s.world.processes.iter().filter(|p| p.mix_share > 0).map(|p| (p.name.clone(), p.mix_share * 5)).collect(),
        ext_by: g.s.world.processes.iter().filter(|p| p.mix_share > 0)
            .map(|p| (p.name.clone(), p.extinction_rate(g.s.world.starting_resources.land) * g.s.produced.by_process.get(&p.id).unwrap_or(&0.))).collect(),
        failed: g.hector_failed,
        outcome: g.outcome, rows: g.rows, first_ok: g.first_ok, peak: g.peak, cum: g.cum, min_o: g.min_outlook,
        spent: g.spent, events: g.events, done: g.done, log: b.log, traj: g.traj, disasters: g.disasters,
    }
}

/// Run (plan, opts) jobs on at most 3 threads.
pub fn batch(base: &State, em: &Emulator, jobs: &[(usize, Opts)], plans: &[Plan]) -> Vec<Res> {
    let next = AtomicUsize::new(0);
    let out: Mutex<Vec<Option<Res>>> = Mutex::new(vec![None; jobs.len()]);
    std::thread::scope(|sc| {
        for _ in 0..3 {
            sc.spawn(|| {
                let mut c = Climate::Emu(em, EmuState::default());
                loop {
                    let i = next.fetch_add(1, Ordering::Relaxed);
                    if i >= jobs.len() {
                        break;
                    }
                    let r = run_one(base, &plans[jobs[i].0], jobs[i].1.clone(), &mut c);
                    out.lock().unwrap()[i] = Some(r);
                }
            });
        }
    });
    out.into_inner().unwrap().into_iter().map(|r| r.unwrap()).collect()
}

pub fn many(base: &State, em: &Emulator, plans: &[Plan], n: u64, o: &Opts) -> Vec<Vec<Res>> {
    let jobs: Vec<(usize, Opts)> = (0..plans.len()).flat_map(|i| (0..n).map(move |s| (i, Opts { seed: o.seed + s, ..o.clone() }))).collect();
    let mut it = batch(base, em, &jobs, plans).into_iter();
    plans.iter().map(|_| it.by_ref().take(n as usize).collect()).collect()
}

pub fn r2(x: f32) -> f64 {
    ((x as f64) * 100.).round() / 100.
}
fn mean(v: impl Iterator<Item = f32>) -> f64 {
    let v: Vec<f32> = v.collect();
    if v.is_empty() { 0. } else { r2(v.iter().sum::<f32>() / v.len() as f32) }
}
fn median(mut v: Vec<f32>) -> f64 {
    if v.is_empty() { return 0.; }
    v.sort_by(|a, b| a.total_cmp(b));
    r2(v[v.len() / 2])
}

/// Harness-only score used to rank strategies (the game itself has no score).
pub fn score(r: &Res) -> f32 {
    let e = r.rows.last().unwrap();
    if r.outcome == "win" {
        // Penalize wins reached through unmet demand.
        return 1000. + (2085 - e.year) as f32 * 10. - e.shortage * 30.;
    }
    let gap = e.ghg.max(0.) * 4. + (e.ext - 20.).max(0.) * 4. + (e.temp - 1.).max(0.) * 200.;
    let early = (2085 - e.year.min(2085)) as f32 * 8.;
    -(gap + early)
}

pub fn agg(name: &str, rs: &[Res]) -> Value {
    let n = rs.len() as f32;
    let mut oc: BTreeMap<String, usize> = BTreeMap::new();
    for r in rs {
        *oc.entry(r.outcome.clone()).or_default() += 1;
    }
    let last = |f: fn(&Row) -> f32| mean(rs.iter().map(|r| f(r.rows.last().unwrap())));
    let wins: Vec<f32> = rs.iter().filter(|r| r.outcome == "win").map(|r| r.rows.last().unwrap().year as f32).collect();
    let ok = |i: usize| {
        let v: Vec<f32> = rs.iter().filter(|r| r.first_ok[i] > 0).map(|r| r.first_ok[i] as f32).collect();
        json!({"rate": r2(v.len() as f32 / n), "year": median(v)})
    };
    let mut parts = [0f64; 7];
    for r in rs {
        for row in &r.rows {
            for i in 0..7 {
                parts[i] += row.pc_parts[i] as f64 / n as f64;
            }
        }
    }
    let mut allies: BTreeMap<String, f64> = BTreeMap::new();
    for r in rs {
        for a in &r.allies {
            *allies.entry(a.clone()).or_default() += 1. / n as f64;
        }
    }
    let volcano = rs.iter().filter(|r| r.events.iter().any(|e| e.1 == "Volcanic Eruption")).count();
    let win_volcano = rs.iter().filter(|r| r.outcome == "win" && r.events.iter().any(|e| e.1 == "Volcanic Eruption")).count();
    let srm = rs.iter().filter(|r| r.done.iter().any(|e| e.1 == SRM)).count();
    json!({"name": name, "n": rs.len(), "outcomes": oc, "win": r2(wins.len() as f32 / n), "win_year": median(wins),
        "end_year": last(|r| r.year as f32), "temp": last(|r| r.temp), "tgav": last(|r| r.tgav), "ghg": last(|r| r.ghg),
        "ext": last(|r| r.ext), "outlook": last(|r| r.outlook), "pc": last(|r| r.pc as f32), "fossil": last(|r| r.fossil as f32),
        "land": last(|r| r.land), "protected": last(|r| r.protected), "pop": last(|r| r.pop), "lic": last(|r| r.lic),
        "claimed": last(|r| r.claimed), "plant": last(|r| r.plant), "hab": last(|r| r.hab), "income": last(|r| r.income),
        "energy": last(|r| r.fuel + r.elec), "coalition": last(|r| r.coalition), "shortage": last(|r| r.shortage),
        "peak": mean(rs.iter().map(|r| r.peak)), "cum": mean(rs.iter().map(|r| r.cum)), "min_o": mean(rs.iter().map(|r| r.min_o)),
        "spent": mean(rs.iter().map(|r| r.spent as f32)), "projects": mean(rs.iter().map(|r| r.done.len() as f32)),
        "disasters": mean(rs.iter().map(|r| r.disasters as f32)),
        "score": mean(rs.iter().map(score)), "ok_ghg": ok(0), "ok_ext": ok(1), "ok_temp": ok(2),
        "pc_parts": parts.map(|x| x.round()), "allies": allies, "volcano": volcano, "win_volcano": win_volcano, "srm": srm,
        "win_shortage": rs.iter().filter(|r| r.outcome == "win" && r.rows.last().unwrap().shortage > 3.).count()})
}

/// Mean trajectory over the runs still alive at each year.
pub fn series(rs: &[Res]) -> Value {
    let mut by: BTreeMap<usize, Vec<&Row>> = BTreeMap::new();
    for r in rs {
        for row in &r.rows {
            by.entry(row.year).or_default().push(row);
        }
    }
    let f = |v: &Vec<&Row>, g: fn(&Row) -> f32| mean(v.iter().map(|r| g(r)));
    Value::Array(by.iter().map(|(y, v)| json!({"year": y, "n": v.len(), "temp": f(v, |r| r.temp), "tgav": f(v, |r| r.tgav),
        "ghg": f(v, |r| r.ghg), "ext": f(v, |r| r.ext), "outlook": f(v, |r| r.outlook), "pc": f(v, |r| r.pc as f32),
        "pop": f(v, |r| r.pop), "lic": f(v, |r| r.lic), "land": f(v, |r| r.land), "protected": f(v, |r| r.protected),
        "fuel": f(v, |r| r.fuel), "elec": f(v, |r| r.elec), "fossil": f(v, |r| r.fossil as f32), "shortage": f(v, |r| r.shortage),
        "hab": f(v, |r| r.hab), "slr": f(v, |r| r.slr), "temp_outlook": f(v, |r| r.temp_outlook), "coalition": f(v, |r| r.coalition),
        "water": f(v, |r| r.water), "income": f(v, |r| r.income)})).collect())
}

pub fn event_freq(rs: &[Res]) -> Value {
    let mut by: BTreeMap<String, Vec<f32>> = BTreeMap::new();
    for r in rs {
        for (y, e) in &r.events {
            by.entry(e.clone()).or_default().push(*y as f32);
        }
    }
    let mut v: Vec<(String, f64, f64)> = by.into_iter().map(|(k, y)| (k, r2(y.len() as f32 / rs.len() as f32), median(y))).collect();
    v.sort_by(|a, b| b.1.total_cmp(&a.1).then(a.2.total_cmp(&b.2)));
    json!(v)
}

pub fn show(r: &Res) {
    println!("== {} peak={:.2} ok={:?} allies={:?}", r.outcome, r.peak, r.first_ok, r.allies);
    for x in &r.rows {
        println!("{} T={:.2}/{:.2} ghg={:6.1} ext={:6.1} o={:6.1} pc={:5} {:?} f={:.0} e={:.0} fos={} sh={:.1} co={:.2} land={:.2}+{:.2}", x.year, x.temp, x.tgav, x.ghg, x.ext, x.outlook, x.pc, x.pc_parts, x.fuel, x.elec, x.fossil, x.shortage, x.coalition, x.land, x.protected);
    }
    println!("LOG {:?}", r.log);
    println!("MIX {:?}", r.mix);
    println!("EXT {:?} plant={} claimed={}", r.ext_by, r.rows.last().unwrap().plant, r.rows.last().unwrap().claimed);
}
