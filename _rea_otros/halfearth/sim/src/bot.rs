//! Plan-driven player: an ordered project list plus target production mixes.
use crate::game::*;
use hes_engine::flavor::Response;
use hes_engine::*;
use serde::{Deserialize, Serialize};

#[derive(Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct Plan {
    pub name: String,
    /// Projects in priority order. "Name@2040" waits until that year.
    pub projects: Vec<String>,
    /// Target mix per sector in priority order: (process, max slots). The last entry absorbs the rest.
    pub mix: Vec<Vec<(String, usize)>>,
    pub points: usize,
    pub fast_points: usize,
    pub fast: Vec<String>,
    pub reserve: isize,
    pub save_for_top: bool,
    pub start: usize,
    pub mix_start: usize,
    pub slots: usize,
    pub srm: bool,
    pub srm_target: f32,
    pub srm_start: usize,
    pub dac: usize,
    pub dac_start: usize,
    pub remediate: usize,
    pub ally: String,
    pub mood: bool,
    pub mood_floor: f32,
    pub coalition: bool,
    pub top_up: bool,
    pub disabled: Vec<String>,
    pub inject: Vec<(usize, String)>,
    /// Per-sector delay for mix changes.
    pub sector_start: [usize; 4],
    /// Demand headroom kept when filling a capped process.
    pub headroom: f32,
    /// Grid intensity (g/kWh) below which electrification and DAC start.
    pub grid_gate: f32,
    /// Gate Mass Electrification on a clean grid.
    pub gate_elec: bool,
    /// Highest SRM level allowed.
    pub srm_max: usize,
    /// Land protection projects wait until used + protected stays under this.
    pub land_cap: f32,
    /// Spend leftover free research points.
    pub use_rp: bool,
    /// Hold back power-hungry food processes until the grid is clean and meat demand is low.
    pub smart: bool,
    /// Start SRM only once extinction is below this.
    pub srm_ext: f32,
}

impl Default for Plan {
    fn default() -> Self {
        Plan {
            name: "idle".into(), projects: vec![], mix: vec![vec![]; 4], points: 3, fast_points: 8, fast: vec![],
            reserve: 10, save_for_top: false, start: 0, mix_start: 0, slots: 5, srm: false, srm_target: 0.95,
            srm_start: 0, dac: 0, dac_start: 0, remediate: 0, ally: String::new(), mood: false, mood_floor: 22.,
            coalition: false, top_up: false, disabled: vec![], inject: vec![],
            sector_start: [0; 4], headroom: 1.05, grid_gate: 150., gate_elec: false, srm_max: 5, land_cap: 0.9, use_rp: false, smart: false, srm_ext: 999.,
        }
    }
}

pub const SRM: &str = "Solar Radiation Management (SRM)";
pub const DAC: &str = "Direct Air Capture";
pub const REM: &str = "Remediate and Protect Ecosystems";
const SRM_COOL: [f32; 6] = [0.5, 1., 1.5, 2., 3., 4.];

pub const MOOD: [&str; 10] = [
    "Champagne Socialism", "Psyop", "Luxury for All", "Gadgets, Fast Fashion, and Endless TV", "Consumerist Curriculum",
    "Accelerationist Curriculum", "Search for Extraterrestrial Life", "Ecosocialist Video Game", "Abolish Prisons", "Rien Faire Comme une Bête",
];

pub struct Player {
    pub p: Plan,
    pub log: Vec<(usize, String)>,
    pub srm_up: usize,
}

impl Player {
    pub fn new(p: Plan) -> Self {
        Player { p, log: vec![], srm_up: 0 }
    }

    fn off(&self, n: &str) -> bool {
        self.p.disabled.iter().any(|d| d == n)
    }

    fn want_points(&self, g: &Game, name: &str, id: Id) -> usize {
        let p = &g.s.world.projects[&id];
        let mut n = if self.p.fast.iter().any(|f| f == name) { self.p.fast_points } else { self.p.points };
        // Do not pay for speed that rounding throws away.
        while n > 1 && real_years(n - 1, p.cost, 0.) == real_years(n, p.cost, 0.) {
            n -= 1;
        }
        if p.kind == ProjectType::Research && g.research > n as isize {
            n = (g.research as usize).min(self.p.fast_points.max(n));
        }
        n
    }

