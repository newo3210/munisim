const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");

function dump(needle, after = 1800, before = 80) {
  const hits = [];
  let i = 0;
  while ((i = s.indexOf(needle, i)) !== -1 && hits.length < 6) {
    hits.push({ i, slice: s.slice(Math.max(0, i - before), i + after) });
    i += needle.length;
  }
  return hits;
}

const needles = [
  "cerrarMes",
  "Cerrar mes",
  'kind:"followUp"',
  "kind===\"followUp\"",
  'case"followUp"',
  "followUp",
  ".derivados",
  "derivados:",
  "latente",
  "historiasActivas",
  "si:\"pendiente\"",
  "si===\"pendiente\"",
  "opcion:",
  "onDay",
  "onMonthClosed",
  "this.clock",
  "saveState(){return",
];

const out = [];
for (const n of needles) {
  const hits = dump(n, n === "saveState(){return" ? 400 : 1200, 40);
  out.push(`\n######## ${n} count=${s.split(n).length - 1} shown=${hits.length}`);
  for (const h of hits) {
    out.push(`--- ${h.i}`);
    out.push(h.slice);
  }
}
fs.writeFileSync("extract/engine_slices.txt", out.join("\n"));
console.log("wrote extract/engine_slices.txt", out.length);
