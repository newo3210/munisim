const fs = require("fs");
const t = fs.readFileSync("v083/jugar-CThfPA4h.js", "utf8");
const needles = [
  "porPuntoFuerzaOposicion",
  "mesesDeIngresoParaSano",
  "controlPorPuntoTasa",
  "topeSobreInflacion",
  "castigoDeficit",
  "pesoPolitico",
];
for (const n of needles) {
  let from = 0;
  let count = 0;
  while (count < 4) {
    const i = t.indexOf(n, from);
    if (i < 0) break;
    count++;
    from = i + n.length;
    // skip the catalog definition itself when the hit is the object literal
    const slice = t.slice(i, i + 80);
    console.log("\n==", n, "#" + count, i, slice.slice(0, 60));
    console.log(t.slice(Math.max(0, i - 280), i + 420));
  }
  if (!count) console.log("missing", n);
}
