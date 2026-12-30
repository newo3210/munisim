const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
const uso = fs.readFileSync("assets/uso-Bc4yHDQV.js", "utf8");

function around(src, needle, before = 120, after = 900) {
  const i = src.indexOf(needle);
  if (i < 0) return { needle, index: -1 };
  return {
    needle,
    index: i,
    slice: src.slice(Math.max(0, i - before), i + after),
  };
}

function count(src, needle) {
  return src.split(needle).length - 1;
}

const needles = [
  "munisim.partida",
  "Hd=2",
  "function Qd(",
  "function Da(",
  "function Wd(",
  "saveState(",
  "derivados",
  "followUp",
  "latente",
  "historiasActivas",
  "Cerrar mes",
  "cerrarMes",
  "onMonth",
  "advanceDays",
  "avanzarDias",
  "indexedDB",
  "localStorage",
  "/api/partidas",
  "munisim.nube",
  "munisim.seguirPartida",
];

const report = {
  counts: Object.fromEntries(needles.map((n) => [n, { jugar: count(s, n), uso: count(uso, n) }])),
  slices: {},
};

for (const n of [
  "Hd=2",
  "function Qd(",
  "function Da(",
  "function Wd(",
  "saveState(){",
  "saveState()",
  "derivados",
  "followUp",
  "latente",
  "historiasActivas",
  "Cerrar mes",
  "/api/partidas",
  "munisim.nube",
  "munisim.seguirPartida",
]) {
  report.slices[n] = around(s.includes(n) ? s : uso, n, 80, 1400);
}

fs.writeFileSync("extract/runtime_slices.json", JSON.stringify(report, null, 2));

const out = [];
out.push("COUNTS");
for (const [k, v] of Object.entries(report.counts)) {
  if (v.jugar || v.uso) out.push(`${k}: jugar=${v.jugar} uso=${v.uso}`);
}
for (const [k, v] of Object.entries(report.slices)) {
  out.push(`\n==== ${k} @ ${v.index} ====`);
  out.push(v.slice || "(missing)");
}
fs.writeFileSync("extract/runtime_slices.txt", out.join("\n"));
console.log(out.slice(0, 40).join("\n"));
console.log("wrote extract/runtime_slices.txt");
