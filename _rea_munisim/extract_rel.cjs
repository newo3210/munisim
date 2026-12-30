const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
function around(label, needle, before, after, nth = 0) {
  let i = -1;
  for (let k = 0; k <= nth; k++) i = s.indexOf(needle, i + 1);
  console.log("\n####", label, i);
  if (i < 0) return;
  console.log(s.slice(Math.max(0, i - before), i + after));
}
around("approval deps", "getPesoPolitico:()=>s.pesoPolitico", 500, 80);
around("initGabinete", "initGabinete(", 40, 700);
around("gestionPonderada call", "gestionPonderada(", 80, 200);
around("getGestion approval", "getGestion:()", 40, 120);
around("referente month", "derivaMensual", 40, 350, 1);
around("referente month 0", "movilizaDesde", 80, 400);
around("fondos monto", "porControl", 40, 450, 1);
around("elenco onMonth", "relacion", 0, 40);
around("efectos elenco", "reclamoEnojo", 200, 80);
around("gremio state", 'id="gremio"', 20, 400);
around("gremio class", "gremio", 0, 60, 20);
let i = 0, n = 0;
console.log("\n#### gremio id hits");
while ((i = s.indexOf('id="gremio"', i)) !== -1 && n < 3) {
  console.log(s.slice(i, i + 500));
  i += 10; n++;
}
i = 0; n = 0;
console.log("\n#### this.gremio");
while ((i = s.indexOf("this.gremio", i)) !== -1 && n < 6) {
  console.log("---", i, s.slice(i, i + 160));
  i += 10; n++;
}
around("delegarRutina call", ".delegarRutina(", 120, 80);
around("openMonth deleg", "rutina", 0, 40);
i = 0; n = 0;
console.log("\n#### delegarRutina calls");
while ((i = s.indexOf("delegarRutina(", i)) !== -1 && n < 6) {
  console.log("---", i, s.slice(i - 100, i + 80));
  i += 12; n++;
}
around("elenco deriva Ef", "Ef=", 0, 250);
around("elenco delta Sf", "Sf=", 0, 400);
around("elenco efectos qf", "qf=", 0, 500);
around("ideologia party", "ideologia", 40, 80);
i = 0; n = 0;
console.log("\n#### gabinete attribute add");
while ((i = s.indexOf("ajustesGabinete", i)) !== -1 && n < 6) {
  console.log("---", i, s.slice(i, i + 40));
  i += 14; n++;
}
around("initGabinete def", "initGabinete(e)", 20, 500);
around("apply ajuste", "for(const[o,a]of Object.entries(e", 0, 200);
