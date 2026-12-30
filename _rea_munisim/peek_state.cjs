const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");

function around(needle, n = 700) {
  const i = s.indexOf(needle);
  console.log("\n====", needle, i, "====");
  if (i >= 0) console.log(s.slice(i, i + n));
}

around("function Qd(", 900);
around("function Da(", 500);
around("state:", 200);
around("onMonthClosed", 400);
around("cerrarMes(", 400);
around("this.mandate", 300);

const i = s.indexOf("Hd=2,Fd=");
console.log("\n==== save helpers ====");
console.log(s.slice(i, i + 2200));

const j = s.indexOf("function Qd");
console.log("\n==== Qd full-ish ====");
console.log(s.slice(j, j + 1500));
