const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");

function around(needle, after = 1600, before = 60) {
  const i = s.indexOf(needle);
  console.log("\n====", needle, i, "====");
  if (i >= 0) console.log(s.slice(Math.max(0, i - before), i + after));
}

around('register("followUp"', 1800);
around(".followUps", 800);
around("this.followUps.push", 900);
around("kind===\"followUp\"", 500);
around("closeMonth(", 1200);
around("closeMonth(){", 1800);
around("onMonthClosed()", 900);
around("register(\"approval\"", 700);
around("register(\"budget\"", 700);
around("register(\"obra\"", 500);
around("eventsConfig", 800);
around("probabilidadMensual", 500);
around("maxPendientes", 400);

const kinds = new Set();
const re = /kind:"([a-zA-Z]+)"/g;
let m;
while ((m = re.exec(s))) kinds.add(m[1]);
console.log("\n==== consequence kinds ====");
console.log([...kinds].sort().join(", "));

const regs = [];
const re2 = /register\("([a-zA-Z]+)"/g;
while ((m = re2.exec(s))) regs.push(m[1]);
console.log("\n==== register handlers ====");
console.log([...new Set(regs)].join(", "));
