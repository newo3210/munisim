const fs = require("fs");
const path = require("path");
const text = fs.readFileSync(path.join(__dirname, "assets", "jugar-Dfv5aqPm.js"), "utf8");
const outDir = path.join(__dirname, "extract");

function findAssign(name) {
  const pats = [
    new RegExp(`(?:const|let|var)\\s+${name.replace("$", "\\$")}\\s*=`),
    new RegExp(`(?:^|[,;{])${name.replace("$", "\\$")}=`),
  ];
  for (const re of pats) {
    const m = re.exec(text);
    if (m) return m.index + m[0].length;
  }
  return -1;
}

function extractLiteral(start) {
  let i = start;
  while (i < text.length && /\s/.test(text[i])) i++;
  const open = text[i];
  if (open !== "{" && open !== "[") {
    return { start: i, end: Math.min(text.length, i + 120), raw: text.slice(i, i + 120), kind: "other" };
  }
  let depth = 0, inStr = null, esc = false;
  for (let j = i; j < text.length; j++) {
    const c = text[j];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (c === "\\") { esc = true; continue; }
      if (c === inStr) inStr = null;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") { inStr = c; continue; }
    if (c === "{" || c === "[") depth++;
    else if (c === "}" || c === "]") {
      depth--;
      if (depth === 0) return { start: i, end: j + 1, raw: text.slice(i, j + 1), kind: open };
    }
  }
  return null;
}

const wanted = [
  "af", "jf", "Of", "W8", "y9", "_8", "ay", "$9", "U9", "Uf", "s9", "ug", "Kg", "$d",
  "zf", "Df", "Ff", "of", "A9", "U8", "iy", "B9", "F9", "cg", "i9", "g9", "Eg", "Xg",
  "Sf", "Pf", "Ef", "qf", "wf", "kf", "$f", "Tf", "Lf", "Rf", "If",
  "Bf", "Vf", "Nf", "_f", "Gf", "Hf",
  "W9", "Q9", "K9", "J9", "Z9", "Y9", "X9", "eg", "og", "ag", "tg", "ng", "ig", "sg",
];

const env = {};
const report = {};
for (const n of wanted) {
  const idx = findAssign(n);
  if (idx < 0) {
    report[n] = { error: "missing assign" };
    continue;
  }
  const lit = extractLiteral(idx);
  if (!lit) {
    report[n] = { idx, error: "no literal" };
    continue;
  }
  report[n] = { idx, kind: lit.kind, bytes: lit.raw.length, preview: lit.raw.slice(0, 80) };
  env[n] = lit;
}

function tryEval(name, raw) {
  const keys = Object.keys(env);
  const prelude = keys.map((k) => `var ${k}=arguments[0][${JSON.stringify(k)}];`).join("");
  try {
    return Function("env", `${prelude}; return (${raw});`)(envValues);
  } catch (e) {
    return { __error: String(e) };
  }
}

const envValues = {};
const pending = new Set(Object.keys(env));
let guard = 0;
while (pending.size && guard < 40) {
  guard++;
  let progressed = false;
  for (const n of [...pending]) {
    const lit = env[n];
    if (lit.kind === "other") {
      const raw = lit.raw.trim();
      if (/^-?\d/.test(raw) || raw.startsWith('"') || raw.startsWith("'")) {
        try {
          envValues[n] = Function(`"use strict"; return (${raw.split(/[,;]/)[0]});`)();
          pending.delete(n);
          progressed = true;
          report[n].ok = true;
        } catch (e) {
          report[n].error = String(e);
        }
      } else {
        report[n].error = "other:" + raw.slice(0, 60);
        pending.delete(n);
      }
      continue;
    }
    const val = tryEval(n, lit.raw);
    if (val && val.__error) {
      report[n].error = val.__error;
      continue;
    }
    envValues[n] = val;
    pending.delete(n);
    progressed = true;
    report[n].ok = true;
    delete report[n].error;
  }
  if (!progressed) break;
}

for (const n of ["zf", "Df", "Ff", "of", "A9", "U8", "iy", "B9", "F9", "cg", "i9", "g9", "Eg", "Sf", "qf", "Hf"]) {
  if (envValues[n] !== undefined) {
    fs.writeFileSync(path.join(outDir, `var_${n}.json`), JSON.stringify(envValues[n], null, 2));
  }
}
fs.writeFileSync(path.join(outDir, "missing_report.json"), JSON.stringify({ pending: [...pending], report }, null, 2));
console.log(JSON.stringify({ pending: [...pending], ok: Object.keys(envValues) }, null, 2));
