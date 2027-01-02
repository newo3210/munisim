//! Named strategies used in the experiments.
use crate::bot::*;

pub fn v(a: &[&str]) -> Vec<String> {
    a.iter().map(|s| s.to_string()).collect()
}
pub fn m(a: &[(&str, usize)]) -> Vec<(String, usize)> {
    a.iter().map(|(s, n)| (s.to_string(), *n)).collect()
}

pub const ELEC_GREEN: &[(&str, usize)] = &[("Terrestrial Wind Power", 20)];
pub const ELEC_MIX: &[(&str, usize)] = &[("Floating Wind Turbines", 10), ("Solar PV", 6), ("Terrestrial Wind Power", 20)];
pub const ELEC_NUKE: &[(&str, usize)] = &[("Nuclear Fusion", 20), ("Fast-Breeder Nuclear Power", 20), ("Thorium Nuclear Power", 10), ("Nuclear Power", 12), ("Terrestrial Wind Power", 20)];
pub const FUEL_GREEN: &[(&str, usize)] = &[("Green Hydrogen", 20), ("Petroleum", 12), ("Natural Gas", 20)];
pub const FUEL_FOSSIL: &[(&str, usize)] = &[("Petroleum", 12), ("Natural Gas", 20)];
pub const CROP_GREEN: &[(&str, usize)] = &[("Smallholder Farms", 20), ("Organic Crop Ag", 20)];
pub const CROP_DENSE: &[(&str, usize)] = &[("Smallholder Farms", 20), ("Vertical Farming", 20), ("Organic Crop Ag", 20)];
pub const MEAT_CELL: &[(&str, usize)] = &[("Cellular Meat", 20)];

pub const ALLIES: &[&str] = &[
    "Animal Liberationist Curriculum", "Ecofeminist Curriculum", "Feminist Science and Technology Studies",
    "Utopian Curriculum", "Fanonist Curriculum", "Indigenous Sovereignty", "Masculinity De-Tox",
];
pub const DIET: &[&str] = &["Animal Liberationist Curriculum", "Meatless Mondays", "Vegetarian Mandate", "Vegan Mandate"];
pub const DIET_CELL: &[&str] = &["Cellular Meat", "Vegetarian Mandate", "Vegan Mandate"];
pub const EFFIC: &[&str] = &[
    "Expand Recycling", "Electric-Arc Furnaces", "Wooden Skyscrapers", "Passive Building Mandate & Retrofit",
    "Expand Public Transit", "'Green' Container Ships",
];
pub const SINKS: &[&str] = &[
    "Marine Protected Areas", "Indigenous Sovereignty", "Reintroduce Apex Predators", REM, "Compost", "Food Waste Campaign",
];
pub const GRID: &[&str] = &["High-Density Batteries", "Continental Smart Grid", "Mass Electrification", "Green Hydrogen", "Battery Storage Network"];
pub const YIELD: &[&str] = &["Biochar", "Compost", "Sewage Treatment Plants", "Reconcile Town and Country"];
pub const YIELD_TECH: &[&str] = &["(Mostly) Full Automation", "Agricultural Robotics", "Soil Fertility AI"];
pub const ESPERANTO: &[&str] = &["Utopian Curriculum", "Ecosocialist Video Game", "Esperanto", "Global Demilitarization"];
pub const PROTECT: &[&str] = &[
    "Indigenous Sovereignty", "Marine Protected Areas", REM, "Reintroduce Apex Predators", "Ban High-Seas Fishing",
    "Phase Out Commercial Fishing", "Ban Outdoor Cats", "Ban Exotic Animal Trade", "Expand Nature Preserves",
    "Coastal Wetland Protection and Restoration", "Multistrata Agroforestry",
];

pub fn cat(parts: &[&[&str]]) -> Vec<String> {
    let mut out: Vec<String> = vec![];
    for p in parts {
        for s in *p {
            if !out.iter().any(|o| o == s) {
                out.push(s.to_string());
            }
        }
    }
    out
}

pub fn plan(name: &str, projects: Vec<String>, mix: [&[(&str, usize)]; 4]) -> Plan {
    Plan { name: name.into(), projects, mix: mix.iter().map(|x| m(x)).collect(), mood: true, ..Default::default() }
}

const GEO: &[&str] = &[
    "Cloud Brightening", "Accelerationist Curriculum", DAC, "Carbon Capture and Sequestration", "Co-Generation",
    "Ocean Iron Fertilization", "Bioenergy Carbon Capture and Sequestration (BECCS)", "Antarctic Pumping",
];

