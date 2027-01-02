//! Headless re-creation of the hes-game 1.0.20 turn loop around the real hes-engine.
//! Rules come from game/src/{consts.rs, state/game.rs, views/*.rs, views/scanner/*.rs}.
use crate::climate::Climate;
use hes_engine::flavor::{Dialogue, DialogueNext, Response};
use hes_engine::*;
use serde::Serialize;
use std::collections::BTreeMap;

pub const OUTPUTS: [Output; 4] = [Output::Fuel, Output::Electricity, Output::PlantCalories, Output::AnimalCalories];
const CONT_PC: [isize; 6] = [0, 0, 5, 10, 20, 30];
const EXT_PC: [isize; 6] = [20, 10, 0, -5, -5, -10];

pub fn out_idx(o: Output) -> usize {
    OUTPUTS.iter().position(|x| *x == o).unwrap()
}

pub fn years_for_points(points: usize, cost: usize) -> f32 {
    (cost as f32 / (points as f32).powf(1. / 2.75)).round().max(1.)
}

/// Actual years until completion, including f32 accumulation error.
pub fn real_years(points: usize, cost: usize, mut progress: f32) -> usize {
    let inc = 1. / years_for_points(points, cost);
    let mut n = 0;
    while progress < 1. && n < 500 {
        progress += inc;
        n += 1;
    }
    n
}

pub fn hector_input(s: &State) -> [f64; 3] {
    let f = (200. / s.emissions.as_gtco2eq().abs()).min(1.0);
    let (a, b, c) = s.emissions.for_hector();
    [(a * f) as f64, (b * f) as f64, (c * f) as f64]
}

pub fn cont_level(o: f32) -> usize {
    (o / 30. * 4.).round().max(1.) as usize
}
pub fn ext_level(e: f32) -> usize {
    (e / 100. * 4.).round().max(0.) as usize
}

/// PC awarded by the end-of-cycle report: [temp, contentedness, extinction, emissions, projects, requests, honeymoon].
pub fn report_pc(snap: &Snap, s: &State, completed: usize, requests: isize) -> [isize; 7] {
    let t = s.world.temperature;
    let mult = ((t.round() - 1.).max(0.) * 2.).max(1.);
    let temp = (((t - snap.temp) * 10.).round() * -2. * mult) as isize;
    let cont = CONT_PC[cont_level(s.outlook()).min(5)];
    let e = s.world.extinction_rate;
    let ext = EXT_PC[ext_level(e).min(5)] + (((snap.ext - e).round() as isize) * 2).max(0);
    let ghg = ((s.emissions.as_gtco2eq() - snap.ghg) * 2.).round() as isize * -5;
    let honey = if s.world.year < snap.year + 5 { 15 } else { 0 };
    [temp, cont, ext, ghg, completed as isize * 5, requests, honey]
}

#[derive(Clone, Copy)]
pub struct Snap {
    pub year: usize,
    pub temp: f32,
    pub ext: f32,
    pub ghg: f32,
}
impl Snap {
    pub fn of(s: &State) -> Self {
        Snap { year: s.world.year, temp: s.world.temperature, ext: s.world.extinction_rate, ghg: s.emissions.as_gtco2eq() }
    }
}

#[derive(Serialize, Clone, Default)]
pub struct Row {
    pub year: usize,
    pub temp: f32,
    pub tgav: f32,
    pub ghg: f32,
    pub ext: f32,
    pub outlook: f32,
    pub pc: isize,
    pub pop: f32,
    pub lic: f32,
    pub income: f32,
    pub land: f32,
    pub protected: f32,
    pub water: f32,
    pub fuel: f32,
    pub elec: f32,
    pub animal: f32,
    pub shortage: f32,
    pub slr: f32,
    pub hab: f32,
    pub temp_outlook: f32,
    pub coalition: f32,
    pub fossil: usize,
    pub pc_parts: [isize; 7],
    pub claimed: f32,
    pub plant: f32,
}

pub fn fossil_slots(s: &State) -> usize {
    s.world.processes.iter().filter(|p| p.features.contains(&ProcessFeature::IsFossil)).map(|p| p.mix_share).sum()
}

