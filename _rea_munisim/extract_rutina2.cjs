const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
function sliceAt(label, needle, after) {
  const i = s.indexOf(needle);
  console.log("\n####", label, i);
  if (i < 0) return;
  console.log(s.slice(i, i + after));
}
sliceAt("resolver body", "resolver(e){const o=this.d,", 2200);
sliceAt("delegacion object", "delegacion:{dias", 900);
sliceAt("pesoPolitico cfg", "pesoPolitico:{", 400);
sliceAt("ajustesGabinete use", "ajustesGabinete", 500);
sliceAt("sesgo gabinete field", "gabinete:{", 400);
sliceAt("Ed modifiers", "function Ed(", 700);
sliceAt("getGestion wire", "getGestion:", 400);
sliceAt("getPesoPolitico wire", "getPesoPolitico:", 300);
sliceAt("elenco deriva", "deriva:", 250);
sliceAt("relacion enojo", "reclamoEnojo", 400);
sliceAt("referentes lealtad", "derivaLealtad", 500);
sliceAt("aliados bloque", "aliados", 200);
