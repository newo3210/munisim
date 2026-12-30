const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
function around(label, needle, before, after) {
  const i = s.indexOf(needle);
  console.log("\n####", label, i);
  if (i < 0) return;
  console.log(s.slice(Math.max(0, i - before), i + after));
}
around("sens map i", "gestionPonderada(i)", 700, 40);
around("gestion compute", "suavizado", 80, 450);
around("generate gestion", "this.config.gestion", 40, 400);
around("referente onMonth", "movilizaDesde", 20, 80);
let i = 0, n = 0;
console.log("\n#### movilizaDesde uses");
while ((i = s.indexOf("movilizaDesde", i)) !== -1 && n < 4) {
  console.log("---", i);
  console.log(s.slice(i - 40, i + 700));
  i += 12; n++;
}
i = 0; n = 0;
console.log("\n#### pasaOposicion");
while ((i = s.indexOf("pasaOposicion", i)) !== -1 && n < 3) {
  console.log("---", i);
  console.log(s.slice(i - 80, i + 400));
  i += 12; n++;
}
around("fondo multiplicador", "afinidad.find", 40, 700);
around("gremio delta", "paro-recoleccion", 40, 200);
around("gremio tick", "gremio", 30, 120);
i = 0; n = 0;
console.log("\n#### kind gremio apply");
while ((i = s.indexOf('kind==="gremio"', i)) !== -1 && n < 3) {
  console.log("---", i, s.slice(i - 40, i + 220));
  i += 14; n++;
}
i = 0; n = 0;
console.log("\n#### gremio state field");
while ((i = s.indexOf(".gremio", i)) !== -1 && n < 8) {
  console.log("---", i, s.slice(i - 50, i + 90).replace(/\s+/g, " "));
  i += 7; n++;
}
around("concejo month deriva", "derivaMensual", 20, 40);
i = 0; n = 0;
console.log("\n#### concejo deriva use");
while ((i = s.indexOf("this.cfg.concejo.derivaMensual", i)) !== -1 && n < 3) {
  console.log("---", i, s.slice(i - 60, i + 280));
  i += 20; n++;
}
around("oposicion month", "porPuntoAprobacionBajo50", 40, 80);
i = 0; n = 0;
while ((i = s.indexOf("porPuntoAprobacionBajo50", i)) !== -1 && n < 2) {
  console.log("\n#### opos crece", i);
  console.log(s.slice(i - 120, i + 350));
  i += 20; n++;
}
around("rinde decisiones apply", "rindeDecisiones", 40, 250);
i = 0; n = 0;
while ((i = s.indexOf("rindeDecisiones", i)) !== -1 && n < 3) {
  console.log("\n#### rinde use", i, s.slice(Math.max(0, i - 80), i + 200));
  i += 14; n++;
}
around("gobiernaArriba", "gobiernaArriba", 60, 200);
around("funding sensibilidad", "sensibilidad", 40, 180);
