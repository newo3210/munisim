//! Static measurements on the initial state and one-shot project impacts.
use crate::game::*;
use hes_engine::*;
use serde_json::{Value, json};

pub fn refresh(s: &mut State) {
    let id = s.world.processes.first().id;
    s.change_process_mix_share(&id, 0);
}

/// Recompute extinction without advancing the world.
pub fn ext_now(s: &State) -> f32 {
    let mut w = s.world.clone();
    w.update_extinction_rate(&s.produced.by_process);
    w.extinction_rate
}

pub fn shortage_now(s: &State) -> f32 {
    let m = s.produced.total() / s.output_demand.total();
    (60. - (m.fuel + m.electricity + m.animal_calories + m.plant_calories) * 15.).max(0.)
}

pub fn initial(s: &State) -> Value {
    let d = s.output_demand.total();
    let land = s.world.starting_resources.land;
    let lic = s.world.lic_population();
    let procs: Vec<Value> = s.world.processes.iter().map(|p| {
        let amt = *s.produced.by_process.get(&p.id).unwrap_or(&0.);
        let full = d[p.output];
        let r = p.adj_resources();
        json!({"name": p.name, "sector": format!("{:?}", p.output), "share": p.mix_share * 5, "locked": p.locked,
            "max_share": s.process_max_share(&p.id) * 5,
            "ghg_now": p.adj_byproducts().gtco2eq() * amt, "ext_now": p.extinction_rate(land) * amt,
            "land_now": r.land * amt / land,
            "ghg_full": p.adj_byproducts().gtco2eq() * full, "ext_full": p.extinction_rate(land) * full,
            "land_full": r.land * full / land, "water_full": r.water * full / s.resources.available.water,
            "elec_full_pwh": r.electricity * full / 1e12, "fuel_full_pwh": r.fuel * full / 1e12,
            "g_per_unit": p.adj_byproducts().co2eq()})
    }).collect();
    let inds: Vec<Value> = s.world.industries.iter().map(|i| {
        json!({"name": i.name, "fuel_pwh": i.total_demand_for_resource(lic, Resource::Fuel) / 1e12,
            "elec_pwh": i.total_demand_for_resource(lic, Resource::Electricity) / 1e12,
            "ghg": i.total_byproducts(lic).gtco2eq()})
    }).collect();
    let regs: Vec<Value> = s.world.regions.iter().map(|r| {
        json!({"name": r.name, "pop_m": r.population / 1e6, "income": r.income.to_string(), "dev": r.development,
            "lic_m": r.lic_population(&s.world.materials_by_income) / 1e6, "temp_hi": r.temp_hi, "hab": r.habitability()})
    }).collect();
    let fs: Vec<Value> = [Feedstock::Oil, Feedstock::Coal, Feedstock::NaturalGas, Feedstock::Uranium].iter()
        .map(|f| json!({"f": format!("{f:?}"), "years": s.feedstocks.until_exhaustion(*f).min(1e6)})).collect();
    let costs: Vec<Value> = s.world.projects.iter().filter(|p| matches!(p.base_cost, Cost::Dynamic(..)) || p.required_majority > 0.)
        .map(|p| json!({"name": p.name, "cost": p.cost, "needs_majority": p.required_majority > 0., "locked": p.locked})).collect();
    let growth: Vec<Vec<f32>> = [2022., 2050., 2080.].iter().map(|y| s.world.income_pop_coefs.iter()
        .map(|c| c[0] + c[1] * y + c[2] * y.powf(2.) + c[3] * y.powf(3.)).collect()).collect();
    let table: Vec<Value> = [5usize, 10, 15, 20, 25, 30].iter().map(|&c| {
        json!({"cost": c, "years": ([1usize, 2, 3, 4, 6, 8, 12].iter().map(|&p| real_years(p, c, 0.)).collect::<Vec<_>>())})
    }).collect();
    let npcs: Vec<Value> = s.npcs.iter().map(|n| json!({"name": n.name, "rel": n.relationship, "support": n.support, "locked": n.locked,
        "supports": s.world.projects.iter().filter(|p| p.supporters.contains(&n.id)).count(),
        "opposes": s.world.projects.iter().filter(|p| p.opposers.contains(&n.id)).count()})).collect();
    json!({"row": row(s, s.world.temperature), "hector": hector_input(s), "plant": d.plant_calories / 1e15,
        "ext_climate": s.world.tgav_extinction_rate() + s.world.slr_extinction_rate(),
        "processes": procs, "industries": inds, "regions": regs, "feedstocks": fs, "costs": costs,
        "growth_2022_2050_2080": growth, "points_table": table, "npcs": npcs,
        "vegan_outlook": mean_demand_outlook_change(-1., &Output::AnimalCalories, s),
        "veg_outlook": mean_demand_outlook_change(-0.5, &Output::AnimalCalories, s),
        "quota_outlook": mean_demand_outlook_change(-1., &Output::Electricity, s),
        "air_outlook": mean_income_outlook_change(-1., s)})
}