    /// Returns false when the project is wanted and available but unaffordable.
    fn buy(&mut self, g: &mut Game, name: &str, reserve: isize) -> bool {
        if self.off(name) {
            return true;
        }
        let id = g.id(name);
        let p = &g.s.world.projects[&id];
        if p.status != Status::Inactive || !g.available(id) {
            return true;
        }
        let budget = g.s.political_capital - reserve;
        let y = g.s.world.year;
        if p.is_policy() {
            if p.cost as isize > budget {
                return false;
            }
            if g.pass(id) {
                self.log.push((y, name.into()));
            }
            return true;
        }
        let mut n = self.want_points(g, name, id);
        while n > 1 && g.fund_cost(id, n) > budget {
            n -= 1;
        }
        if g.fund_cost(id, n) > budget.max(0) {
            return false;
        }
        if g.fund(id, n) {
            self.log.push((y, format!("{name} x{n}")));
        }
        true
    }

    fn up(&mut self, g: &mut Game, name: &str, reserve: isize) -> bool {
        if self.off(name) {
            return false;
        }
        let id = g.id(name);
        let Some(c) = g.proj(name).next_upgrade().map(|u| u.cost as isize) else { return false };
        if c > g.s.political_capital - reserve && !g.o.free_upgrades {
            return false;
        }
        let ok = g.upgrade(id);
        if ok {
            self.log.push((g.s.world.year, format!("^{name}")));
        }
        ok
    }

    fn grid_clean(&self, g: &Game) -> bool {
        let d = g.s.output_demand.of(Output::Electricity);
        let e: f32 = g.s.world.processes.iter().filter(|p| p.output == Output::Electricity)
            .map(|p| p.adj_byproducts().co2eq() * p.mix_percent()).sum();
        d > 0. && e < self.p.grid_gate
    }

    fn srm(&mut self, g: &mut Game) {
        let y = g.s.world.year;
        if !self.p.srm || self.off(SRM) || y < self.p.srm_start || g.s.world.extinction_rate > self.p.srm_ext {
            return;
        }
        let r = self.p.reserve;
        let p = g.proj(SRM).clone();
        if p.locked {
            self.buy(g, "Cloud Brightening", r);
            return;
        }
        let mut cur = if p.is_online() { SRM_COOL[p.level.min(5)] } else { 0. };
        if self.p.smart && p.is_online() && g.events.iter().any(|e| e.1 == "SRM - Fleet Shot Down") && g.events.iter().find(|e| e.1 == "SRM - Fleet Shot Down").unwrap().0 > self.srm_up {
            // A termination shock removed the cooling until the next upgrade.
            cur = 0.;
        }
        let raw = g.tgav + g.s.world.temperature_modifier + cur;
        let need = raw - self.p.srm_target;
        if p.status == Status::Inactive {
            if need > 0. {
                self.buy(g, SRM, 2);
            }
        } else if p.is_online() && need > cur && p.level < self.p.srm_max.min(5) {
            if self.up(g, SRM, 2) {
                self.srm_up = y;
            }
        }
    }

    /// Court factions so that majority-gated projects become passable.
    fn court(&mut self, g: &mut Game) {
        if g.s.npcs.coalition_seats() >= 0.5 {
            return;
        }
        let mut cands: Vec<(f32, String)> = vec![];
        for p in g.s.world.projects.iter() {
            if p.status != Status::Inactive || !g.available(p.id) || self.off(&p.name) || HARMFUL.contains(&p.name.as_str()) {
                continue;
            }
            let mut v = 0.;
            for id in &p.supporters {
                let n = &g.s.npcs[id];
                if !n.locked && !n.is_ally() {
                    v += n.relationship - 2.5;
                }
            }
            for id in &p.opposers {
                let n = &g.s.npcs[id];
                if !n.locked && n.relationship > 4. && n.relationship < 5.5 {
                    v -= 1.5;
                }
            }
            for e in &p.effects {
                if let Effect::NPCRelationship(id, d) = e {
                    if *d > 0. && !g.s.npcs[id].is_ally() {
                        v += d * 1.5;
                    } else if *d < 0. {
                        v += d;
                    }
                }
            }
            let cost = if p.is_policy() { p.cost as f32 } else { 3. + p.cost as f32 * 0.3 };
            if v > 0.5 {
                cands.push((v / cost, p.name.clone()));
            }
        }
        cands.sort_by(|a, b| b.0.total_cmp(&a.0));
        for (_, n) in cands.into_iter().take(4) {
            let r = self.p.reserve;
            self.buy(g, &n, r);
        }
    }

