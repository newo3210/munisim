//! Fit the climate emulator on random emission paths run through the real Hector.
use crate::climate::*;
use serde_json::json;

pub const N: usize = 63;

fn path(rng: &mut fastrand::Rng, e0: [f64; 3]) -> Vec<[f64; 3]> {
    let mut u = |a: f64, b: f64| a + (b - a) * rng.f64();
    let kind = u(0., 1.);
    let delay = if u(0., 1.) < 0.5 { 0. } else { u(0., 30.) };
    let len = u(5., 50.);
    let (c1, m1, n1);
    if kind < 0.2 {
        c1 = u(8., 22.); m1 = u(250., 700.); n1 = u(6., 20.);
    } else if kind < 0.6 {
        c1 = u(-3., 8.); m1 = u(30., 400.); n1 = u(1., 12.);
    } else {
        c1 = u(-14., 0.); m1 = u(0., 300.); n1 = u(0., 10.);
    }
    let steps = u(0., 1.) < 0.5;
    let mid = u(-0.3, 0.4);
    (0..N).map(|t| {
        let mut f = ((t as f64 - delay) / len).clamp(0., 1.);
        if steps { f = (f * 5.).floor() / 5.; }
        let bump = 1. + mid * (std::f64::consts::PI * f).sin();
        [e0[0] + (c1 - e0[0]) * f + mid * 5. * (std::f64::consts::PI * f).sin(), (e0[1] + (m1 - e0[1]) * f) * bump, (e0[2] + (n1 - e0[2]) * f) * bump]
    }).collect()
}

pub fn fit(h: &mut Hector, e0: [f64; 3], n: usize) -> serde_json::Value {
    let base = h.batch(&vec![[0.; 3]; N]).unwrap();
    let mut rng = fastrand::Rng::with_seed(7);
    let (mut xs, mut ys) = (vec![], vec![]);
    let mut test = vec![];
    let mut fails = 0;
    for i in 0..n {
        let p = path(&mut rng, e0);
        let Some(t) = h.batch(&p) else { fails += 1; continue };
        if i % 5 == 4 {
            test.push((p, t));
            continue;
        }
        let mut st = EmuState::default();
        for k in 0..N {
            xs.push(features(&mut st, p[k]));
            ys.push(t[k] - base[k]);
        }
    }
    let em = Emulator { base, w: ridge(&xs, &ys, 1e-5) };
    let (mut se, mut mx, mut cnt) = (0f64, 0f64, 0);
    for (p, t) in &test {
        let mut st = EmuState::default();
        for k in 0..N {
            let d = em.step(&mut st, p[k]) - t[k];
            se += d * d;
            mx = mx.max(d.abs());
            cnt += 1;
        }
    }
    std::fs::write("emulator.json", serde_json::to_string(&em).unwrap()).unwrap();
    json!({"paths": n, "failed": fails, "test_paths": test.len(), "rmse": (se / cnt as f64).sqrt(), "max_abs": mx})
}

/// Hector response curves for fixed emission paths.
pub fn curves(h: &mut Hector, e0: [f64; 3]) -> serde_json::Value {
    let mut out = serde_json::Map::new();
    let mut add = |name: &str, f: &dyn Fn(usize) -> [f64; 3]| {
        let p: Vec<[f64; 3]> = (0..N).map(f).collect();
        if let Some(t) = h.batch(&p) {
            let peak = t.iter().cloned().fold(0., f64::max);
            let below = t.iter().position(|v| *v <= 1.).map(|i| 2023 + i);
            let pts: Vec<f64> = [2usize, 7, 17, 27, 37, 47, 57, 62].iter().map(|&i| (t[i] * 1000.).round() / 1000.).collect();
            out.insert(name.into(), json!({"first": t[0], "peak": peak, "below1": below, "pts": pts}));
        }
    };
    let sc = |k: f64| [e0[0] * k, e0[1] * k, e0[2] * k];
    add("const_1.0", &|_| sc(1.));
    add("const_1.5", &|_| sc(1.5));
    add("const_0.5", &|_| sc(0.5));
    add("zero_all", &|_| sc(0.));
    add("zero_co2", &|_| [0., e0[1], e0[2]]);
    add("zero_ch4", &|_| [e0[0], 0., e0[2]]);
    add("zero_n2o", &|_| [e0[0], e0[1], 0.]);
    for gt in [5., 10., 20., 30.] {
        add(&format!("net_-{gt}Gt_now"), &|_| [-gt * 12. / 44., e0[1] * 0.3, e0[2] * 0.5]);
    }
    for y in [10usize, 20, 30, 40] {
        add(&format!("linear_zero_{y}y"), &|t| sc((1. - (t + 1) as f64 / y as f64).max(0.)));
        for gt in [10., 20.] {
            add(&format!("linear_zero_{y}y_then_-{gt}Gt"), &|t| {
                let k = (1. - (t + 1) as f64 / y as f64).max(0.);
                if k > 0. { sc(k) } else { [-gt * 12. / 44., 0., 0.] }
            });
        }
    }
    add("pulse_+10Gt_1y", &|t| if t == 10 { [e0[0] + 10. * 12. / 44., e0[1], e0[2]] } else { e0 });
    out.insert("years".into(), json!([2025, 2030, 2040, 2050, 2060, 2070, 2080, 2085]));
    serde_json::Value::Object(out)
}
