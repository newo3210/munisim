const fs = require("fs");
const t = fs.readFileSync("v083/jugar-CThfPA4h.js", "utf8");
for (const n of ["saldoInicial:6e9", "inicial:50", "value:1.35", "fuerzaInicial:40", 'id:"libertario"', "controlInicial"]) {
  console.log(n, t.includes(n));
}
