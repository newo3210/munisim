const fs = require("fs");
const files = ["assets/uso-Bc4yHDQV.js", "assets/jugar-Dfv5aqPm.js", "home.html", "jugar/index.html"];
for (const f of files) {
  const s = fs.readFileSync(f, "utf8");
  const hits = [...s.matchAll(/0\.1\.\d+/g)].map((m) => m[0]);
  console.log(f, [...new Set(hits)].slice(0, 8), "Ramasoft", s.includes("Ramasoft"));
}
