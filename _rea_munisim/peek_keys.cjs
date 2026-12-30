const fs = require("fs");
const files = [
  "assets/jugar-Dfv5aqPm.js",
  "assets/uso-Bc4yHDQV.js",
  "assets/municipios-DC72-wqP.js",
  "assets/votacion-CEeNnMTT.js",
  "assets/sitio-DVG6KqKS.js",
];
const keys = new Set();
const apis = new Set();
for (const f of files) {
  const s = fs.readFileSync(f, "utf8");
  for (const m of s.matchAll(/munisim\.[A-Za-z0-9_.-]+/g)) keys.add(m[0]);
  for (const m of s.matchAll(/\/api\/[A-Za-z0-9_/?=-]+/g)) apis.add(m[0]);
  for (const m of s.matchAll(/`\/api\/\$\{[^}]+\}`/g)) apis.add(m[0]);
  for (const m of s.matchAll(/["'`](uso|salas|nube|partida|traspaso|voto|cafecito|guardar|cargar)["'`]/g)) {
    apis.add("token:" + m[1]);
  }
}
console.log("KEYS");
console.log([...keys].sort().join("\n"));
console.log("\nAPIS");
console.log([...apis].sort().join("\n"));
