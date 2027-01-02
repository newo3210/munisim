//! Experiment suite: baseline, archetypes, ablations, timing, impulses, search and validation.
use crate::bot::*;
use crate::climate::*;
use crate::exp::*;
use crate::game::*;
use crate::plans::*;
use hes_engine::*;
use serde_json::{Value, json};
use std::sync::atomic::Ordering;

pub fn runs() -> usize {
    RUNS.load(Ordering::Relaxed)
}

fn save(name: &str, v: &Value) {
    crate::save(name, v);
}

fn with(p: &Plan, name: &str, f: impl FnOnce(&mut Plan)) -> Plan {
    let mut q = p.clone();
    q.name = name.into();
    f(&mut q);
    q
}

fn base_name(s: &str) -> &str {
    s.rsplit_once('@').map(|x| x.0).unwrap_or(s)
}

fn drop_all(p: &mut Plan, names: &[&str]) {
    p.projects.retain(|x| !names.contains(&base_name(x)));
    p.disabled.extend(v(names));
}

fn delay(p: &mut Plan, names: &[&str], y: usize) {
    for x in p.projects.iter_mut() {
        let b = base_name(x).to_string();
        if names.contains(&b.as_str()) {
            *x = format!("{b}@{y}");
        }
    }
}

fn front(p: &mut Plan, names: &[&str]) {
    p.projects.retain(|x| !names.contains(&base_name(x)));
    let mut n = v(names);
    n.append(&mut p.projects);
    p.projects = n;
}

fn eval(base: &State, em: &Emulator, ps: &[Plan], n: u64, o: &Opts) -> Vec<Value> {
    let rs = many(base, em, ps, n, o);
    ps.iter().zip(&rs).map(|(p, r)| {
        let a = agg(&p.name, r);
        crate::line(&a);
        a
    }).collect()
}

pub fn load_best() -> Plan {
    serde_json::from_str(&std::fs::read_to_string("best.json").expect("run `hessim search` first")).unwrap()
}

fn sandbox(seed: u64) -> Opts {
    Opts { seed, sandbox: true, ..Default::default() }
}

// ---------------- Search ----------------

const OPTIONAL: &[&str] = &[
    "Meatless Mondays", "Flexitarian", "Environmentalist Curriculum", "Co-Generation", "Cloud Brightening", "Champagne Socialism",
    "Carbon Capture and Sequestration", "Restrict Air Travel", "Ban Cars", "Long-Range Electric Aviation", "Regenerative Agriculture",
    "Next-Gen Solar PV", "Floating Wind Turbines", "Alternative Refrigerants", "Multistrata Agroforestry", "Reintroduce Apex Predators",
    "Ban High-Seas Fishing", "Phase Out Commercial Fishing", "Degrowth in Developed Regions", "Global Demilitarization", "Esperanto",
    "Ecosocialist Video Game", "Passive Building Mandate & Retrofit", "'Green' Container Ships", "Wooden Skyscrapers", "Biosphere 3",
    "Search for Extraterrestrial Life", "Abolish Prisons", "Rien Faire Comme une Bête", "Battery Storage Network", "Masculinity De-Tox",
    "Animal Liberationist Curriculum", "Marine Protected Areas", "Indigenous Sovereignty", REM, "Mass Electrification",
    "Continental Smart Grid", "High-Density Batteries", "Green Hydrogen", "Vegetarian Mandate", "Universal Family Planning",
    "Food Waste Campaign", "Sewage Treatment Plants", "Expand Recycling", "Electric-Arc Furnaces", "Fanonist Curriculum",
    "Ecofeminist Curriculum", "Feminist Science and Technology Studies", "Stakhanovite Shock Workers", "Expand Nature Preserves",
    "One-Child Policy", "Cap and Trade Program for Children", "Consumerist Curriculum", "Gadgets, Fast Fashion, and Endless TV",
    "Luxury for All", "Accelerationist Curriculum", "Remove Fetters on the Forces of Production!", "Eliminate Natural Predation",
    "Deep Sea Mining", "Crack Down on Crypto-Mining", "Ban Outdoor Cats", "Energy Conservation Campaign",
];

/// Policies the main search leaves out because they are coercive or exploit inert effects.
const EXCLUDED: &[&str] = &[
    "One-Child Policy", "Cap and Trade Program for Children", "Luxury for All", "Gadgets, Fast Fashion, and Endless TV",
    "Consumerist Curriculum", "Deep Sea Mining", "Stakhanovite Shock Workers", "Crack Down on Crypto-Mining", "Ban Outdoor Cats",
    "Energy Conservation Campaign", "Eliminate Natural Predation", "Accelerationist Curriculum", "Remove Fetters on the Forces of Production!",
];