pub fn row(s: &State, tgav: f32) -> Row {
    let d = s.output_demand.total();
    Row {
        year: s.world.year,
        temp: s.world.temperature,
        tgav,
        ghg: s.emissions.as_gtco2eq(),
        ext: s.world.extinction_rate,
        outlook: s.outlook(),
        pc: s.political_capital,
        pop: s.world.regions.population() / 1e9,
        lic: s.world.lic_population() / 1e9,
        income: s.world.regions.income_level(),
        land: s.resource_demand.of(Resource::Land) / s.world.starting_resources.land,
        protected: s.protected_land,
        water: s.resource_demand.of(Resource::Water) / s.resources.available.water,
        fuel: d.fuel / 1e12,
        elec: d.electricity / 1e12,
        animal: d.animal_calories / 1e15,
        shortage: s.shortages_outlook,
        slr: s.world.sea_level_rise,
        hab: s.world.regions.habitability(),
        temp_outlook: s.world.temp_outlook,
        coalition: s.npcs.coalition_seats(),
        fossil: fossil_slots(s),
        pc_parts: [0; 7],
        claimed: -s.byproducts.modifier.biodiversity,
        plant: d.plant_calories / 1e15,
    }
}

#[derive(Clone)]
pub struct Opts {
    pub seed: u64,
    pub events: bool,
    pub sandbox: bool, // ignore ouster and victory, run to 2085
    pub skip_dialogue: bool,
    pub no_volcano: bool,
    pub runs_played: usize,
    pub free_upgrades: bool,
    pub max_year: usize,
    /// Counterfactual: apply the ExtinctionRate effects the engine stores but never reads.
    pub fix_ext: bool,
}
impl Default for Opts {
    fn default() -> Self {
        Opts { seed: 0, events: true, sandbox: false, skip_dialogue: false, no_volcano: false, runs_played: 0, free_upgrades: false, max_year: 2085, fix_ext: false }
    }
}

pub trait Bot {
    fn plan(&mut self, g: &mut Game);
    fn choose(&mut self, _s: &State, _event: &str, r: &[Response]) -> usize {
        default_choice(r)
    }
    fn after_year(&mut self, _g: &mut Game) {}
}

/// First response, except that the tutorial is skipped.
pub fn default_choice(r: &[Response]) -> usize {
    r.iter().position(|x| x.effects.contains(&Effect::AddFlag(Flag::SkipTutorial))).unwrap_or(0)
}

/// Drop display-only text so cloning the state is cheaper. Mechanics are untouched.
pub fn strip(s: &mut State) {
    fn slim(d: &mut Dialogue) {
        let useful = d.lines.iter().any(|l| matches!(&l.next, Some(DialogueNext::Responses(r)) if r.iter().any(|x| !x.effects.is_empty())));
        if !useful {
            d.lines = vec![];
            return;
        }
        for l in d.lines.iter_mut() {
            l.text = String::new();
            if let Some(DialogueNext::Responses(r)) = &mut l.next {
                for x in r.iter_mut() {
                    x.text = String::new();
                }
            }
        }
    }
    for e in s.event_pool.events.iter_mut() {
        slim(&mut e.flavor.dialogue);
        e.flavor.arc = String::new();
        e.flavor.image = None;
        e.notes = String::new();
    }
    s.world.events = Vec::new().into();
    for p in s.world.projects.iter_mut() {
        p.flavor.description = String::new();
        p.flavor.image = Default::default();
        p.flavor.outcomes.iter_mut().for_each(slim);
        p.notes = String::new();
    }
    for p in s.world.processes.iter_mut() {
        p.flavor = Default::default();
        p.notes = String::new();
    }
    for i in s.world.industries.iter_mut() {
        i.flavor = Default::default();
        i.notes = String::new();
    }
    for r in s.world.regions.iter_mut() {
        r.flavor = Default::default();
    }
}

