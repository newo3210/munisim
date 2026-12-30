const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
function around(label, at, before, after) {
  console.log("\n####", label, at);
  console.log(s.slice(Math.max(0, at - before), at + after));
}
const gp = s.indexOf("gestionPonderada(i)");
// find last assignment to i before that call within 4000 chars
const window = s.slice(gp - 4000, gp);
const matches = [...window.matchAll(/[,;{]i=/g)];
console.log("i assignments in window", matches.map(m => m.index));
if (matches.length) {
  const at = gp - 4000 + matches[matches.length - 1].index;
  around("i def", at, 20, 220);
}
around("referente month loop", s.indexOf("lealtad>=a.movilizaDesde") - 900, 0, 1100);
around("fund amount", s.indexOf("porControl") > 0 ? s.lastIndexOf("porControl") : 0, 40, 500);
let i = 0, n = 0;
console.log("\n#### porControl uses");
while ((i = s.indexOf("porControl", i)) !== -1 && n < 4) {
  console.log("---", i, s.slice(i - 80, i + 280));
  i += 10; n++;
}
i = 0; n = 0;
console.log("\n#### gremio cfg");
while ((i = s.indexOf("gremio:{", i)) !== -1 && n < 3) {
  console.log("---", i, s.slice(i, i + 450));
  i += 8; n++;
}
i = 0; n = 0;
console.log("\n#### concejo lealtad drift");
while ((i = s.indexOf("concejo.deriva", i)) !== -1 && n < 3) {
  console.log("---", i, s.slice(i - 40, i + 250));
  i += 12; n++;
}
i = 0; n = 0;
console.log("\n#### derivaMensual politics");
while ((i = s.indexOf("cfg.referentes.derivaMensual", i)) !== -1 && n < 3) {
  console.log("---", i, s.slice(i - 80, i + 350));
  i += 20; n++;
}
around("Gs funding", s.indexOf("function Gs("), 0, 280);
around("gobierna arriba use", s.indexOf("gobiernaArriba"), 40, 220);
i = 0; n = 0;
while ((i = s.indexOf("gobiernaArriba", i)) !== -1 && n < 4) {
  console.log("\n#### gobierna", i, s.slice(i - 60, i + 180));
  i += 14; n++;
}
around("rinde apply body", s.indexOf("rindeDecisiones??1"), 80, 280);
around("kind referente apply", s.indexOf('kind==="referente"'), 20, 180);
i = 0; n = 0;
while ((i = s.indexOf('kind==="gremio"', i)) !== -1 && n < 2) {
  console.log("\n#### gremio kind", i, s.slice(i - 20, i + 200));
  i += 10; n++;
}
i = 0; n = 0;
while ((i = s.indexOf("gremio.delta", i)) !== -1 && n < 3) {
  console.log("\n#### gremio.delta", i, s.slice(i - 40, i + 160));
  i += 10; n++;
}
around("gremio class start", s.indexOf('gremio-asamblea")&&(this.s.asamblea=!0)') - 500, 0, 700);