    fn plan_mix(&mut self, g: &mut Game) {
        for k in 0..4 {
            let spec = self.p.mix[k].clone();
            if spec.is_empty() || g.s.world.year < self.p.sector_start[k] {
                continue;
            }
            let d = g.s.output_demand.of(OUTPUTS[k]);
            // Anticipate the plant demand a pending diet mandate will add.
            let mut extra = 0.;
            if self.p.smart && k == 2 {
                let a = g.s.output_demand.of(Output::AnimalCalories);
                let veg = g.s.flags.contains(&Flag::Vegetarian);
                if g.proj("Vegan Mandate").is_building() {
                    extra = if veg { a * 0.6 } else { a * 0.9 };
                } else if g.proj("Vegetarian Mandate").is_building() {
                    extra = a * 0.75;
                }
            }
            // Desired allocation over unlocked processes.
            let mut want: Vec<(Id, usize)> = vec![];
            let mut left = 20usize;
            for (i, (name, cap)) in spec.iter().enumerate() {
                let id = g.pid(name);
                let p = &g.s.world.processes[&id];
                if p.locked {
                    continue;
                }
                if self.p.smart {
                    let diet = g.s.flags.contains(&Flag::Vegan) || g.s.flags.contains(&Flag::Vegetarian);
                    let hold = match name.as_str() {
                        "Vertical Farming" | "Green Hydrogen" => !self.grid_clean(g),
                        "Cellular Meat" => !diet || !self.grid_clean(g),
                        _ => false,
                    };
                    if hold && i < spec.len() - 1 {
                        continue;
                    }
                    if hold {
                        break;
                    }
                }
                let mut mx = g.s.process_max_share(&id);
                if let Some(l) = p.limit {
                    mx = ((l / ((d + extra) * self.p.headroom)) * 20.).floor() as usize;
                    // The UI only caps the change, so an existing share can be kept or exceeded.
                    mx = mx.min(p.mix_share + g.s.process_max_share(&id));
                }
                if !matches!(p.feedstock.0, Feedstock::Soil | Feedstock::Other) {
                    let per_slot = d * 0.05 * p.adj_feedstock_amount();
                    mx = mx.min((g.s.feedstocks.available[p.feedstock.0] / (per_slot * 12.)) as usize);
                }
                let cap = if i == spec.len() - 1 { 20 } else { *cap };
                let n = cap.min(mx).min(left);
                want.push((id, n));
                left -= n;
            }
            if want.is_empty() {
                continue;
            }
            let target = |id: Id| want.iter().find(|w| w.0 == id).map(|w| w.1).unwrap_or(0);
            let mut donors: Vec<(Id, usize, f32)> = g.s.world.processes.iter()
                .filter(|p| p.output == OUTPUTS[k] && p.mix_share > target(p.id))
                .map(|p| {
                    let score = p.adj_byproducts().gtco2eq() * d + 0.5 * p.extinction_rate(g.s.world.starting_resources.land) * d;
                    (p.id, p.mix_share - target(p.id), score)
                }).collect();
            donors.sort_by(|a, b| b.2.total_cmp(&a.2));
            let mut budget = self.p.slots;
            for (to, n) in &want {
                let mut need = n.saturating_sub(g.s.world.processes[to].mix_share);
                for dn in donors.iter_mut() {
                    let m = need.min(dn.1).min(budget);
                    if m == 0 {
                        continue;
                    }
                    let done = g.shift(dn.0, *to, m as isize) as usize;
                    need -= done;
                    dn.1 -= done;
                    budget -= done;
                }
            }
        }
    }
}