fn mutate(p: &Plan, rng: &mut fastrand::Rng, pool: &[&str]) -> Plan {
    let mut q = p.clone();
    let k = 1 + rng.usize(0..3);
    for _ in 0..k {
        let len = q.projects.len();
        match rng.u32(0..20) {
            0..=3 => {
                let (a, b) = (rng.usize(0..len), rng.usize(0..len));
                let x = q.projects.remove(a);
                q.projects.insert(b, x);
            }
            4 | 5 => {
                let a = rng.usize(0..len);
                let x = q.projects.remove(a);
                q.projects.insert(rng.usize(0..5.min(len)), x);
            }
            6..=8 => {
                let c = pool[rng.usize(0..pool.len())];
                if let Some(i) = q.projects.iter().position(|x| base_name(x) == c) {
                    q.projects.remove(i);
                } else {
                    q.projects.insert(rng.usize(0..=len), c.into());
                }
            }
            9 | 10 => {
                let c = base_name(&q.projects[rng.usize(0..len)]).to_string();
                if let Some(i) = q.fast.iter().position(|x| *x == c) {
                    q.fast.remove(i);
                } else {
                    q.fast.push(c);
                }
            }
            11 => q.points = [1, 2, 3, 4, 6, 8][rng.usize(0..6)],
            12 => q.fast_points = [6, 8, 10, 12][rng.usize(0..4)],
            13 => match rng.u32(0..4) {
                0 => q.srm = !q.srm,
                1 => q.srm_max = rng.usize(0..4),
                2 => q.srm_start = [0, 2030, 2035, 2040][rng.usize(0..4)],
                _ => q.srm_ext = [30., 45., 60., 999.][rng.usize(0..4)],
            },
            14 => {
                let opts: [&[(&str, usize)]; 5] = [FUEL_GREEN, &[("Green Hydrogen", 12), ("Natural Gas", 20)], &[("Green Hydrogen", 16), ("Natural Gas", 20)],
                    &[("Green Hydrogen", 20), ("Natural Gas", 20)], FUEL_FOSSIL];
                q.mix[0] = crate::plans::m(opts[rng.usize(0..5)]);
            }
            15 => {
                let opts: [&[(&str, usize)]; 4] = [CROP_DENSE, CROP_GREEN, &[("Smallholder Farms", 20), ("Vertical Farming", 1), ("Organic Crop Ag", 20)],
                    &[("Vertical Farming", 20), ("Smallholder Farms", 20), ("Organic Crop Ag", 20)]];
                q.mix[2] = crate::plans::m(opts[rng.usize(0..4)]);
            }
            16 => {
                let s = [0, 2, 3][rng.usize(0..3)];
                q.sector_start[s] = [0, 2025, 2030, 2035][rng.usize(0..4)];
            }
            17 => {
                if rng.bool() {
                    q.grid_gate = [100., 150., 250., 350., 2000.][rng.usize(0..5)];
                } else {
                    q.gate_elec = rng.bool();
                }
            }
            18 => match rng.u32(0..5) {
                0 => q.coalition = !q.coalition,
                1 => q.top_up = !q.top_up,
                2 => q.remediate = rng.usize(0..4),
                3 => q.dac = [0, 3, 6, 20][rng.usize(0..4)],
                _ => q.reserve = [2, 5, 10, 20][rng.usize(0..4)],
            },
            _ => match rng.u32(0..4) {
                0 => q.mood_floor = [15., 22., 30., 40.][rng.usize(0..4)],
                1 => q.save_for_top = !q.save_for_top,
                2 => q.headroom = [0.9, 0.95, 1.0, 1.03, 1.05][rng.usize(0..5)],
                _ => q.ally = ["Utopian", "Authoritarian", "Accelerationist", ""][rng.usize(0..4)].into(),
            },
        }
    }
    q
}

fn avg(rs: &[Res]) -> f32 {
    rs.iter().map(score).sum::<f32>() / rs.len() as f32
}

