const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
function sliceAt(label, needle, before, after) {
  const i = s.indexOf(needle);
  console.log("\n####", label, i);
  if (i < 0) return;
  console.log(s.slice(Math.max(0, i - before), i + after));
}
sliceAt("bonusRutina", "bonusRutina", 500, 700);
sliceAt("afinidad eje", "distanciaOpuesto", 80, 500);
sliceAt("afinidad calc", "function", 0, 0);
sliceAt("eje field use", ".eje", 40, 120);
let i = 0, n = 0;
console.log("\n#### all .eje");
while ((i = s.indexOf(".eje", i)) !== -1 && n < 12) {
  console.log(i, s.slice(i - 60, i + 80).replace(/\n/g, " "));
  i += 4;
  n++;
}
sliceAt("gabinete apply", "ajustesGabinete", 200, 200);
sliceAt("apply gabinete attrs", "gabinete[", 0, 80);
i = 0; n = 0;
console.log("\n#### ajustesGabinete all");
while ((i = s.indexOf("ajustesGabinete", i)) !== -1 && n < 8) {
  console.log("---", i);
  console.log(s.slice(i - 80, i + 280));
  i += 15;
  n++;
}
sliceAt("vote inclination", "porPuntoControl", 40, 500);
sliceAt("inclinacion", "inclinacion", 40, 400);
sliceAt("signoAlAzar", "signoAlAzar", 40, 400);
sliceAt("delegar rutina month", "delegarRutina", 40, 200);
sliceAt("openMonth rutina auto", "delegarRutina(", 20, 180);
sliceAt("gremio month", "gremio", 0, 80);
sliceAt("elenco efectos deltas", "deltas:", 0, 40);
