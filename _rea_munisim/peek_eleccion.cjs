const fs = require("fs");
const t = fs.readFileSync("v083/jugar-CThfPA4h.js", "utf8");
const needles = [
  "mesesDeIngresoParaSano",
  "porPuntoIndice",
  "porPuntoFuerzaOposicion",
  "pesos:{aprobacion",
  "indiceEleccion",
  "function.*eleccion",
];
for (const n of needles) {
  const i = t.indexOf(n);
  console.log("\n==", n, i);
  if (i >= 0) console.log(t.slice(Math.max(0, i - 200), i + 500));
}
