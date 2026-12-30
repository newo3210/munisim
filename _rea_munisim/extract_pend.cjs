const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
for (const n of ["amarilloDias", "aprobacionPorDia", "multiplicadorCajoneado", "vencimiento:{", "rojoDias"]) {
  const i = s.indexOf(n);
  console.log("\n====", n, i, "====");
  if (i >= 0) console.log(s.slice(Math.max(0, i - 120), i + 280));
}
