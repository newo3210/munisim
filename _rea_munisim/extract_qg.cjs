const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
const i = s.indexOf("qg=");
console.log(s.slice(i, i + 400));
const ids = [];
const re = /"id": "([^"]+)"/g;
const ev = JSON.parse(fs.readFileSync("extract/var_kg.json", "utf8"));
const rutina = ev.filter((e) => e.rutina).map((e) => e.id);
console.log("rutina", rutina.join(", "));