/// Expected immediate impact of each project on the given state.
pub fn project_impacts(s: &State) -> Vec<Value> {
    let mut b = s.clone();
    refresh(&mut b);
    let (g0, e0, o0) = (b.emissions.as_gtco2eq(), ext_now(&b), b.world.outlook());
    let d0 = b.output_demand.total();
    let mut out = vec![];
    for p in s.world.projects.iter() {
        // Probability of each outcome.
        let mut left = 1.0f32;
        let mut pr = vec![0f32; p.outcomes.len()];
        for (i, o) in p.outcomes.iter().enumerate() {
            if let Some(l) = o.probability.eval(s, None) {
                pr[i] = left * l.p();
                left -= pr[i];
            }
        }
        pr[0] += left;
        let (mut dg, mut de, mut dout, mut dt, mut claimed, mut dpc, mut drp, mut den) = (0., 0., 0., 0., 0., 0., 0., 0.);
        for (i, o) in p.outcomes.iter().enumerate() {
            if pr[i] == 0. {
                continue;
            }
            let mut t = b.clone();
            let effs: Vec<Effect> = o.effects.iter().chain(p.effects.iter()).cloned().collect();
            t.apply_effects(&effs, None);
            refresh(&mut t);
            let w = pr[i];
            dg += w * (t.emissions.as_gtco2eq() - g0);
            de += w * (ext_now(&t) - e0);
            dout += w * (t.world.outlook() - o0);
            dt += w * (t.world.temperature_modifier - b.world.temperature_modifier);
            claimed -= w * (t.byproducts.modifier.biodiversity - b.byproducts.modifier.biodiversity);
            dpc += w * (t.political_capital - b.political_capital) as f32;
            drp += w * (t.research_points - b.research_points) as f32;
            den += w * (t.output_demand.total().energy() - d0.energy()) / 1e12;
        }
        out.push(json!({"name": p.name, "kind": p.kind.to_string(), "group": p.group.to_string(), "cost": p.cost,
            "locked": p.locked, "majority": p.required_majority > 0., "gradual": p.gradual, "upgrades": p.upgrades.len(),
            "d_ghg": dg, "d_ext": de, "claimed_ext": claimed, "d_outlook": dout, "d_temp": dt, "d_pc": dpc, "d_rp": drp, "d_energy": den}));
    }
    out
}

/// Transient of Electrify Road Vehicles while under construction.
pub fn ev_transient(s: &State) -> Value {
    let mut t = s.clone();
    let id = t.world.projects.iter().find(|p| p.name == "Electrify Road Vehicles").unwrap().id;
    t.set_project_points(&id, 1);
    t.start_project(&id);
    let mut v = vec![];
    for _ in 0..22 {
        t.step_year(1.4);
        let d = t.output_demand.total();
        v.push(json!([t.world.year, (d.electricity / 1e11).round() / 10., (d.fuel / 1e11).round() / 10., (t.emissions.as_gtco2eq() * 10.).round() / 10.]));
    }
    json!(v)
}
