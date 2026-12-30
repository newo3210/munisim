const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
const needles = [
  "pesoGabinete",
  "gestion_obras",
  "a medias",
  "resolvió",
  "rutinaPorMes",
  "elegirOpcion",
  "opcionRutina",
  "bien, ",
  "gobiernos",
  "afinidad",
  "eje",
  "pesoPolitico",
  "movilizaDesde",
  "porPuntoControl",
  "umbralVoto",
  "delegar",
  "delegadoA",
  "cobrabilidadPorGestionHacienda",
  "castigoDeficit",
];
for (const n of needles) {
  let i = 0, c = 0;
  const hits = [];
  while ((i = s.indexOf(n, i)) !== -1 && c < 3) {
    hits.push(i);
    i += n.length;
    c++;
  }
  console.log("\n##", n, "countSample", hits.join(","));
  for (const h of hits.slice(0, 2)) {
    console.log(s.slice(Math.max(0, h - 160), h + 280).replace(/\n/g, " "));
    console.log("---");
  }
}
