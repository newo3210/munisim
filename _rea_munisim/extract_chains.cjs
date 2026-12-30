const fs = require("fs");
const events = JSON.parse(fs.readFileSync("extract/var_kg.json", "utf8"));
const byId = Object.fromEntries(events.map((e) => [e.id, e]));

const chains = [];
for (const ev of events) {
  if (ev.historia) {
    chains.push({
      type: "historia",
      id: ev.id,
      historia: ev.historia,
      title: ev.title,
      derivados: ev.derivados || [],
    });
  }
  if (ev.derivados) {
    chains.push({
      type: "derivados",
      id: ev.id,
      title: ev.title,
      derivados: ev.derivados,
    });
  }
}

const follow = [];
for (const ev of events) {
  for (const opt of ev.options || []) {
    for (const c of opt.consequences || []) {
      if (c.kind === "followUp") {
        follow.push({
          from: ev.id,
          fromTitle: ev.title,
          option: opt.id,
          optionLabel: opt.label,
          to: c.templateId,
          toTitle: byId[c.templateId]?.title || null,
          inMonths: c.inMonths ?? null,
          chance: c.chance ?? null,
          latente: c.latente ?? null,
        });
      }
    }
  }
}

const amenazas = events.filter((e) => String(e.id).startsWith("amenaza-")).map((e) => e.id);
const oposicion = events.filter((e) => String(e.id).startsWith("oposicion-")).map((e) => e.id);
const catastrofes = events.filter((e) => String(e.id).startsWith("catastrofe-")).map((e) => e.id);

fs.writeFileSync(
  "extract/chains.json",
  JSON.stringify({ historias: chains.filter((c) => c.type === "historia"), derivados: chains.filter((c) => c.type === "derivados"), follow, amenazas, oposicion, catastrofes }, null, 2)
);
console.log("historias", chains.filter((c) => c.type === "historia").length);
console.log("derivados events", chains.filter((c) => c.type === "derivados").length);
console.log("follow", follow.length);
console.log(follow.map((f) => `${f.from}/${f.option} -> ${f.to} (${f.inMonths}m, p=${f.chance})`).join("\n"));