/// Projects the coalition-building helper never buys.
const HARMFUL: [&str; 22] = [
    "Factory Farming Reform", "Electrify Road Vehicles", "Antarctic Pumping", "Asteroid Mining", "Restore Desert Habitats",
    "One-Child Policy", "Stop Food Aid", "Cap and Trade Program for Children", "Malthusian Curriculum", "Militarized Conservation",
    "Stakhanovite Shock Workers", "Suspend Parliament", "Restrict Air Travel", "Energy Quotas", "Ban Cars", "Abolish Zoos",
    "Ban Non-Indigenous Hunting", "Eliminate Natural Predation", "Desalination Plants", "Direct Air Capture", "Orbital Space Settlements",
    "Remove Fetters on the Forces of Production!",
];

pub fn inject(g: &mut Game, what: &str) {
    let (k, v) = what.split_once('=').unwrap_or((what, "0"));
    let x: f32 = v.parse().unwrap_or(0.);
    let e = match k {
        "degrowth" => Effect::AddFlag(Flag::Degrowth),
        "stopdev" => Effect::AddFlag(Flag::StopDevelopment),
        "fastdev" => Effect::AddFlag(Flag::FastDevelopment),
        "vegan" => Effect::AddFlag(Flag::Vegan),
        "vegetarian" => Effect::AddFlag(Flag::Vegetarian),
        "electrify" => Effect::AddFlag(Flag::Electrified),
        "suspend" => Effect::AddFlag(Flag::ParliamentSuspended),
        "temp" => Effect::WorldVariable(WorldVariable::Temperature, x),
        "ghg" => Effect::WorldVariable(WorldVariable::Emissions, x),
        "outlook" => Effect::WorldVariable(WorldVariable::Outlook, x),
        "popgrowth" => Effect::WorldVariable(WorldVariable::PopulationGrowth, x),
        "protect" => Effect::ProtectLand(x),
        "claimed_ext" => Effect::WorldVariable(WorldVariable::ExtinctionRate, x),
        "elec_demand" => Effect::Demand(Output::Electricity, x),
        "fuel_demand" => Effect::Demand(Output::Fuel, x),
        "pc" => Effect::PlayerVariable(PlayerVariable::PoliticalCapital, x),
        "ally" => {
            let id = g.s.npcs.iter().find(|n| n.name.ends_with(v)).unwrap().id;
            Effect::NPCRelationship(id, 2.)
        }
        "vegan_shock" => Effect::DemandOutlookChange(Output::AnimalCalories, -1.),
        "plant_demand" => Effect::Demand(Output::PlantCalories, x),
        "animal_demand" => Effect::Demand(Output::AnimalCalories, x),
        "yield" => Effect::Output(Output::PlantCalories, x),
        "pop" => Effect::WorldVariable(WorldVariable::Population, x * 1e9),
        "industry" => {
            for i in g.s.world.industries.iter_mut() {
                i.demand_modifier += x;
            }
            crate::inspect::refresh(&mut g.s);
            return;
        }
        "unlock" => Effect::UnlocksProcess(g.pid(v)),
        "project" => {
            let id = g.id(v);
            let p = g.s.world.projects[&id].clone();
            let mut effs = p.effects.clone();
            if let Some(o) = p.outcomes.iter().find(|o| o.probability.likelihood == Likelihood::Guaranteed && o.probability.conditions.is_empty()).or(p.outcomes.last()) {
                effs.extend(o.effects.clone());
            }
            g.s.apply_effects(&effs, None);
            crate::inspect::refresh(&mut g.s);
            return;
        }
        _ => panic!("unknown injection {what}"),
    };
    g.s.apply_effects(&[e], None);
    crate::inspect::refresh(&mut g.s);
}

