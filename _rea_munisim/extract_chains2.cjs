const k = require("./extract/var_kg.json");
for (const e of k) {
  for (const d of e.derivados || []) {
    if (d.evento === "nota-diario" || String(d.evento).startsWith("protesta") || String(d.evento).includes("asamblea")) {
      console.log(e.id, "->", d.evento, d.dias, d.si);
    }
  }
}
const parents = ["robo", "incendio", "basural"];
for (const e of k) {
  const linesHint = (e.derivados || []).some(d => d.evento === "nota-diario");
  if (linesHint) console.log("NOTA PARENT", e.id, e.title);
}