/// (1+lambda) hill climbing on fixed seeds, then re-ranking on fresh seeds.
pub fn search(base: &State, em: &Emulator, mut start: Plan, gens: usize, mode: &str, out: &str) -> Value {
    let unrestricted = mode == "free";
    let no_srm = mode == "nosrm";
    let pool: Vec<&str> = OPTIONAL.iter().cloned().filter(|c| unrestricted || !EXCLUDED.contains(c)).collect();
    let mut rng = fastrand::Rng::with_seed(match mode { "free" => 99, "nosrm" => 7, _ => 42 });
    let o = Opts { seed: 10_000, ..Default::default() };
    let n = 20;
    let fix = |p: &mut Plan| {
        p.disabled = if unrestricted { vec![] } else { v(EXCLUDED) };
        if no_srm {
            p.srm = false;
            drop_all(p, &[SRM, "Cloud Brightening"]);
        }
    };
    fix(&mut start);
    let mut best = start.clone();
    let mut bs = avg(&many(base, em, &[best.clone()], n, &o)[0]);
    let mut hist = vec![json!([0, bs])];
    let mut elite = vec![best.clone()];
    for g in 1..=gens {
        let cands: Vec<Plan> = (0..9).map(|_| { let mut c = mutate(&best, &mut rng, &pool); fix(&mut c); c }).collect();
        let rs = many(base, em, &cands, n, &o);
        let (i, s) = rs.iter().map(|r| avg(r)).enumerate().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap();
        if s > bs {
            bs = s;
            best = cands[i].clone();
            elite.push(best.clone());
        }
        hist.push(json!([g, bs]));
        println!("gen {g} best {bs:.1} runs {}", runs());
    }
    let k = elite.len().saturating_sub(6);
    let mut fin: Vec<Plan> = elite[k..].to_vec();
    fin.push(start);
    let o2 = Opts { seed: 20_000, ..Default::default() };
    let rs = many(base, em, &fin, 100, &o2);
    let (i, _) = rs.iter().map(|r| avg(r)).enumerate().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap();
    let mut w = fin[i].clone();
    w.name = match mode { "free" => "fuerte_sin_limites", "nosrm" => "fuerte_sin_srm", _ => "fuerte" }.into();
    std::fs::write(out, serde_json::to_string_pretty(&w).unwrap()).unwrap();
    let a = agg(&w.name, &rs[i]);
    crate::line(&a);
    show(&rs[i][0]);
    json!({"generations": gens, "population": 9, "seeds": n, "history": hist, "rerank": a, "rerank_seeds": 100, "start": agg("start", rs.last().unwrap()), "runs": runs()})
}

// ---------------- Main suite ----------------

fn levers() -> Vec<(&'static str, Vec<&'static str>)> {
    vec![
        ("nada", vec![]),
        ("decrecimiento", vec!["degrowth"]),
        ("congelar_desarrollo", vec!["stopdev"]),
        ("desarrollo_rapido", vec!["fastdev"]),
        ("vegano", vec!["vegan"]),
        ("vegetariano", vec!["vegetarian"]),
        ("electrificar", vec!["electrify"]),
        ("temp_-0.5", vec!["temp=-0.5"]),
        ("temp_+0.5", vec!["temp=0.5"]),
        ("emisiones_-10", vec!["ghg=-10"]),
        ("emisiones_+10", vec!["ghg=10"]),
        ("animo_+10", vec!["outlook=10"]),
        ("animo_-10", vec!["outlook=-10"]),
        ("crec_pob_-35%", vec!["popgrowth=-0.35"]),
        ("proteger_30%", vec!["protect=0.3"]),
        ("extincion_declarada_-20", vec!["claimed_ext=-20"]),
        ("demanda_energia_-20%", vec!["elec_demand=-0.2", "fuel_demand=-0.2"]),
        ("industria_-20%", vec!["industry=-0.2"]),
        ("rinde_+20%", vec!["yield=0.2"]),
        ("demanda_vegetal_-20%", vec!["plant_demand=-0.2"]),
        ("demanda_animal_-20%", vec!["animal_demand=-0.2"]),
        ("aliado_fanonista", vec!["ally=Fanonist"]),
        ("aliado_consumista", vec!["ally=Consumerist"]),
    ]
}

fn at(rs: &[Res], y: usize) -> Value {
    let rows: Vec<&Row> = rs.iter().filter_map(|r| r.rows.iter().find(|x| x.year == y)).collect();
    if rows.is_empty() {
        return Value::Null;
    }
    let f = |g: fn(&Row) -> f32| r2(rows.iter().map(|r| g(r)).sum::<f32>() / rows.len() as f32);
    json!({"year": y, "n": rows.len(), "temp": f(|r| r.temp), "tgav": f(|r| r.tgav), "ghg": f(|r| r.ghg), "ext": f(|r| r.ext),
        "outlook": f(|r| r.outlook), "pc": f(|r| r.pc as f32), "pop": f(|r| r.pop), "lic": f(|r| r.lic), "land": f(|r| r.land),
        "energy": f(|r| r.fuel + r.elec), "shortage": f(|r| r.shortage), "income": f(|r| r.income), "hab": f(|r| r.hab),
        "temp_outlook": f(|r| r.temp_outlook), "claimed": f(|r| r.claimed), "water": f(|r| r.water), "slr": f(|r| r.slr)})
}

