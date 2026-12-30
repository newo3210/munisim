const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");
function around(needle, after = 1400) {
  let i = 0, n = 0;
  while ((i = s.indexOf(needle, i)) !== -1 && n < 4) {
    console.log("\n====", needle, i, "====");
    console.log(s.slice(i, i + after));
    i += needle.length;
    n++;
  }
}
around("munisim.nube");
around('"/api/');
around("api/partidas");
around("partidas");
around("Google");
around("indexedDB");
around("sessionStorage");
around("munisim.");
