const fs = require("fs");
const path = require("path");
const jugarPath = path.join(process.argv[2], "assets", "jugar-Dfv5aqPm.js");
const text = fs.readFileSync(jugarPath, "utf8");
const outDir = process.argv[3];
fs.mkdirSync(outDir, { recursive: true });

function extractAround(needle, before=80, after=2500) {
  const i = text.indexOf(needle);
  if (i < 0) return null;
  return { index: i, snippet: text.slice(Math.max(0, i-before), Math.min(text.length, i+after)) };
}

const needles = [
  "rubros:",
  "sesgos:",
  "secretarias:",
  "atributos:",
  "obras:{",
  "proyectos:[",
  "operativos:{",
  "estrategias:",
  "bloques:[",
  "derrotas:",
  "anios:",
  "publicidad:{",
  "gestiones:{",
  "npc:{",
  "reclamo",
  "templates:",
  "eventos:",
  "Be={",
  "const Be=",
  "mesesMandato",
  "Phaser v",
  "firebase",
  "googleapis",
  "accounts.google",
  "supabase",
  "indexedDB",
  "WebGL",
];

const found = {};
for (const n of needles) {
  const idx = text.indexOf(n);
  found[n] = idx;
}

fs.writeFileSync(path.join(outDir, "needles.json"), JSON.stringify(found, null, 2));

// Collect catalog-like arrays: id + nombre nearby
const catalogs = [];
const re = /(?:const|let|var)?\s*([A-Za-z_$][\w$]*)\s*=\s*(\[[\s\S]{20,80000}?\])/g;
// too greedy/slow; instead scan for {id:"...",nombre:"..."}
const items = [];
const itemRe = /\{id:"([^"]+)",(?:icono:"([^"]*)",)?nombre:"([^"]+)"([^}]{0,400})\}/g;
let m;
while ((m = itemRe.exec(text))) {
  items.push({ id: m[1], icono: m[2] || null, nombre: m[3], rest: m[4].slice(0, 300), at: m.index });
}
fs.writeFileSync(path.join(outDir, "id_nombre_items.json"), JSON.stringify(items, null, 2));

// secretaria ids
const sec = new Set();
const secRe = /secretaria:"([^"]+)"/g;
while ((m = secRe.exec(text))) sec.add(m[1]);

const rubro = new Set();
const rubroRe = /rubro:"([^"]+)"/g;
while ((m = rubroRe.exec(text))) rubro.add(m[1]);

const categorias = new Set();
const catRe = /categoria:"([^"]+)"/g;
while ((m = catRe.exec(text))) categorias.add(m[1]);

const grupos = new Set();
const gRe = /grupo:"([^"]+)"/g;
while ((m = gRe.exec(text))) grupos.add(m[1]);

const areas = [];
const areaRe = /\{id:"([^"]+)",nombre:"([^"]+)",secretaria:"([^"]+)"/g;
while ((m = areaRe.exec(text))) areas.push({id:m[1], nombre:m[2], secretaria:m[3]});

fs.writeFileSync(path.join(outDir, "sets.json"), JSON.stringify({
  secretarias: [...sec],
  rubros: [...rubro],
  categorias: [...categorias],
  grupos: [...grupos],
  areas,
  itemCount: items.length
}, null, 2));

console.log("items", items.length);
console.log("secretarias", [...sec]);
console.log("rubros", [...rubro]);
console.log("categorias", [...categorias]);
console.log("grupos", [...grupos]);
console.log("needles", found);
