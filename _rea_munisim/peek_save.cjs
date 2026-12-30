const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
const uso = fs.readFileSync("assets/uso-Bc4yHDQV.js", "utf8");

function all(src, needle, max = 12) {
  const out = [];
  let i = 0;
  while ((i = src.indexOf(needle, i)) !== -1 && out.length < max) {
    out.push({ i, slice: src.slice(Math.max(0, i - 80), i + 220) });
    i += needle.length;
  }
  return out;
}

const needles = [
  "munisim.partida",
  "partida.",
  "guardar",
  "localStorage",
  "indexedDB",
  "IDB",
  "nube",
  "cloud",
  "/api/",
];
for (const n of needles) {
  console.log("\n==== jugar", n, "count", s.split(n).length - 1);
  for (const h of all(s, n, 4)) console.log("---", h.i, "\n", h.slice);
}

console.log("\n==== USO nube/partida ====");
for (const n of ["nube", "partida", "guardar", "/api/", "localStorage"]) {
  console.log("\n--", n, uso.split(n).length - 1);
  for (const h of all(uso, n, 5)) console.log(h.slice, "\n");
}