pub struct Game {
    pub s: State,
    pub o: Opts,
    pub research: isize,
    pub queued: Vec<Id>,
    pub mix: [BTreeMap<Id, isize>; 4],
    pub rows: Vec<Row>,
    pub events: Vec<(usize, String)>,
    pub done: Vec<(usize, String)>,
    pub traj: Vec<[f64; 3]>,
    pub tgav: f32,
    pub outcome: String,
    pub spent: isize,
    pub disasters: usize,
    pub first_ok: [usize; 3],
    pub peak: f32,
    pub cum: f32,
    pub min_outlook: f32,
    pub ids: BTreeMap<String, Id>,
    pub pids: BTreeMap<String, Id>,
    pub hector_failed: bool,
}

impl Game {
    pub fn new(base: &State, o: Opts) -> Game {
        fastrand::seed(o.seed);
        let mut s = base.clone();
        s.runs = o.runs_played;
        if o.no_volcano {
            for e in s.event_pool.events.iter_mut() {
                if e.name == "Volcanic Eruption" {
                    e.occurred = true;
                }
            }
        }
        if o.sandbox {
            for e in s.event_pool.events.iter_mut() {
                if e.effects.contains(&Effect::GameOver) {
                    e.occurred = true;
                }
            }
        }
        let ids = s.world.projects.iter().map(|p| (p.name.clone(), p.id)).collect();
        let pids = s.world.processes.iter().map(|p| (p.name.clone(), p.id)).collect();
        let tgav = s.world.temperature;
        Game {
            s, o, research: 0, queued: vec![], mix: Default::default(), rows: vec![], events: vec![], done: vec![],
            traj: vec![], tgav, outcome: String::new(), spent: 0, disasters: 0, first_ok: [0; 3], peak: 0., cum: 0.,
            min_outlook: 99., ids, pids, hector_failed: false,
        }
    }

    pub fn id(&self, name: &str) -> Id {
        *self.ids.get(name).unwrap_or_else(|| panic!("unknown project {name}"))
    }
    pub fn pid(&self, name: &str) -> Id {
        *self.pids.get(name).unwrap_or_else(|| panic!("unknown process {name}"))
    }
    pub fn proj(&self, name: &str) -> &Project {
        &self.s.world.projects[&self.id(name)]
    }

    fn reseed(&self, salt: u64) {
        // Common random numbers: each (seed, year, phase) gets its own stream.
        fastrand::seed(self.o.seed.wrapping_mul(0x9E3779B97F4A7C15) ^ ((self.s.world.year as u64) << 8) ^ salt);
    }

    fn roll(&mut self, phase: EventPhase, bot: &mut dyn Bot) {
        if !self.o.events {
            return;
        }
        self.reseed(phase as u64);
        let evs = self.s.roll_events(phase);
        for ev in evs {
            self.events.push((self.s.world.year, ev.name.clone()));
            if !(self.o.skip_dialogue && phase == EventPhase::WorldMain) {
                self.dialogue(&ev.flavor.dialogue, &ev.name, bot);
            }
        }
    }

    fn dialogue(&mut self, d: &Dialogue, name: &str, bot: &mut dyn Bot) {
        let mut cur = d.root;
        for _ in 0..200 {
            let Some(line) = d.lines.get(cur) else { return };
            match &line.next {
                None => return,
                Some(DialogueNext::Line { id }) => cur = *id,
                Some(DialogueNext::Responses(r)) => {
                    if r.is_empty() {
                        return;
                    }
                    let i = bot.choose(&self.s, name, r).min(r.len() - 1);
                    self.s.apply_effects(&r[i].effects, None);
                    match r[i].next_line {
                        Some(n) => cur = n,
                        None => return,
                    }
                }
            }
        }
    }

    // ---- Player actions, with the same gates as the UI ----

    pub fn available(&self, id: Id) -> bool {
        let p = &self.s.world.projects[&id];
        if p.locked || self.queued.contains(&id) {
            return false;
        }
        if let Some(l) = self.s.world.project_lockers.get(&id) {
            if matches!(self.s.world.projects[l].status, Status::Building | Status::Active | Status::Finished) {
                return false;
            }
        }
        !(p.required_majority > 0. && self.s.npcs.coalition_seats() < p.required_majority)
            || self.s.flags.contains(&Flag::ParliamentSuspended)
    }

