const fs = require("fs");
const a = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
const b = fs.readFileSync("v083/jugar-CThfPA4h.js", "utf8");
console.log({ oldBytes: a.length, newBytes: b.length, same: a === b });

const needles = [
  "0.1.82",
  "0.1.83",
  "pesoGabinete",
  "castigoDeficit",
  "rindeDecisiones",
  "bonusRutina",
  "umbrales:{bien:58,mal:42}",
  "derivaMensual:-3",
  "movilizaDesde:70",
  "porPuntoControl:.4",
  "distanciaOpuesto:2",
  "gestionPonderada",
  "cobrabilidadPorGestionHacienda",
  "saldoInicial:6e9",
  "coparticipacion:{mensual:55e8",
  "id:\"pluviales\"",
  "costo:42e7",
  "protesta-agua",
  "nota-diario",
  "sesgo:\"radical\"",
  "approval.inicial",
];
for (const n of needles) {
  console.log(JSON.stringify(n), "old", a.includes(n), "new", b.includes(n));
}

function around(src, needle, n = 180) {
  const i = src.indexOf(needle);
  if (i < 0) return null;
  return src.slice(i, i + n);
}
for (const n of ["pesoGabinete:.8", "deriva:.12", "bonusRutina:12", "umbrales:{bien:", "getTargets(){", "resolver(e){const o=this.d"]) {
  const oa = around(a, n);
  const ob = around(b, n);
  console.log("\n==", n, "same", oa === ob);
  if (oa !== ob) {
    console.log("OLD", oa);
    console.log("NEW", ob);
  }
}
