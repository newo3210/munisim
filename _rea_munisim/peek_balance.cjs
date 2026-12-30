const fs = require("fs");
const t = fs.readFileSync("v083/jugar-CThfPA4h.js", "utf8");
const needles = ["balance:", "vars.balance", "deficit", "castigoDeficit", "ajusteVotos"];
const out = [];
for (const n of needles) {
  let from = 0;
  let c = 0;
  while (c < 3) {
    const i = t.indexOf(n, from);
    if (i < 0) break;
    c++;
    from = i + n.length;
    out.push(`\n== ${n} #${c} @${i}\n` + t.slice(Math.max(0, i - 120), i + 220));
  }
}
fs.writeFileSync("extract/balance_slices.txt", out.join("\n"));
console.log("ok", out.length);