    pub fn point_cost(&self, kind: ProjectType) -> isize {
        let mut c = 3;
        if kind == ProjectType::Research {
            if self.s.flags.contains(&Flag::HyperResearch) {
                c -= 1;
            }
            if self.s.npcs.is_ally("The Accelerationist") {
                c -= 1;
            }
        }
        c
    }

    fn pay(&mut self, c: isize) {
        self.s.change_political_capital(-c);
        self.spent += c;
    }

    pub fn pass(&mut self, id: Id) -> bool {
        let p = &self.s.world.projects[&id];
        let c = p.cost as isize;
        if !p.is_policy() || p.status != Status::Inactive || !self.available(id) || c > self.s.political_capital {
            return false;
        }
        self.pay(c);
        self.s.start_project(&id);
        true
    }

    /// PC needed to bring a project up to `target` points.
    pub fn fund_cost(&self, id: Id, target: usize) -> isize {
        let p = &self.s.world.projects[&id];
        let mut n = target.min(12).saturating_sub(p.points) as isize;
        if p.kind == ProjectType::Research {
            n = (n - self.research).max(0);
        }
        n * self.point_cost(p.kind)
    }

    pub fn fund(&mut self, id: Id, target: usize) -> bool {
        let p = &self.s.world.projects[&id];
        let (kind, cur, status) = (p.kind, p.points, p.status);
        let target = target.min(12);
        if kind == ProjectType::Policy || target <= cur || !self.available(id) || !matches!(status, Status::Inactive | Status::Building) {
            return false;
        }
        let c = self.fund_cost(id, target);
        if c > self.s.political_capital {
            return false;
        }
        if kind == ProjectType::Research {
            self.research -= self.research.min((target - cur) as isize);
        }
        self.pay(c);
        self.s.set_project_points(&id, target);
        if status != Status::Building {
            self.s.start_project(&id);
        }
        true
    }

    pub fn upgrade(&mut self, id: Id) -> bool {
        let p = &self.s.world.projects[&id];
        let Some(u) = p.next_upgrade() else { return false };
        let (c, policy) = (u.cost as isize, p.is_policy());
        if !p.is_online() || !self.available(id) {
            return false;
        }
        if c <= self.s.political_capital {
            self.pay(c);
        } else if !self.o.free_upgrades {
            return false;
        }
        if policy {
            self.s.upgrade_project(&id);
        } else {
            self.queued.push(id);
        }
        true
    }

    /// Move one 5% slot between two processes of the same sector; applied at cycle end.
    pub fn shift(&mut self, from: Id, to: Id, n: isize) -> isize {
        let (a, b) = (&self.s.world.processes[&from], &self.s.world.processes[&to]);
        if a.output != b.output || b.locked || from == to {
            return 0;
        }
        let k = out_idx(a.output);
        let n = n.min(a.mix_share as isize).min(self.s.process_max_share(&to) as isize);
        if n <= 0 {
            return 0;
        }
        *self.mix[k].entry(from).or_default() -= n;
        *self.mix[k].entry(to).or_default() += n;
        n
    }

    fn apply_mix(&mut self) {
        for k in 0..4 {
            let (mut rem, mut add) = (5, 5);
            let mut total: isize = self.mix[k].values().map(|v| v.abs()).sum();
            while (rem > 0 || add > 0) && total > 0 {
                for (id, ch) in self.mix[k].iter_mut() {
                    if *ch < 0 && rem > 0 {
                        rem -= 1;
                        self.s.change_process_mix_share(id, -1);
                        total -= 1;
                        *ch += 1;
                    } else if *ch > 0 && add > 0 {
                        add -= 1;
                        self.s.change_process_mix_share(id, 1);
                        total -= 1;
                        *ch -= 1;
                    }
                }
            }
            self.mix[k].clear();
        }
    }

    fn track(&mut self) {
        let y = self.s.world.year;
        let ok = [self.s.emissions.as_gtco2eq() <= 0., self.s.world.extinction_rate <= 20., self.s.world.temperature <= 1.];
        for i in 0..3 {
            if ok[i] && self.first_ok[i] == 0 {
                self.first_ok[i] = y;
            }
        }
        self.peak = self.peak.max(self.s.world.temperature);
        self.min_outlook = self.min_outlook.min(self.s.outlook());
    }

