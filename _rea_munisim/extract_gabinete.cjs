const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
function dump(label, needle, before = 80, after = 700) {
  const i = s.indexOf(needle);
  console.log("\n====", label, i, "====");
  if (i >= 0) console.log(s.slice(Math.max(0, i - before), i + after));
}
dump("getGestion", "getGestion(");
dump("getGestion def", "getGestion(){");
dump("getPesoPolitico", "getPesoPolitico(");
dump("resolverRutina", "resolverRutina");
dump("bien a medias", "a medias");
dump("elige opcion rutina", "rutina&&");
dump("secretario elige", "eligeOpcion");
dump("calidad rutina", "calidad");
dump("delegar dias", "dias(a)");
dump("secretarioPara", "secretarioPara(");
dump("sesgo apply", "sesgo");
dump("aplicarSesgo", "modificadores");
dump("transferencias control", "multiplicadorMinimo");
dump("elenco relacion", "relacion(");
dump("gremio bronca", "bronca");
