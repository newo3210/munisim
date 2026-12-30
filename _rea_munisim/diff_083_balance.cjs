const fs = require("fs");
const a = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
const b = fs.readFileSync("v083/jugar-CThfPA4h.js", "utf8");
function grab(src, needle, n) {
  const i = src.indexOf(needle);
  return i < 0 ? null : src.slice(i, i + n);
}
const checks = [
  ["delegacion", "bonusRutina:12", 20],
  ["aprobacion", "pesoGabinete:.8", 40],
  ["caja", "saldoInicial:6e9", 80],
  ["referentes", "lealtadInicial:[38,72]", 80],
  ["concejo", "umbralVoto:50", 60],
  ["oposicion", "fuerzaInicial:40", 40],
  ["pluviales", 'id:"pluviales"', 120],
  ["radical", 'id:"radical"', 220],
  ["libertario caja", 'path:"budget.saldoInicial",op:"mul",value:1.35', 20],
  ["rutina ritmo", "rutinaPorMesMin:4", 40],
];
for (const [label, needle, n] of checks) {
  const oa = grab(a, needle, n);
  const ob = grab(b, needle, n);
  console.log(label, oa === ob ? "igual" : "CAMBIO");
  if (oa !== ob) {
    console.log("  old", oa);
    console.log("  new", ob);
  }
}
const eventsOld = (a.match(/id:"[a-z0-9-]+",/g) || []).length;
console.log("id tokens", (a.match(/id:"/g) || []).length, (b.match(/id:"/g) || []).length);
