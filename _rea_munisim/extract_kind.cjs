const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
for (const k of ["referente", "concejo", "oposicion", "gremio", "npcAttribute"]) {
  const needle = `kind==="${k}"`;
  const i = s.indexOf(needle);
  console.log("\n##", k, i);
  if (i >= 0) console.log(s.slice(i - 30, i + 220));
}
