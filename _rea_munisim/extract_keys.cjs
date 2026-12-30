const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
const uso = fs.readFileSync("assets/uso-Bc4yHDQV.js", "utf8");
const keys = new Set();
for (const src of [s, uso]) {
  const re = /munisim\.[A-Za-z0-9_.-]+/g;
  let m;
  while ((m = re.exec(src))) keys.add(m[0]);
}
console.log([...keys].sort().join("\n"));
const apis = new Set();
for (const src of [s, uso]) {
  const re = /["'`](\/?api\/[^"'`]+)["'`]/g;
  let m;
  while ((m = re.exec(src))) apis.add(m[1]);
  const re2 = /it\("(GET|POST|PUT|DELETE)","([^"]+)"/g;
  while ((m = re2.exec(src))) apis.add(`${m[1]} ${m[2]}`);
  const re3 = /g\("(GET|POST|PUT|DELETE)","([^"]+)"/g;
  while ((m = re3.exec(src))) apis.add(`${m[1]} ${m[2]}`);
}
console.log("\nAPIS");
console.log([...apis].sort().join("\n"));
