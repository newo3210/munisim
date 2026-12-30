const fs = require("fs");
const path = require("path");
const root = __dirname;
const events = JSON.parse(fs.readFileSync(path.join(root, "extract/var_kg.json"), "utf8"));
const bundle = fs.readFileSync(path.join(root, "assets/jugar-Dfv5aqPm.js"), "utf8");

const followUps = [];
const historias = [];
const consecuencias = {};
for (const ev of events) {
  if (ev.historia) historias.push({ id: ev.id, title: ev.title, secretaria: ev.secretaria });
  const opts = [...(ev.options || []), ...((ev.pasado && ev.pasado.options) || [])];
  for (const opt of opts) {
    for (const c of opt.consequences || []) {
      consecuencias[c.kind] = (consecuencias[c.kind] || 0) + 1;
      if (c.kind === "followUp") {
        followUps.push({
          from: ev.id,
          option: opt.id,
          to: c.templateId || c.id || c.eventId || JSON.stringify(c),
          raw: c,
        });
      }
    }
  }
  for (const c of ev.ignorar || []) {
    consecuencias["ignorar:" + c.kind] = (consecuencias["ignorar:" + c.kind] || 0) + 1;
  }
}

const needles = [
  "munisim.partida",
  "JSON.stringify",
  "cerrarMes",
  "Cerrar mes",
  "followUp",
  "guardarPartida",
  "serializ",
  "indexedDB",
  "localStorage.setItem",
  "nube",
];
const hits = {};
for (const n of needles) {
  const idxs = [];
  let i = 0;
  while ((i = bundle.indexOf(n, i)) !== -1 && idxs.length < 8) {
    idxs.push(i);
    i += n.length;
  }
  hits[n] = { count: (bundle.split(n).length - 1), idxs };
}

function sliceAround(idx, before = 120, after = 400) {
  return bundle.slice(Math.max(0, idx - before), idx + after);
}

const slices = {};
for (const n of ["munisim.partida", "cerrarMes", "followUp", "localStorage.setItem"]) {
  slices[n] = (hits[n].idxs || []).slice(0, 3).map((i) => sliceAround(i));
}

const out = {
  events: events.length,
  followUps,
  historias,
  consecuencias,
  hits,
  slices,
};
fs.writeFileSync(path.join(root, "extract/sim_index.json"), JSON.stringify(out, null, 2));
console.log("events", events.length);
console.log("followUps", followUps.length);
console.log("historias", historias.length);
console.log("kinds", consecuencias);
console.log("partida hits", hits["munisim.partida"]);
console.log("cerrarMes hits", hits.cerrarMes);
console.log("setItem hits", hits["localStorage.setItem"]);