impl Bot for Player {
    fn choose(&mut self, s: &State, event: &str, r: &[Response]) -> usize {
        if event == "Parliament Intro" {
            for (i, x) in r.iter().enumerate() {
                for e in &x.effects {
                    if let Effect::NPCRelationship(id, _) = e {
                        if !self.p.ally.is_empty() && s.npcs[id].name.ends_with(&self.p.ally) {
                            return i;
                        }
                    }
                }
            }
            return 0;
        }
        if event == "Planning Intro" && !self.p.ally.is_empty() {
            return r.iter().position(|x| !x.effects.contains(&Effect::AddFlag(Flag::SkipTutorial))).unwrap_or(0);
        }
        default_choice(r)
    }

    fn plan(&mut self, g: &mut Game) {
        let y = g.s.world.year;
        for (at, what) in self.p.inject.clone() {
            if at == y {
                inject(g, &what);
            }
        }
        self.plan_projects(g, y);
        if y >= self.p.mix_start {
            self.plan_mix(g);
        }
    }
}

impl Player {
    fn plan_projects(&mut self, g: &mut Game, y: usize) {
        if y < self.p.start {
            return;
        }
        let r = self.p.reserve;
        if self.p.mood && g.s.outlook() < self.p.mood_floor {
            for m in MOOD {
                self.buy(g, m, 2);
            }
        }
        self.srm(g);
        if self.p.dac > 0 && y >= self.p.dac_start && self.grid_clean(g) {
            if g.proj(DAC).level < self.p.dac {
                self.up(g, DAC, r);
            }
        }
        if g.proj(REM).level < self.p.remediate {
            let used = g.s.resource_demand.of(Resource::Land) / g.s.world.starting_resources.land;
            if used + g.s.protected_land + 0.05 < self.p.land_cap {
                self.up(g, REM, r);
            }
        }
        let mut first = true;
        for item in self.p.projects.clone() {
            let (name, at) = match item.rsplit_once('@') {
                Some((n, a)) => (n.to_string(), a.parse::<usize>().unwrap()),
                None => (item.clone(), 0),
            };
            if y < at || (name == DAC && y < self.p.dac_start) {
                continue;
            }
            if name == "Mass Electrification" && self.p.gate_elec && !self.grid_clean(g) {
                continue;
            }
            let protect = match name.as_str() {
                "Expand Nature Preserves" => 0.3,
                "Coastal Wetland Protection and Restoration" => 0.07,
                REM => 0.1,
                _ => 0.,
            };
            if protect > 0. {
                let used = g.s.resource_demand.of(Resource::Land) / g.s.world.starting_resources.land;
                let pending: f32 = [("Expand Nature Preserves", 0.3), ("Coastal Wetland Protection and Restoration", 0.07), (REM, 0.1)]
                    .iter().map(|(n, a)| { let p = g.proj(n); if p.is_building() { a * (1. - p.progress) } else { 0. } }).sum();
                if used + g.s.protected_land + pending + protect > self.p.land_cap {
                    continue;
                }
            }
            let ok = self.buy(g, &name, r);
            if !ok && first && self.p.save_for_top {
                break;
            }
            if !ok {
                first = false;
            }
        }
        if self.p.coalition {
            self.court(g);
        }
        if self.p.use_rp && g.research > 0 {
            let ids: Vec<Id> = g.s.world.projects.iter().filter(|p| p.is_building() && p.kind == ProjectType::Research).map(|p| p.id).collect();
            for id in ids {
                let n = (g.s.world.projects[&id].points + g.research as usize).min(12);
                g.fund(id, n);
            }
        }
        if self.p.top_up {
            // Spend surplus PC speeding up projects already under way.
            let ids: Vec<Id> = g.s.world.projects.iter().filter(|p| p.is_building() && !p.is_policy()).map(|p| p.id).collect();
            for _ in 0..12 {
                for id in &ids {
                    let p = &g.s.world.projects[id];
                    let (cur, cost, prog) = (p.points, p.cost, p.progress);
                    let now = real_years(cur, cost, prog);
                    if let Some(n) = (cur + 1..=12).find(|&n| real_years(n, cost, prog) < now) {
                        if g.fund_cost(*id, n) <= g.s.political_capital - r - 20 {
                            g.fund(*id, n);
                        }
                    }
                }
            }
        }
    }
}
