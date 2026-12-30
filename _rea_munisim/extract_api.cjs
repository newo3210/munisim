const fs = require("fs");
for (const f of ["assets/uso-Bc4yHDQV.js", "assets/jugar-Dfv5aqPm.js", "mudanza.js"]) {
  const s = fs.readFileSync(f, "utf8");
  const hits = [...s.matchAll(/\/api\/[A-Za-z0-9_/?=.-]+/g)].map((m) => m[0]);
  const dyn = [...s.matchAll(/`\/api\/\$\{[^}]+\}`/g)].map((m) => m[0]);
  console.log("\n", f);
  console.log("literal", [...new Set(hits)].slice(0, 30));
  console.log("dyn", [...new Set(dyn)]);
  for (const n of ["\"uso\"", "\"opinion\"", "\"partidas\"", "\"sesion\"", "\"salas\"", "\"traspaso\""]) {
    console.log(n, s.includes(n));
  }
}
