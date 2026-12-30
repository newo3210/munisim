const fs = require("fs");
const ev = JSON.parse(fs.readFileSync("extract/var_kg.json", "utf8"));
const d = {};
for (const e of ev) {
  const k = e.demanda || "(sin demanda)";
  d[k] = (d[k] || 0) + 1;
}
const kinds = {};
for (const e of ev) {
  for (const o of e.options || []) {
    for (const c of o.consequences || []) kinds[c.kind] = (kinds[c.kind] || 0) + 1;
  }
}
console.log(JSON.stringify({ demandas: d, consequenceKinds: kinds }, null, 2));
