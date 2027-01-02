#![allow(clippy::all, dead_code)]
mod bot;
mod climate;
mod exp;
mod extra;
mod fit;
mod game;
mod inspect;
mod plans;
mod suite;
use suite::search as exp_search;

use climate::*;
use game::*;
use hes_engine::*;
use serde_json::json;

pub fn save(name: &str, v: &serde_json::Value) {
    std::fs::create_dir_all("../results").unwrap();
    std::fs::write(format!("../results/{name}"), serde_json::to_string(v).unwrap()).unwrap();
}

pub fn line(a: &serde_json::Value) {
    println!("{:28} win={} wy={} end={} T={} raw={} ghg={} ext={} o={} ok={}/{}/{} srm={} co={} sc={} {}",
        a["name"].as_str().unwrap(), a["win"], a["win_year"], a["end_year"], a["temp"], a["tgav"], a["ghg"], a["ext"], a["outlook"],
        a["ok_ghg"]["year"], a["ok_ext"]["year"], a["ok_temp"]["year"], a["srm"], a["coalition"], a["score"], a["outcomes"]);
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    // Watchdog so a stuck run cannot hang forever.
    std::thread::spawn(|| {
        std::thread::sleep(std::time::Duration::from_secs(3600));
        eprintln!("watchdog timeout");
        std::process::exit(2);
    });
    let mut base = State::default();
    if args.get(1).is_some_and(|a| a != "inspect" && a != "check") {
        strip(&mut base);
    }
    match args.get(1).map(|s| s.as_str()).unwrap_or("") {
        "inspect" => {
            save("initial.json", &inspect::initial(&base));
            save("projects.json", &json!(inspect::project_impacts(&base)));
            save("ev_transient.json", &inspect::ev_transient(&base));
        }
        "check" => {
            // Stripping display text must not change any trajectory.
            let em = Emulator::load();
            let mut slim = base.clone();
            strip(&mut slim);
            let mut ps = plans::archetypes();
            ps.push(plans::strong0());
            let t = std::time::Instant::now();
            let a = exp::many(&base, &em, &ps, 3, &Opts::default());
            let ta = t.elapsed().as_secs_f32();
            let t = std::time::Instant::now();
            let b = exp::many(&slim, &em, &ps, 3, &Opts::default());
            let tb = t.elapsed().as_secs_f32();
            let same = a.iter().flatten().zip(b.iter().flatten())
                .filter(|(x, y)| x.outcome == y.outcome && x.events == y.events && serde_json::to_string(&x.rows).unwrap() == serde_json::to_string(&y.rows).unwrap()).count();
            let v = json!({"identical": same, "of": ps.len() * 3, "secs_full": ta, "secs_stripped": tb});
            println!("{v}");
            save("check.json", &v);
        }
        "fit" => {
            let mut h = Hector::spawn();
            let e0 = hector_input(&base);
            let f = fit::fit(&mut h, e0, 400);
            println!("{f}");
            save("emulator_fit.json", &f);
            save("hector_curves.json", &fit::curves(&mut h, e0));
        }
        "dump" => {
            let mut ps = plans::archetypes();
            ps.push(plans::strong0());
            std::fs::write("../client/scratch/plans.json", serde_json::to_string_pretty(&ps).unwrap()).unwrap();
        }
        "try" => {
            let em = Emulator::load();
            let mut ps = plans::archetypes();
            ps.push(plans::strong0());
            if let Some(f) = args.get(3) {
                ps = serde_json::from_str(&std::fs::read_to_string(f).unwrap()).unwrap();
            }
            let t = std::time::Instant::now();
            let n = args.get(4).and_then(|a| a.parse().ok()).unwrap_or(12);
            let rs = exp::many(&base, &em, &ps, n, &Opts::default());
            println!("{:?}", t.elapsed());
            for (p, r) in ps.iter().zip(&rs) {
                line(&exp::agg(&p.name, r));
                if args.get(2).is_some_and(|a| a == "all" || *a == p.name) {
                    exp::show(&r[0]);
                    println!("{:?}", r[0].events);
                }
            }
        }
        "search" | "search_free" | "search_nosrm" => {
            let em = Emulator::load();
            let gens = args.get(2).and_then(|a| a.parse().ok()).unwrap_or(40);
            let start = if let Some(f) = args.get(3) { serde_json::from_str(&std::fs::read_to_string(f).unwrap()).unwrap() } else { plans::strong0() };
            let (mode, out, res) = match args[1].as_str() {
                "search_free" => ("free", "best_unrestricted.json", "search_free.json"),
                "search_nosrm" => ("nosrm", "best_nosrm.json", "search_nosrm.json"),
                _ => ("main", "best.json", "search.json"),
            };
            save(res, &exp_search(&base, &em, start, gens, mode, out));
        }
        "run" => {
            let n = args.get(2).and_then(|a| a.parse().ok()).unwrap_or(100);
            suite::run(&base, &Emulator::load(), n);
        }
        "validate" => {
            let n = args.get(2).and_then(|a| a.parse().ok()).unwrap_or(10);
            suite::validate(&base, &Emulator::load(), n);
        }
        "extra" => {
            let n = args.get(2).and_then(|a| a.parse().ok()).unwrap_or(50);
            save("extra.json", &extra::run(&base, &Emulator::load(), n));
        }
        _ => eprintln!("usage: hessim inspect|check|fit|try|search|search_nosrm|search_free|run|validate|extra"),
    }
}
