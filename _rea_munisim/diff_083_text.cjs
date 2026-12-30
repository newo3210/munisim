const fs = require("fs");
const a = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
const b = fs.readFileSync("v083/jugar-CThfPA4h.js", "utf8");

function strings(src) {
  const out = new Set();
  const re = /"([^"\\]|\\.){12,180}"/g;
  let m;
  while ((m = re.exec(src))) out.add(m[0]);
  return out;
}
const sa = strings(a);
const sb = strings(b);
const onlyOld = [...sa].filter((s) => !sb.has(s));
const onlyNew = [...sb].filter((s) => !sa.has(s));
console.log("only old", onlyOld.length, "only new", onlyNew.length);
console.log("\nOLD SAMPLE");
for (const s of onlyOld.slice(0, 40)) console.log(s);
console.log("\nNEW SAMPLE");
for (const s of onlyNew.slice(0, 60)) console.log(s);
