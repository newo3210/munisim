//! Follow-up probes: the late production collapse, win-year spread and a few extra ablations.
use crate::bot::*;
use crate::climate::*;
use crate::exp::*;
use crate::game::*;
use crate::plans::*;
use crate::suite::{load_best, runs};
use hes_engine::*;
use serde_json::{Value, json};
use std::collections::BTreeMap;

struct Trace {
    rows: Vec<Value>,
}
impl Bot for Trace {
    fn plan(&mut self, _g: &mut Game) {}
    fn after_year(&mut self, g: &mut Game) {
        let s = &g.s;
        let m = s.produced.total() / s.output_demand.total();
        let land = s.world.starting_resources.land;
        self.rows.push(json!([s.world.year, r2(m.fuel), r2(m.electricity), r2(m.plant_calories), r2(m.animal_calories),
            r2(s.shortages_outlook), r2(s.world.extinction_rate), r2(s.resources.required.land / s.resources.available.land),
            r2(s.resources.consumed.land / land), r2(s.feedstocks.available.oil / s.world.feedstock_reserves.oil),
            r2(s.feedstocks.available.soil / s.world.feedstock_reserves.soil)]));
    }
}

fn met(s: &State) -> Value {
    let m = s.produced.total() / s.output_demand.total();
    json!([r2(m.fuel), r2(m.electricity), r2(m.plant_calories), r2(m.animal_calories)])
}

fn with(p: &Plan, name: &str, f: impl FnOnce(&mut Plan)) -> Plan {
    let mut q = p.clone();
    q.name = name.into();
    f(&mut q);
    q
}

fn drop_all(p: &mut Plan, names: &[&str]) {
    p.projects.retain(|x| !names.contains(&x.as_str()));
    p.disabled.extend(v(names));
}

fn front(p: &mut Plan, names: &[&str]) {
    p.projects.retain(|x| !names.contains(&x.as_str()));
    let mut n = v(names);
    n.append(&mut p.projects);
    p.projects = n;
}

fn eval(base: &State, em: &Emulator, ps: &[Plan], n: u64, o: &Opts) -> Value {
    let rs = many(base, em, ps, n, o);
    json!(ps.iter().zip(&rs).map(|(p, r)| {
        let a = agg(&p.name, r);
        crate::line(&a);
        a
    }).collect::<Vec<_>>())
}