pub fn archetypes() -> Vec<Plan> {
    let mut out = vec![];
    out.push(Plan::default());

    let mut p = plan("solo_mix", vec![], [FUEL_FOSSIL, ELEC_GREEN, CROP_GREEN, &[]]);
    p.mood = false;
    out.push(p);

    let mut p = plan("decrecimiento", cat(&[
        &["Fanonist Curriculum", "Degrowth in Developed Regions"], ALLIES, &["Energy Conservation Campaign", "Energy Quotas"],
        ESPERANTO, &["Restrict Air Travel", "Ban Cars", "Rien Faire Comme une Bête"], EFFIC, YIELD, &["Multistrata Agroforestry"],
    ]), [FUEL_FOSSIL, ELEC_GREEN, CROP_GREEN, &[]]);
    p.coalition = true;
    p.ally = "Utopian".into();
    out.push(p);

    let mut p = plan("tecno_nuclear", cat(&[
        &["Accelerationist Curriculum", "Nuclear Fusion", "Fast-Breeder Reactor", "Thorium Reactor", "Cellular Meat"], GRID,
        &["Electric-Arc Furnaces", "Electrify Road Vehicles"], YIELD_TECH,
        &["Remove Fetters on the Forces of Production!", DAC, "Search for Extraterrestrial Life", "Long-Range Electric Aviation",
          "Carbon Capture and Sequestration", "Hempcrete", "Carbon-Negative Concrete", "Biosphere 3"],
    ]), [FUEL_GREEN, ELEC_NUKE, &[("Vertical Farming", 1), ("Smallholder Farms", 20), ("Industrial Crop Ag", 20)], &[("Cellular Meat", 4), ("Industrial Livestock Ag", 20)]]);
    p.ally = "Accelerationist".into();
    p.dac = 20;
    out.push(p);

    let mut p = plan("geoingenieria", v(GEO), [&[], &[], &[], &[]]);
    p.ally = "Accelerationist".into();
    p.srm = true;
    p.dac = 20;
    p.grid_gate = 2000.;
    p.coalition = true;
    out.push(p.clone());

    p.name = "geoingenieria_sin_veto".into();
    p.coalition = false;
    p.inject = vec![(2022, "suspend".into())];
    out.push(p);

    out.push(plan("vegana", cat(&[
        DIET, &["Environmentalist Curriculum", "Flexitarian", "Ecofeminist Curriculum", "Masculinity De-Tox", "Cellular Meat",
                "Ban High-Seas Fishing", "Phase Out Commercial Fishing", "Marine Protected Areas", "Compost", "Food Waste Campaign"],
    ]), [&[], &[], CROP_GREEN, &[]]));

    let mut p = plan("rewilding", cat(&[
        &["Environmentalist Curriculum", "Fanonist Curriculum"], PROTECT,
        &["Advances in Ecosystem Modelling", "Biochar", "Regenerative Agriculture", "Perennial Cereals", "Sewage Treatment Plants"],
    ]), [FUEL_FOSSIL, ELEC_GREEN, CROP_GREEN, &[]]);
    p.remediate = 3;
    p.land_cap = 0.95;
    out.push(p);

    let mut p = plan("verde_moderada", cat(&[
        &["Expand Recycling", "Electric-Arc Furnaces", "Green Hydrogen", "Champagne Socialism"], ALLIES, DIET, EFFIC, SINKS, YIELD,
        &["Floating Wind Turbines", "Battery Storage Network", "Pedestrian and Bike-Friendly Cities"],
    ]), [FUEL_GREEN, ELEC_MIX, CROP_GREEN, &[]]);
    p.remediate = 3;
    p.ally = "Utopian".into();
    out.push(p);
    out
}

/// Hand-built candidate that the search starts from.
pub fn strong0() -> Plan {
    let mut p = plan("fuerte0", cat(&[
        &["Utopian Curriculum", "Ecofeminist Curriculum", "Fanonist Curriculum", "Animal Liberationist Curriculum",
          "Cellular Meat", "Universal Family Planning", "Feminist Science and Technology Studies",
          "Vegetarian Mandate", "Vegan Mandate", "Reconcile Town and Country", "Compost", "Biochar",
          "Expand Recycling", "High-Density Batteries", "Continental Smart Grid", "Mass Electrification",
          "Food Waste Campaign", "Sewage Treatment Plants", "Green Hydrogen", "Electric-Arc Furnaces"],
        YIELD_TECH, &["Expand Public Transit", "Pedestrian and Bike-Friendly Cities", "Masculinity De-Tox",
        "Degrowth in Developed Regions", DAC, "Indigenous Sovereignty", "Reintroduce Apex Predators",
        "Ban High-Seas Fishing", "Phase Out Commercial Fishing", "Battery Storage Network"],
        SINKS, EFFIC, ESPERANTO,
    ]), [FUEL_GREEN, ELEC_GREEN, CROP_DENSE, MEAT_CELL]);
    p.fast = v(&["Cellular Meat", "High-Density Batteries", "Reconcile Town and Country", "Biochar", "Compost",
        "Food Waste Campaign", "(Mostly) Full Automation", "Agricultural Robotics", "Soil Fertility AI",
        "Expand Public Transit", "Pedestrian and Bike-Friendly Cities", DAC]);
    p.points = 4;
    p.fast_points = 10;
    p.remediate = 3;
    p.dac = 20;
    p.srm = true;
    p.srm_max = 1;
    p.srm_ext = 45.;
    p.gate_elec = true;
    p.grid_gate = 250.;
    p.smart = true;
    p.headroom = 1.0;
    p.coalition = true;
    p.top_up = true;
    p.use_rp = true;
    p.ally = "Utopian".into();
    p
}