pub fn run(base: &State, em: &Emulator, n: u64) {
    let o = Opts { seed: 1000, ..Default::default() };
    let best = load_best();
    let mut counts = serde_json::Map::new();
    let mut mark = |k: &str| {
        counts.insert(k.into(), json!(runs()));
        println!("-- {k} done, runs {}", runs());
    };

    // 1. Baseline and archetypes.
    let mut ps = archetypes();
    ps.push(strong0());
    ps.push(best.clone());
    for f in ["best_nosrm.json", "best_unrestricted.json"] {
        if let Ok(s) = std::fs::read_to_string(f) {
            ps.push(serde_json::from_str(&s).unwrap());
        }
    }
    let rs = many(base, em, &ps, n, &o);
    let mut out = vec![];
    let mut ser = serde_json::Map::new();
    let mut evs = serde_json::Map::new();
    let mut sample = serde_json::Map::new();
    for (p, r) in ps.iter().zip(&rs) {
        let a = agg(&p.name, r);
        crate::line(&a);
        out.push(a);
        ser.insert(p.name.clone(), series(r));
        evs.insert(p.name.clone(), event_freq(r));
        let mut sorted: Vec<&Res> = r.iter().collect();
        sorted.sort_by(|a, b| score(a).total_cmp(&score(b)));
        let x = sorted[sorted.len() / 2];
        sample.insert(p.name.clone(), json!({"outcome": x.outcome, "rows": x.rows, "log": x.log, "mix": x.mix, "ext_by": x.ext_by, "allies": x.allies, "done": x.done}));
    }
    let mut done = serde_json::Map::new();
    for (p, r) in ps.iter().zip(&rs) {
        let mut by: std::collections::BTreeMap<String, Vec<usize>> = Default::default();
        for x in r {
            for (y, d) in &x.done {
                by.entry(d.clone()).or_default().push(*y);
            }
        }
        let mut v: Vec<(usize, f64, String)> = by.into_iter().map(|(k, mut y)| { y.sort(); (y[y.len() / 2], r2(y.len() as f32 / r.len() as f32), k) }).collect();
        v.sort_by(|a, b| a.0.cmp(&b.0));
        done.insert(p.name.clone(), json!(v));
    }
    save("completed.json", &Value::Object(done));
    save("archetypes.json", &json!(out));
    save("series.json", &Value::Object(ser));
    save("events.json", &Value::Object(evs));
    save("samples.json", &Value::Object(sample));
    save("plans.json", &json!(ps));
    mark("archetypes");

    // 2. Same archetypes with ouster and victory disabled, so all reach 2085.
    let m = (n / 2).max(10);
    let rs = many(base, em, &ps, m, &sandbox(1000));
    let mut out = vec![];
    let mut ser = serde_json::Map::new();
    for (p, r) in ps.iter().zip(&rs) {
        let mut a = agg(&p.name, r);
        a["at"] = json!(([2030, 2040, 2050, 2060, 2070, 2085].map(|y| at(r, y))));
        a["both_ok"] = json!(r.iter().filter(|x| x.rows.iter().any(|w| w.ghg <= 0. && w.ext <= 20. && w.temp <= 1.)).count());
        a["first_all_ok"] = json!(r.iter().filter_map(|x| x.rows.iter().find(|w| w.ghg <= 0. && w.ext <= 20. && w.temp <= 1.).map(|w| w.year)).collect::<Vec<_>>());
        crate::line(&a);
        out.push(a);
        if p.name == "idle" || p.name == "fuerte" {
            ser.insert(p.name.clone(), series(r));
        }
        if p.name == "idle" {
            save("events_idle_sandbox.json", &event_freq(r));
        }
    }
    save("sandbox.json", &json!({"agg": out, "series": ser}));
    mark("sandbox");

    // 3. Single levers injected in 2022 on the idle world, with and without events.
    let lp: Vec<Plan> = levers().into_iter().map(|(k, l)| with(&Plan::default(), k, |p| p.inject = l.iter().map(|x| (2022, x.to_string())).collect())).collect();
    let det = Opts { events: false, ..sandbox(1000) };
    let r_det = many(base, em, &lp, 1, &det);
    let r_ev = many(base, em, &lp, 20, &sandbox(1000));
    let r_real = many(base, em, &lp, 30, &o);
    let out: Vec<Value> = (0..lp.len()).map(|i| json!({"name": lp[i].name,
        "det": ([2030, 2050, 2085].map(|y| at(&r_det[i], y))), "det_cum": r2(r_det[i][0].cum),
        "ev": ([2030, 2050, 2085].map(|y| at(&r_ev[i], y))), "real": agg(&lp[i].name, &r_real[i])})).collect();
    save("levers.json", &json!(out));
    save("idle_det.json", &series(&r_det[0]));
    mark("levers");

    // 4. Every project injected alone in 2022, deterministic world, measured in 2050.
    let mut pp = vec![Plan::default()];
    for p in base.world.projects.iter() {
        pp.push(with(&Plan::default(), &p.name, |q| q.inject = vec![(2022, format!("project={}", p.name))]));
    }
    let r = many(base, em, &pp, 1, &Opts { max_year: 2050, ..det.clone() });
    let b = r[0][0].rows.last().unwrap().clone();
    let out: Vec<Value> = (1..pp.len()).map(|i| {
        let e = r[i][0].rows.last().unwrap();
        json!({"name": pp[i].name, "d_temp": ((e.temp - b.temp) * 1000.).round() / 1000., "d_ghg": r2(e.ghg - b.ghg), "d_ext": r2(e.ext - b.ext),
            "d_o": r2(e.outlook - b.outlook), "d_cum": r2(r[i][0].cum - r[0][0].cum), "d_sh": r2(e.shortage - b.shortage)})
    }).collect();
    save("projects_2050.json", &json!(out));
    mark("projects_2050");

    // 5. Leave-one-out on the strong plan.
    let groups: Vec<(&str, Vec<&str>)> = vec![
        ("sin_mandato_vegano", vec!["Vegan Mandate"]),
        ("sin_dieta", vec!["Vegan Mandate", "Vegetarian Mandate", "Meatless Mondays", "Flexitarian"]),
        ("sin_rinde_agro", YIELD.iter().chain(["Food Waste Campaign"].iter()).cloned().collect()),
        ("sin_reconcile", vec!["Reconcile Town and Country"]),
        ("sin_robotica", YIELD_TECH.to_vec()),
        ("sin_huertas_urbanas", vec!["Expand Public Transit", "Pedestrian and Bike-Friendly Cities"]),
        ("sin_planificacion_familiar", vec!["Universal Family Planning"]),
        ("sin_decrecimiento", vec!["Degrowth in Developed Regions"]),
        ("sin_electrificacion", vec!["Mass Electrification"]),
        ("sin_hidrogeno", vec!["Green Hydrogen"]),
        ("sin_dac", vec![DAC]),
        ("sin_sumideros", vec!["Marine Protected Areas", "Indigenous Sovereignty", "Reintroduce Apex Predators", REM]),
        ("sin_eficiencia", vec!["Expand Recycling", "Electric-Arc Furnaces", "Wooden Skyscrapers", "Passive Building Mandate & Retrofit", "'Green' Container Ships"]),
        ("sin_cogeneracion", vec!["Co-Generation"]),
        ("sin_alianzas", vec!["Ecofeminist Curriculum", "Feminist Science and Technology Studies", "Fanonist Curriculum"]),
        ("sin_esperanto", vec!["Ecosocialist Video Game", "Esperanto", "Global Demilitarization"]),
        ("sin_carne_cultivada", vec!["Cellular Meat"]),
    ];
    let mut ab = vec![with(&best, "referencia", |_| {})];
    for (k, g) in &groups {
        ab.push(with(&best, k, |p| drop_all(p, g)));
    }
    ab.push(with(&best, "sin_srm", |p| { p.srm = false; drop_all(p, &[SRM, "Cloud Brightening"]); }));
    ab.push(with(&best, "con_srm_libre", |p| { p.srm = true; p.srm_max = 5; p.srm_start = 0; p.srm_ext = 999.; }));
    ab.push(with(&best, "con_lujo", |p| { p.disabled.clear(); front(p, &["Consumerist Curriculum", "Gadgets, Fast Fashion, and Endless TV", "Luxury for All"]); }));
    ab.push(with(&best, "con_hijo_unico", |p| { p.disabled.clear(); front(p, &["Universal Family Planning", "One-Child Policy"]); }));
    ab.push(with(&best, "con_fusion_regalada", |p| { p.inject.push((2022, "unlock=Nuclear Fusion".into())); p.mix[1] = crate::plans::m(&[("Nuclear Fusion", 20)]); }));
    ab.push(with(&best, "con_decrecimiento", |p| front(p, &["Degrowth in Developed Regions"])));
    ab.push(with(&best, "con_dac", |p| { front(p, &[DAC]); p.dac = 20; }));
    ab.push(with(&best, "con_electrificacion", |p| { front(p, &["High-Density Batteries", "Continental Smart Grid", "Mass Electrification"]); p.gate_elec = true; }));
    ab.push(with(&best, "con_meatless_mondays", |p| front(p, &["Animal Liberationist Curriculum", "Meatless Mondays"])));
    ab.push(with(&best, "con_autos_electricos", |p| front(p, &["Electrify Road Vehicles"])));
    ab.push(with(&best, "sin_granjas_verticales", |p| p.mix[2] = crate::plans::m(CROP_GREEN)));
    ab.push(with(&best, "cultivo_industrial", |p| p.mix[2] = crate::plans::m(&[("Smallholder Farms", 20), ("Industrial Crop Ag", 20)])));
    ab.push(with(&best, "ganado_industrial", |p| p.mix[3] = vec![]));
    ab.push(with(&best, "red_nuclear", |p| p.mix[1] = crate::plans::m(ELEC_NUKE)));
    ab.push(with(&best, "red_solar", |p| p.mix[1] = crate::plans::m(&[("Solar PV", 20)])));
    ab.push(with(&best, "combustible_fosil", |p| p.mix[0] = crate::plans::m(FUEL_FOSSIL)));
    ab.push(with(&best, "mix_mitad_velocidad", |p| p.slots = 3));
    ab.push(with(&best, "mix_1_ficha", |p| p.slots = 1));
    ab.push(with(&best, "sin_coalicion", |p| p.coalition = false));
    ab.push(with(&best, "sin_animo", |p| p.mood = false));
    ab.push(with(&best, "puntos_1", |p| { p.points = 1; p.fast = vec![]; p.top_up = false; }));
    ab.push(with(&best, "puntos_12", |p| { p.points = 12; p.fast_points = 12; }));
    for a in ["", "Utopian", "Authoritarian", "Accelerationist"] {
        ab.push(with(&best, &format!("aliado_inicial_{}", if a.is_empty() { "ninguno" } else { a }), |p| p.ally = a.into()));
    }
    ab.push(with(&best, "exceso_sobre_limite", |p| p.headroom = 0.8));
    let out = eval(base, em, &ab, m, &o);
    save("ablations.json", &json!(out));
    mark("ablations");

    // 6. Rule variants.
    let vp = vec![Plan::default(), ps.iter().find(|p| p.name == "rewilding").unwrap().clone(), ps.iter().find(|p| p.name == "verde_moderada").unwrap().clone(), best.clone()];
    let mut vp = vp;
    vp.extend(ps.iter().filter(|p| p.name == "fuerte_sin_srm").cloned());
    let variants: Vec<(&str, Opts)> = vec![
        ("normal", o.clone()),
        ("sin_volcan", Opts { no_volcano: true, ..o.clone() }),
        ("sin_dialogos", Opts { skip_dialogue: true, ..o.clone() }),
        ("segunda_partida", Opts { runs_played: 1, ..o.clone() }),
        ("extincion_declarada_activa", Opts { fix_ext: true, ..o.clone() }),
        ("mejoras_gratis", Opts { free_upgrades: true, ..o.clone() }),
    ];
    let mut out = vec![];
    for (k, vo) in &variants {
        for mut a in eval(base, em, &vp, m, vo) {
            a["variant"] = json!(k);
            out.push(a);
        }
    }
    let noev = many(base, em, &ps, 5, &Opts { events: false, ..sandbox(1000) });
    for (p, r) in ps.iter().zip(&noev) {
        let mut a = agg(&p.name, r);
        a["variant"] = json!("sin_eventos_sandbox");
        a["first_all_ok"] = json!(r.iter().filter_map(|x| x.rows.iter().find(|w| w.ghg <= 0. && w.ext <= 20. && w.temp <= 1.).map(|w| w.year)).collect::<Vec<_>>());
        out.push(a);
    }
    save("variants.json", &json!(out));
    mark("variants");

    // 7. Timing.
    let mut tp = vec![];
    for y in [2022, 2025, 2030, 2035, 2040, 2045, 2050] {
        tp.push(with(&best, &format!("todo_{y}"), |p| { p.start = y; p.mix_start = y; }));
    }
    for y in [2022, 2030, 2040, 2050, 2060] {
        tp.push(with(&best, &format!("dieta_{y}"), |p| delay(p, &["Vegan Mandate", "Vegetarian Mandate"], y)));
        tp.push(with(&best, &format!("red_{y}"), |p| p.sector_start[1] = y));
        tp.push(with(&best, &format!("cultivos_{y}"), |p| p.sector_start[2] = y));
        tp.push(with(&best, &format!("srm_{y}"), |p| { p.srm = true; p.srm_max = 1; p.srm_start = y; p.srm_ext = 999.; }));
    }
    let mut out = eval(base, em, &tp, m, &o);
    let rs = many(base, em, &tp[..7], 15, &sandbox(1000));
    for (i, r) in rs.iter().enumerate() {
        out[i]["sandbox"] = json!({"peak": r2(r.iter().map(|x| x.peak).sum::<f32>() / r.len() as f32), "cum": r2(r.iter().map(|x| x.cum).sum::<f32>() / r.len() as f32), "at": ([2050, 2085].map(|y| at(r, y)))});
    }
    let mut ip = vec![];
    for l in ["degrowth", "vegan", "ghg=-10", "popgrowth=-0.35", "temp=-0.5"] {
        for y in [2022, 2030, 2040, 2050, 2060] {
            ip.push(with(&Plan::default(), &format!("{l}@{y}"), |p| p.inject = vec![(y, l.into())]));
        }
    }
    let rs = many(base, em, &ip, 1, &det);
    let inj: Vec<Value> = ip.iter().zip(&rs).map(|(p, r)| json!({"name": p.name, "cum": r2(r[0].cum), "at": ([2050, 2085].map(|y| at(r, y)))})).collect();
    save("timing.json", &json!({"plan": out, "injected": inj}));
    mark("timing");

    // 8. Impulses on the deterministic idle world.
    let imps: Vec<(&str, Vec<(usize, &str)>)> = vec![
        ("base", vec![]),
        ("animo_-10", vec![(2030, "outlook=-10")]),
        ("veto_vegano_regional", vec![(2030, "vegan_shock")]),
        ("temp_+0.5_5a", vec![(2030, "temp=0.5"), (2035, "temp=-0.5")]),
        ("temp_-0.5_5a", vec![(2030, "temp=-0.5"), (2035, "temp=0.5")]),
        ("emisiones_+20_5a", vec![(2030, "ghg=20"), (2035, "ghg=-20")]),
        ("emisiones_-20_5a", vec![(2030, "ghg=-20"), (2035, "ghg=20")]),
        ("rinde_-20%_5a", vec![(2030, "yield=-0.2"), (2035, "yield=0.2")]),
        ("proteger_40%_5a", vec![(2030, "protect=0.4"), (2035, "protect=-0.4")]),
    ];
    let ip: Vec<Plan> = imps.iter().map(|(k, l)| with(&Plan::default(), k, |p| p.inject = l.iter().map(|(y, x)| (*y, x.to_string())).collect())).collect();
    let rs = many(base, em, &ip, 1, &det);
    let out: serde_json::Map<String, Value> = ip.iter().zip(&rs).map(|(p, r)| (p.name.clone(), json!(r[0].rows.iter().map(|w| json!([w.year, r2(w.temp), r2(w.ghg), r2(w.ext), r2(w.outlook), w.pc, r2(w.shortage), w.pc_parts])).collect::<Vec<_>>()))).collect();
    save("impulses.json", &Value::Object(out));
    mark("impulses");

    // 9. Regional trajectories.
    save("regions.json", &regions(base, em));
    mark("regions");
    save("counts.json", &Value::Object(counts));
}

