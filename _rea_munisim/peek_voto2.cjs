const fs = require("fs");
const t = fs.readFileSync("v083/jugar-CThfPA4h.js", "utf8");
const out = [];
function hits(n, max = 6) {
  let from = 0;
  let c = 0;
  while (c < max) {
    const i = t.indexOf(n, from);
    if (i < 0) break;
    c++;
    from = i + n.length;
    out.push(`\n== ${n} #${c} @${i}\n` + t.slice(Math.max(0, i - 180), i + 260));
  }
  if (!c) out.push("missing " + n);
}
hits("mesesDeIngresoParaSano");
hits("porPuntoFuerzaOposicion");
hits(".pesos.aprobacion");
hits("pesos.presupuesto");
hits("indicePresupuesto");
hits("cajaSana");
fs.writeFileSync("extract/voto_slices.txt", out.join("\n"));
console.log("wrote", out.length);
