const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
const i = s.indexOf("n0={municipio:");
console.log(s.slice(i, i + 1800));
console.log("\n==== keys ciudad/santafe/cordoba ====");
for (const k of ["ciudad:", "municipio-santafe", "municipio-cordoba", '"municipio-santafe"', "santafe", "cordoba:"]) {
  console.log(k, s.indexOf(k));
}
const j = s.indexOf("ciudad:{terminos");
console.log("\n==== ciudad ====");
console.log(s.slice(j, j + 700));