struct Probe {
    inner: Player,
    snaps: Vec<Value>,
}
impl Bot for Probe {
    fn plan(&mut self, g: &mut Game) {
        self.inner.plan(g);
        let y = g.s.world.year;
        if [2022, 2040, 2060, 2080].contains(&y) {
            let regs: Vec<Value> = g.s.world.regions.iter().map(|r| json!([r.name, r2(r.population / 1e6), r.income.to_string(), r2(r.development), r2(r.outlook), r2(r.habitability()), r2(r.temp_hi), r2(r.lic_population(&g.s.world.materials_by_income) / 1e9)])).collect();
            let npcs: Vec<Value> = g.s.npcs.iter().filter(|n| !n.locked).map(|n| json!([n.name, r2(n.relationship), r2(n.seats * 100.)])).collect();
            self.snaps.push(json!({"year": y, "regions": regs, "npcs": npcs}));
        }
    }
    fn choose(&mut self, s: &State, e: &str, r: &[hes_engine::flavor::Response]) -> usize {
        self.inner.choose(s, e, r)
    }
}

fn regions(base: &State, em: &Emulator) -> Value {
    let mut out = serde_json::Map::new();
    let det = Opts { events: false, ..sandbox(0) };
    let cases = vec![
        ("idle", Plan::default(), det.clone()),
        ("degrowth", with(&Plan::default(), "d", |p| p.inject = vec![(2022, "degrowth".into())]), det.clone()),
        ("fastdev", with(&Plan::default(), "f", |p| p.inject = vec![(2022, "fastdev".into())]), det.clone()),
        ("fuerte", load_best(), sandbox(1000)),
    ];
    for (k, p, o) in cases {
        let mut g = Game::new(base, o);
        let mut b = Probe { inner: Player::new(p), snaps: vec![] };
        g.run(&mut b, &mut Climate::Emu(em, EmuState::default()));
        RUNS.fetch_add(1, Ordering::Relaxed);
        out.insert(k.into(), json!(b.snaps));
    }
    // Global warming at which each region loses all habitability.
    let mut w = base.world.clone();
    let mut lim = vec![Value::Null; w.regions.len()];
    for i in 0..80 {
        let t = 1. + i as f32 * 0.1;
        w.update_climate(t);
        for (j, r) in w.regions.iter().enumerate() {
            if lim[j].is_null() && r.habitability() <= 0. {
                lim[j] = json!(r2(t));
            }
        }
    }
    out.insert("hab_zero_at".into(), json!(base.world.regions.iter().zip(lim).map(|(r, l)| json!([r.name, l])).collect::<Vec<_>>()));
    Value::Object(out)
}

