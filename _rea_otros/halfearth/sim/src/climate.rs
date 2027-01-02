//! Climate backends: the real Hector WASM (through hector.mjs) and a fitted emulator.
use serde::{Deserialize, Serialize};
use std::io::{BufRead, BufReader, Write};
use std::process::{Child, ChildStdin, ChildStdout, Command, Stdio};

pub struct Hector {
    child: Child,
    tx: ChildStdin,
    rx: BufReader<ChildStdout>,
}

impl Hector {
    pub fn spawn() -> Self {
        let mut child = Command::new("node")
            .args(["hector.mjs", "serve"])
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
            .expect("node hector.mjs (run from sim/)");
        let tx = child.stdin.take().unwrap();
        let rx = BufReader::new(child.stdout.take().unwrap());
        Hector { child, tx, rx }
    }
    fn ask(&mut self, cmd: &str) -> String {
        writeln!(self.tx, "{cmd}").unwrap();
        self.tx.flush().unwrap();
        let mut s = String::new();
        self.rx.read_line(&mut s).unwrap();
        let s = s.trim().to_string();
        assert!(!s.is_empty() && !s.starts_with("err"), "hector bridge: {s}");
        s
    }
    pub fn batch(&mut self, rows: &[[f64; 3]]) -> Option<Vec<f64>> {
        let r = self.ask(&format!("batch {}", serde_json::to_string(rows).unwrap()));
        serde_json::from_str(&r).unwrap()
    }
}
impl Drop for Hector {
    fn drop(&mut self) {
        let _ = self.child.kill();
    }
}

/// Linear-in-features emulator of Hector's Tgav for 2022..2084.
#[derive(Serialize, Deserialize, Clone)]
pub struct Emulator {
    pub base: Vec<f64>,
    pub w: Vec<f64>,
}

pub const TAUS: [[f64; 4]; 3] = [[1.5, 5., 18., 1e9], [2., 6., 12., 30.], [3., 10., 40., 1e9]];
pub const NF: usize = 20;

#[derive(Clone, Default)]
pub struct EmuState {
    pub t: usize,
    pub x: [[f64; 4]; 3],
}

pub fn features(st: &mut EmuState, e: [f64; 3]) -> [f64; NF] {
    let u = [e[0], e[1] / 100., e[2] / 10.];
    let mut f = [0.; NF];
    let mut k = 0;
    for g in 0..3 {
        for j in 0..4 {
            let d = (-1. / TAUS[g][j]).exp();
            st.x[g][j] = st.x[g][j] * d + u[g];
            f[k] = st.x[g][j];
            k += 1;
        }
    }
    let c = st.x[0][3] / 100.;
    let m = st.x[1][2] / 10.;
    let tt = st.t as f64 / 60.;
    let extra = [c * c, c * c * c, m * m, c * m, c * tt, st.x[0][2] / 10. * c, (st.x[2][3] / 10.).powi(2), m * tt];
    f[12..].copy_from_slice(&extra);
    st.t += 1;
    f
}

impl Emulator {
    pub fn load() -> Self {
        serde_json::from_str(&std::fs::read_to_string("emulator.json").expect("run `hessim fit` first")).unwrap()
    }
    pub fn step(&self, st: &mut EmuState, e: [f64; 3]) -> f64 {
        let t = st.t.min(self.base.len() - 1);
        let f = features(st, e);
        self.base[t] + f.iter().zip(&self.w).map(|(a, b)| a * b).sum::<f64>()
    }
}

pub enum Climate<'a> {
    Real(&'a mut Hector, bool),
    Emu(&'a Emulator, EmuState),
}

impl Climate<'_> {
    pub fn start(&mut self) {
        match self {
            Climate::Real(h, failed) => {
                h.ask("new");
                *failed = false;
            }
            Climate::Emu(_, st) => *st = EmuState::default(),
        }
    }
    pub fn cycle(&mut self) {
        if let Climate::Real(h, false) = self {
            h.ask("cycle");
        }
    }
    pub fn failed(&self) -> bool {
        matches!(self, Climate::Real(_, true))
    }
    pub fn step(&mut self, e: [f64; 3]) -> f32 {
        match self {
            Climate::Real(h, failed) => {
                let r = h.ask(&format!("step {} {} {}", e[0], e[1], e[2]));
                if let Some(v) = r.strip_prefix("fail ") {
                    *failed = true;
                    v.parse().unwrap()
                } else {
                    r.parse().unwrap()
                }
            }
            Climate::Emu(m, st) => m.step(st, e) as f32,
        }
    }
}

/// Solve (A^T A + lambda I) w = A^T b with column scaling.
pub fn ridge(rows: &[[f64; NF]], y: &[f64], lambda: f64) -> Vec<f64> {
    let mut sc = [0.; NF];
    for r in rows {
        for j in 0..NF {
            sc[j] += r[j] * r[j];
        }
    }
    for s in sc.iter_mut() {
        *s = (*s / rows.len() as f64).sqrt().max(1e-9);
    }
    let mut a = vec![vec![0.; NF + 1]; NF];
    for (r, yy) in rows.iter().zip(y) {
        for i in 0..NF {
            let ri = r[i] / sc[i];
            for j in 0..NF {
                a[i][j] += ri * r[j] / sc[j];
            }
            a[i][NF] += ri * yy;
        }
    }
    for i in 0..NF {
        a[i][i] += lambda * rows.len() as f64;
    }
    for i in 0..NF {
        let p = (i..NF).max_by(|&x, &z| a[x][i].abs().total_cmp(&a[z][i].abs())).unwrap();
        a.swap(i, p);
        let d = a[i][i];
        for j in i..=NF {
            a[i][j] /= d;
        }
        for k in 0..NF {
            if k != i {
                let m = a[k][i];
                for j in i..=NF {
                    a[k][j] -= m * a[i][j];
                }
            }
        }
    }
    (0..NF).map(|i| a[i][NF] / sc[i]).collect()
}
