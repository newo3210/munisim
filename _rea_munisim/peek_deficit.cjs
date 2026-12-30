const fs = require("fs");
const t = fs.readFileSync("v083/jugar-CThfPA4h.js", "utf8");
const i = t.indexOf("isInDeficit");
console.log("count", t.split("isInDeficit").length - 1);
let from = 0;
for (let n = 0; n < 5; n++) {
  const at = t.indexOf("isInDeficit", from);
  if (at < 0) break;
  console.log("\n@", at, t.slice(at, at + 180));
  from = at + 10;
}
const j = t.indexOf("balance:");
// vars getter
const k = t.indexOf("balance:this");
console.log("\nbalance:this", k, k >= 0 ? t.slice(k - 80, k + 160) : "");
const m = t.indexOf("get balance");
console.log("get balance", m, m >= 0 ? t.slice(m, m + 160) : "");