// ---------------- Validation against real Hector ----------------

pub fn validate(base: &State, em: &Emulator, n: u64) {
    let mut h = Hector::spawn();
    let best = load_best();
    let arch = archetypes();
    let pick = |k: &str| arch.iter().find(|p| p.name == k).unwrap().clone();
    let mut cases = vec![
        (Plan::default(), Opts::default(), 3),
        (Plan::default(), Opts { events: false, ..sandbox(0) }, 1),
        (pick("verde_moderada"), Opts::default(), 3),
        (pick("decrecimiento"), Opts::default(), 2),
        (best.clone(), Opts::default(), n),
    ];
    if let Ok(s) = std::fs::read_to_string("best_nosrm.json") {
        cases.push((serde_json::from_str(&s).unwrap(), Opts::default(), (n / 2).max(1)));
    }
    let mut out = vec![];
    let (mut se, mut cnt, mut mx) = (0f64, 0, 0f64);
    for (p, o, k) in cases {
        let (mut real, mut emu) = (vec![], vec![]);
        let mut cmx = 0f64;
        for s in 0..k {
            let oo = Opts { seed: 1000 + s, ..o.clone() };
            let t = std::time::Instant::now();
            let r = run_one(base, &p, oo.clone(), &mut Climate::Real(&mut h, false));
            println!("{} seed {s}: {} {} in {:?}", p.name, r.outcome, r.rows.last().unwrap().year, t.elapsed());
            if let Some(tr) = h.batch(&r.traj) {
                let mut st = EmuState::default();
                for (e, tv) in r.traj.iter().zip(tr) {
                    let d = em.step(&mut st, *e) - tv;
                    se += d * d;
                    mx = mx.max(d.abs());
                    cmx = cmx.max(d.abs());
                    cnt += 1;
                }
            }
            real.push(r);
            emu.push(run_one(base, &p, oo, &mut Climate::Emu(em, EmuState::default())));
        }
        let a = agg(&p.name, &real);
        let b = agg(&p.name, &emu);
        crate::line(&a);
        crate::line(&b);
        out.push(json!({"name": p.name, "sandbox": o.sandbox, "real": a, "emu": b, "max_abs": cmx, "failed": real.iter().filter(|r| r.failed).count(),
            "first_rows": real[0].rows.iter().take(3).collect::<Vec<_>>(),
            "real_series": real[0].rows.iter().map(|w| json!([w.year, r2(w.tgav), r2(w.ghg), r2(w.ext), w.pc])).collect::<Vec<_>>()}));
    }
    save("validation.json", &json!({"cases": out, "rmse": (se / cnt.max(1) as f64).sqrt(), "max_abs": mx, "points": cnt, "runs": runs()}));
}
