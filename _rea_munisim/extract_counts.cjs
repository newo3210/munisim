const fs = require("fs");
const events = JSON.parse(fs.readFileSync("extract/var_kg.json", "utf8"));
const chains = JSON.parse(fs.readFileSync("extract/chains.json", "utf8"));
const bySec = {};
let rutina = 0, historias = 0, weight0 = 0, conDerivados = 0, derivados = 0, follow = 0, conFollow = 0;
const historiasIds = new Set();
const derivadosList = [];
const followList = [];
for (const e of events) {
  const s = e.secretaria || "(sin secretaria)";
  bySec[s] = (bySec[s] || 0) + 1;
  if (e.rutina) rutina++;
  if (e.weight === 0) weight0++;
  if (e.historia) {
    historias++;
    historiasIds.add(e.historia.id);
  }
  if (e.derivados?.length) {
    conDerivados++;
    derivados += e.derivados.length;
    for (const d of e.derivados) derivadosList.push({ from: e.id, ...d });
  }
  for (const opt of e.options || []) {
    for (const c of opt.consequences || []) {
      if (c.kind === "followUp") {
        follow++;
        conFollow++;
        followList.push({ from: e.id, option: opt.id, to: c.templateId, inMonths: c.inMonths, chance: c.chance, latente: c.latente ?? null });
      }
    }
  }
}
const si = {};
for (const d of derivadosList) si[d.si || "(siempre)"] = (si[d.si || "(siempre)"] || 0) + 1;
console.log(JSON.stringify({
  events: events.length,
  bySec,
  rutina,
  weight0,
  historias,
  historiasIds: [...historiasIds],
  conDerivados,
  derivados,
  derivadoSi: si,
  followUps: follow,
  eventsWithFollow: new Set(followList.map((x) => x.from)).size,
  chainsTypes: Object.keys(chains),
  historiasChains: chains.historias?.length,
}, null, 2));
fs.writeFileSync("extract/play_stats.json", JSON.stringify({ bySec, derivadosList, followList }, null, 2));