    pub fn run(&mut self, bot: &mut dyn Bot, climate: &mut Climate) {
        climate.start();
        self.roll(EventPhase::CutsceneIntro, bot);
        self.rows.push(row(&self.s, self.tgav));
        for _cycle in 0..20 {
            let won = self.s.won() && !self.o.sandbox;
            let before = self.events.len();
            self.roll(if won { EventPhase::InterstitialWin } else { EventPhase::InterstitialStart }, bot);
            if !self.o.sandbox {
                if self.s.won() {
                    self.outcome = "win".into();
                    return;
                }
                if self.s.game_over {
                    let names: Vec<&str> = self.events[before..].iter().map(|e| e.1.as_str()).collect();
                    self.outcome = if self.s.world.year >= self.s.death_year {
                        "old_age"
                    } else if names.contains(&"Coup") {
                        "coup"
                    } else if names.iter().any(|n| n.starts_with("Torches")) {
                        "overthrown"
                    } else if names.contains(&"Assassination") {
                        "assassinated"
                    } else {
                        "other"
                    }
                    .into();
                    return;
                }
            }
            if self.s.world.year >= self.o.max_year {
                self.outcome = if self.s.won() { "win".into() } else { "horizon".into() };
                return;
            }
            self.roll(EventPhase::PlanningStart, bot);
            self.roll(EventPhase::PlanningPlan, bot);
            self.research += self.s.collect_research_points();
            self.roll(EventPhase::PlanningParliament, bot);
            bot.plan(self);

            let snap = Snap::of(&self.s);
            self.roll(EventPhase::WorldStart, bot);
            climate.cycle();
            let mut completed = 0;
            loop {
                if self.o.events {
                    self.reseed(100);
                    for ev in self.s.roll_events(EventPhase::Icon) {
                        if let (Some((rid, _)), Some(ic)) = (&ev.region, ICON_EVENTS.get(&ev.id)) {
                            let eff = ic.intensity as f32 * 0.1;
                            self.s.apply_disaster(-eff.round() as isize, rid);
                            self.s.apply_event(ev.id, Some(*rid));
                            self.disasters += 1;
                        }
                    }
                }
                let e = hector_input(&self.s);
                self.cum += self.s.emissions.as_gtco2eq();
                self.traj.push(e);
                self.tgav = climate.step(e);
                self.reseed(101);
                let updates = self.s.step_year(self.tgav);
                if self.o.fix_ext {
                    self.s.world.extinction_rate -= self.s.byproducts.modifier.biodiversity;
                }
                for u in updates {
                    if let Update::Project { id } | Update::Policy { id } = u {
                        completed += 1;
                        let p = &self.s.world.projects[&id];
                        self.done.push((self.s.world.year, p.name.clone()));
                        if !self.o.skip_dialogue {
                            if let Some(d) = p.active_outcome.and_then(|i| p.flavor.outcomes.get(i)).cloned() {
                                let n = p.name.clone();
                                self.dialogue(&d, &n, bot);
                            }
                        }
                    }
                }
                bot.after_year(self);
                self.roll(EventPhase::WorldMain, bot);
                self.track();
                let y = self.s.world.year;
                if y > snap.year && y % 5 == 0 {
                    self.s.finish_cycle();
                    self.queued.sort();
                    for id in std::mem::take(&mut self.queued) {
                        self.s.upgrade_project(&id);
                    }
                    self.apply_mix();
                    break;
                }
            }
            self.hector_failed |= climate.failed();
            self.roll(EventPhase::ReportStart, bot);
            let req: isize = self.s.check_requests().iter().map(|r| r.3 as isize).sum();
            let parts = report_pc(&snap, &self.s, completed, req);
            self.s.change_political_capital(parts.iter().sum());
            let mut r = row(&self.s, self.tgav);
            r.pc_parts = parts;
            self.rows.push(r);
        }
        self.outcome = "cap".into();
    }
}
