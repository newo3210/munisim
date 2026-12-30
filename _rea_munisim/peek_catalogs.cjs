const fs = require("fs");
const s = fs.readFileSync("assets/jugar-Dfv5aqPm.js", "utf8");

function sliceAssign(name, n = 400) {
  const i = s.indexOf(name + "=");
  if (i < 0) return name + " missing";
  return s.slice(i, i + n);
}

const names = [
  "of",
  "zf",
  "Df",
  "Ff",
  "i9",
  "g9",
  "iy",
  "U8",
  "A9",
  "Qg",
  "Xg",
  "bd",
  "F9",
  "B9",
  "k9",
];
for (const n of names) {
  console.log("\n==== " + n + " ====");
  console.log(sliceAssign(n, 280));
}

const needles = [
  "jurisdicciones",
  "municipio-santafe",
  "municipio-cordoba",
  "accounts.google.com",
  "munisim.",
  "localStorage",
  "catastrofes.json",
  "elenco.json",
  "Gabinete",
  "Rosca",
  "Acciones",
];
for (const n of needles) {
  let c = 0;
  let i = 0;
  while ((i = s.indexOf(n, i)) !== -1) {
    c++;
    i += n.length;
  }
  console.log("count", n, c);
}