pub fn run(base: &State, em: &Emulator, n: u64) -> Value {
    let det = Opts { events: false, sandbox: true, ..Default::default() };
    let o = Opts { seed: 1000, ..Default::default() };

    // Yearly met ratios in the idle world.
    let mut g = Game::new(base, det.clone());
    let mut t = Trace { rows: vec![] };
    g.run(&mut t, &mut Climate::Emu(em, EmuState::default()));
    RUNS.fetch_add(1, std::sync::atomic::Ordering::Relaxed);

    // Which resource causes the collapse: refill one at a time on the 2085 state.
    let end = g.s.clone();
    let mut probe = serde_json::Map::new();
    let mut try_fix = |k: &str, f: &dyn Fn(&mut State)| {
        let mut s = end.clone();
        f(&mut s);
        for _ in 0..3 {
            crate::inspect::refresh(&mut s);
        }
        probe.insert(k.into(), met(&s));
    };
    try_fix("none", &|_| {});
    try_fix("land+10%", &|s| s.protected_land -= 0.1);
    try_fix("water x2", &|s| s.resources.available.water *= 2.);
    try_fix("oil refill", &|s| s.feedstocks.available.oil = s.world.feedstock_reserves.oil);
    try_fix("soil x10", &|s| s.feedstocks.available.soil *= 10.);
    try_fix("other feedstock", &|s| s.feedstocks.available.other = 1e20);
    try_fix("energy x10", &|s| { s.resources.available.fuel *= 10.; s.resources.available.electricity *= 10.; });
    try_fix("idle processes use nothing", &|s| for p in s.world.processes.iter_mut() { if p.mix_share == 0 { p.resources = ResourceMap::default(); p.feedstock.1 = 0.; } });
    try_fix("no biofuels", &|s| for p in s.world.processes.iter_mut() {
        if p.name == "Biofuels" { p.mix_share = 0; }
        if p.name == "Natural Gas" { p.mix_share += 3; }
    });

    // Land sweep on the initial state.
    let mut sweep = vec![];
    for i in 0..=12 {
        let mut s = base.clone();
        let used = s.resources.required.land / s.world.starting_resources.land;
        let slack = 0.06 - i as f32 * 0.01;
        s.protected_land = 1. - used * (1. + slack);
        for _ in 0..3 {
            crate::inspect::refresh(&mut s);
        }
        sweep.push(json!([r2(slack), met(&s), r2(crate::inspect::ext_now(&s)), r2(s.emissions.as_gtco2eq())]));
    }

    // Win-year distribution and what fails when the game keeps running.
    let best = load_best();
    let nosrm: Plan = serde_json::from_str(&std::fs::read_to_string("best_nosrm.json").unwrap()).unwrap();
    let ps = vec![best.clone(), nosrm.clone()];
    let rs = many(base, em, &ps, n * 2, &o);
    let mut dist = serde_json::Map::new();
    for (p, r) in ps.iter().zip(&rs) {
        let mut d: BTreeMap<String, usize> = BTreeMap::new();
        for x in r {
            let k = if x.outcome == "win" { x.rows.last().unwrap().year.to_string() } else { x.outcome.clone() };
            *d.entry(k).or_default() += 1;
        }
        dist.insert(p.name.clone(), json!(d));
    }
    let sb = Opts { seed: 1000, sandbox: true, ..Default::default() };
    let rs = many(base, em, &ps, n, &sb);
    let mut after = serde_json::Map::new();
    for (p, r) in ps.iter().zip(&rs) {
        let fails: Vec<&Res> = r.iter().filter(|x| x.outcome != "win").collect();
        let cnt = |f: &dyn Fn(&Row) -> bool| fails.iter().filter(|x| f(x.rows.last().unwrap())).count();
        let mut ev: BTreeMap<String, usize> = BTreeMap::new();
        for x in &fails {
            for (_, e) in &x.events {
                *ev.entry(e.clone()).or_default() += 1;
            }
        }
        let mut all: BTreeMap<String, usize> = BTreeMap::new();
        for x in r {
            for (_, e) in &x.events {
                *all.entry(e.clone()).or_default() += 1;
            }
        }
        let mut gap: Vec<(String, usize, usize)> = ev.iter().map(|(k, c)| (k.clone(), *c, all[k])).collect();
        gap.sort_by(|a, b| {
            let f = |x: &(String, usize, usize)| x.1 as f32 / fails.len().max(1) as f32 - x.2 as f32 / r.len() as f32;
            f(b).total_cmp(&f(a))
        });
        gap.truncate(6);
        after.insert(p.name.clone(), json!({"n": r.len(), "fail": fails.len(), "ghg": cnt(&|w| w.ghg > 0.), "ext": cnt(&|w| w.ext > 20.),
            "temp": cnt(&|w| w.temp > 1.), "events_fail_vs_all": gap}));
    }

    // Extra ablations on the strong plan.
    let ab = vec![
        with(&best, "referencia", |_| {}),
        with(&best, "sin_carne_con_flexitarian", |p| { drop_all(p, &["Cellular Meat"]); front(p, &["Environmentalist Curriculum", "Flexitarian"]); }),
        with(&best, "sin_carne_con_meatless", |p| { drop_all(p, &["Cellular Meat"]); front(p, &["Animal Liberationist Curriculum", "Meatless Mondays"]); }),
        with(&best, "con_vegetariano_antes", |p| { let i = p.projects.iter().position(|x| x == "Vegan Mandate").unwrap(); p.projects.insert(i, "Vegetarian Mandate".into()); }),
        with(&best, "solo_vegetariano", |p| { for x in p.projects.iter_mut() { if x == "Vegan Mandate" { *x = "Vegetarian Mandate".into(); } } }),
        with(&best, "electrificar_sin_esperar", |p| p.gate_elec = false),
        with(&best, "sin_esperar_red_limpia", |p| { p.gate_elec = false; p.grid_gate = 5000.; }),
        with(&best, "con_cogeneracion", |p| front(p, &["Co-Generation"])),
        with(&best, "con_ccs", |p| front(p, &["Carbon Capture and Sequestration"])),
        with(&best, "con_reservas", |p| { front(p, &["Expand Nature Preserves"]); p.land_cap = 2.; }),
        with(&best, "srm_solo_nivel_base", |p| p.srm_max = 0),
        with(&best, "sin_top_up", |p| p.top_up = false),
        with(&best, "sin_food_waste", |p| drop_all(p, &["Food Waste Campaign"])),
        with(&best, "sin_biochar", |p| drop_all(p, &["Biochar"])),
        with(&best, "sin_remediate", |p| drop_all(p, &[REM])),
        with(&best, "sin_reciclar", |p| drop_all(p, &["Expand Recycling"])),
        with(&best, "solo_nucleo", |p| {
            let keep = ["Utopian Curriculum", "Animal Liberationist Curriculum", "Cellular Meat", "Universal Family Planning", "Vegan Mandate",
                "Reconcile Town and Country", "Compost", "Biochar", "Sewage Treatment Plants", "Food Waste Campaign", "Expand Recycling",
                "High-Density Batteries", "Continental Smart Grid", "Mass Electrification", "Green Hydrogen", "Electric-Arc Furnaces", DAC,
                "Indigenous Sovereignty", "Reintroduce Apex Predators", "Marine Protected Areas", REM];
            p.projects.retain(|x| keep.contains(&x.as_str()));
        }),
    ];
    let extra_ab = eval(base, em, &ab, n, &o);

    // Same core questions on the plan without geoengineering.
    let nb = vec![
        with(&nosrm, "referencia", |_| {}),
        with(&nosrm, "sin_dac", |p| drop_all(p, &[DAC])),
        with(&nosrm, "sin_sumideros", |p| drop_all(p, &["Marine Protected Areas", "Indigenous Sovereignty", "Reintroduce Apex Predators", REM])),
        with(&nosrm, "sin_electrificacion", |p| drop_all(p, &["Mass Electrification"])),
        with(&nosrm, "sin_hidrogeno", |p| drop_all(p, &["Green Hydrogen"])),
        with(&nosrm, "sin_eficiencia", |p| drop_all(p, &["Expand Recycling", "Electric-Arc Furnaces", "Wooden Skyscrapers", "Passive Building Mandate & Retrofit", "'Green' Container Ships"])),
        with(&nosrm, "sin_planificacion_familiar", |p| drop_all(p, &["Universal Family Planning"])),
        with(&nosrm, "sin_granjas_verticales", |p| p.mix[2] = m(CROP_GREEN)),
        with(&nosrm, "con_decrecimiento", |p| front(p, &["Degrowth in Developed Regions"])),
        with(&nosrm, "con_cogeneracion", |p| front(p, &["Co-Generation"])),
        with(&nosrm, "con_fusion_regalada", |p| { p.inject.push((2022, "unlock=Nuclear Fusion".into())); p.mix[1] = m(&[("Nuclear Fusion", 20)]); }),
        with(&nosrm, "todo_2025", |p| { p.start = 2025; p.mix_start = 2025; }),
        with(&nosrm, "todo_2030", |p| { p.start = 2030; p.mix_start = 2030; }),
    ];
    let nosrm_ab = eval(base, em, &nb, n, &o);

    // Delayed start with the political cushion granted up front.
    let tb: Vec<Plan> = [2025usize, 2030, 2035, 2040, 2050].iter().map(|&y| with(&best, &format!("todo_{y}_con_colchon"), |p| {
        p.start = y;
        p.mix_start = y;
        p.inject = vec![(2022, "pc=400".into()), (2022, "outlook=40".into())];
    })).collect();
    let cushion = eval(base, em, &tb, n, &o);

    // Recovery of regional mood when the climate holds still.
    let mut s = base.clone();
    s.apply_effects(&[Effect::DemandOutlookChange(Output::AnimalCalories, -1.)], None);
    let mut rec = vec![json!([0, r2(s.world.regions.outlook())])];
    for y in 1..=45 {
        s.step_year(1.1);
        if y % 10 == 0 || y == 5 || y == 45 {
            rec.push(json!([y, r2(s.world.regions.outlook())]));
        }
    }

    json!({"runs": runs(), "collapse_cols": ["year", "fuel", "elec", "plant", "animal", "shortage", "ext", "land_required/available", "land_used/total", "oil_left", "soil_left"],
        "collapse_trace": t.rows, "collapse_probe": probe, "land_sweep": sweep, "win_years": dist,
        "after_win": after, "regional_recovery": rec, "extra_ablations": extra_ab, "nosrm_ablations": nosrm_ab, "delay_with_cushion": cushion})
}
