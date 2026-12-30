const fs = require("fs");
const path = require("path");
const text = fs.readFileSync(path.join(process.argv[2], "assets", "jugar-Dfv5aqPm.js"), "utf8");
const outDir = process.argv[3];
fs.mkdirSync(outDir, { recursive: true });

function sliceAround(idx, before, after) {
  return text.slice(Math.max(0, idx - before), Math.min(text.length, idx + after));
}

const dumps = {
  rubros: sliceAround(874364, 200, 3500),
  obras: sliceAround(762299, 50, 8000),
  eventos: sliceAround(751200, 50, 4000),
  derrotas: sliceAround(854523, 50, 2500),
  anios: sliceAround(870277, 50, 2500),
  bloques: sliceAround(870863, 50, 2500),
  estrategias: sliceAround(872876, 50, 2000),
  mesesMandato: sliceAround(905885, 200, 1500),
  secretarias: sliceAround(1126077, 80, 4000),
  sesgos: sliceAround(1126167, 80, 2500),
  npc: sliceAround(1131300, 20, 3500),
  Be: sliceAround(1146368, 20, 4000),
  google: sliceAround(1381418, 200, 1500),
  operativos: sliceAround(2290309, 20, 2500),
};
for (const [k,v] of Object.entries(dumps)) {
  fs.writeFileSync(path.join(outDir, k + ".txt"), v);
}

// Extract obra types more carefully: look for rubro:"..."
const obras = [];
const obraRe = /\{id:"([^"]+)",icono:"([^"]*)",nombre:"([^"]+)"[\s\S]{0,500}?rubro:"([^"]+)"/g;
let m;
while ((m = obraRe.exec(text))) {
  obras.push({ id: m[1], icono: m[2], nombre: m[3], rubro: m[4] });
}
fs.writeFileSync(path.join(outDir, "obras.json"), JSON.stringify(obras, null, 2));

// reclamo-like: tipo reclamo catalogs often have area/secretaria
const reclamos = [];
const recRe = /\{id:"([^"]+)",(?:titulo|nombre|texto):"([^"]{0,180})"/g;
while ((m = recRe.exec(text))) {
  reclamos.push({ id: m[1], titulo: m[2], at: m.index });
}
fs.writeFileSync(path.join(outDir, "id_titulo.json"), JSON.stringify({ count: reclamos.length, sample: reclamos.slice(0, 80), ids: reclamos.map(x => x.id) }, null, 2));

// unique id prefixes
const prefixes = {};
for (const it of reclamos) {
  const p = it.id.split(/[-_.]/)[0];
  prefixes[p] = (prefixes[p] || 0) + 1;
}

// secretaria catalog objects
const secs = [];
const secObj = /\{id:"([^"]+)",nombre:"([^"]+)",corto:"([^"]*)"/g;
while ((m = secObj.exec(text))) secs.push({id:m[1], nombre:m[2], corto:m[3], at:m.index});

// atributos
const attrs = [];
const attrRe = /\{id:"([^"]+)",nombre:"([^"]+)",(?:descripcion|ayuda):"([^"]{0,200})"/g;
while ((m = attrRe.exec(text))) attrs.push({id:m[1], nombre:m[2], desc:m[3], at:m.index});

// event templates maybe {id:"bache"...
fs.writeFileSync(path.join(outDir, "more.json"), JSON.stringify({
  obraCount: obras.length,
  obrasByRubro: obras.reduce((a,o)=>{a[o.rubro]=(a[o.rubro]||0)+1; return a;}, {}),
  obras,
  prefixes,
  secs,
  attrs: attrs.slice(0, 80),
  attrCount: attrs.length
}, null, 2));

console.log("obras", obras.length, obras.map(o => o.rubro + ":" + o.id).join(", "));
console.log("secs", secs);
console.log("attrs", attrs.slice(0, 40));
console.log("prefixes", prefixes);
