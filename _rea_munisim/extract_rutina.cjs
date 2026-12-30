const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
function dump(label, needle, before = 40, after = 900) {
  let i = 0, n = 0;
  console.log("\n####", label);
  while ((i = s.indexOf(needle, i)) !== -1 && n < 4) {
    console.log("---", i);
    console.log(s.slice(Math.max(0, i - before), i + after));
    i += needle.length;
    n++;
  }
  if (n === 0) console.log("missing");
}
dump("calidad bien", 'calidad:"bien"');
dump("calidad=", "calidad:");
dump("getGestion method", "getGestion(");
dump("getPesoPolitico method", "getPesoPolitico(");
dump("resolverDelegado", "delegadoHasta");
dump("sesgos find", "sesgos.find");
dump("setup.sesgo", "setup.sesgo");
dump("apply sesgo gabinete", ".gabinete");
dump("transferencias formula", "transferenciasBase");
dump("delegacion cfg", "delegacion:{");
dump("corrupcion", "corrupcion");
