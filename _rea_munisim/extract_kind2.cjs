const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
for (const needle of ['"referente"', "case\"referente\"", "ajustarReferente", "referente(", ".lealtad"]) {
  console.log(needle, s.indexOf(needle));
}
let i = 0, n = 0;
while ((i = s.indexOf("ajustarReferente", i)) !== -1 && n < 3) {
  console.log("--- ajustar", i, s.slice(i - 40, i + 180));
  i += 12; n++;
}
i = 0; n = 0;
while ((i = s.indexOf("kind===\"referente\"", i)) !== -1 && n < 2) {
  console.log("kind", i);
  i += 8; n++;
}
// minified may use e.kind==="referente" already searched. try switch
for (const k of ["referente", "concejo", "oposicion", "gremio", "npcAttribute"]) {
  const a = s.indexOf(`case"${k}"`);
  const b = s.indexOf(`case "${k}"`);
  const c = s.indexOf(`${k}:`);
  console.log("case", k, a, b);
}
i = 0; n = 0;
const re = /case\"(referente|concejo|oposicion|gremio|npcAttribute)\"/g;
let m;
while ((m = re.exec(s)) && n < 12) {
  console.log(m[0], m.index, s.slice(m.index, m.index + 160));
  n++;
}
