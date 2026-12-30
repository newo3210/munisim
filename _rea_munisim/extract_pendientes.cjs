const fs = require("fs");
const path = require("path");

const srcPath = path.join(__dirname, "v083", "jugar-CThfPA4h.js");
const text = fs.readFileSync(srcPath, "utf8");
const outDir = path.join(__dirname, "extract", "v083");
fs.mkdirSync(outDir, { recursive: true });

// Pending catalogs - names whose literals or doc strings failed the first rebuild.
const wanted = [
  "af", "jf", "Of", "W8", "y9", "_8", "ay", "Uf", "s9", "Kg",
  "zf", "Df", "Ff", "of", "A9", "U8", "iy", "B9", "F9", "cg", "i9", "g9", "Eg", "Xg",
  "Pf", "Ef", "wf", "kf", "$f", "Tf", "Lf", "Rf", "If",
  "tf", "nf", "sf", "rf",
  "Q8", "K8", "J8", "Z8",
  "v9", "x9", "M9",
  "G8", "H8", "F8",
  "ty", "ny",
  "T9", "L9", "R9", "I9", "D9",
  "V9", "N9", "_9", "G9", "H9",
  "rg",
  "Wf", "Qf", "Kf", "Jf",
  "r9", "l9", "c9", "d9", "u9",
  "pg", "mg", "hg", "bg", "fg",
  "Jg", "Zg", "Yg",
  "Cf",
];

function skipWs(i) {
  while (i < text.length && /\s/.test(text[i])) i++;
  return i;
}

function readString(i) {
  const q = text[i];
  let j = i + 1;
  let esc = false;
  for (; j < text.length; j++) {
    const c = text[j];
    if (esc) { esc = false; continue; }
    if (c === "\\") { esc = true; continue; }
    if (c === q) return { end: j + 1, raw: text.slice(i, j + 1) };
  }
  return null;
}

function readBalanced(i) {
  const open = text[i];
  const close = open === "{" ? "}" : open === "[" ? "]" : open === "(" ? ")" : null;
  if (!close) return null;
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
    if (c === open) depth++;
    else if (c === close) {
      depth--;
      if (depth === 0) return { end: j + 1, raw: text.slice(i, j + 1) };
    }
  }
  return null;
}

function readValue(i) {
  i = skipWs(i);
  const c = text[i];
  if (c === '"' || c === "'" || c === "`") return readString(i);
  if (c === "{" || c === "[" || c === "(") return readBalanced(i);
  let j = i;
  while (j < text.length && !/[,;)\]]/.test(text[j])) j++;
  return { end: j, raw: text.slice(i, j).trim() };
}

function findAssign(name) {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`(?:const|let|var)\\s+${esc}\\s*=`),
    new RegExp(`(?:^|[,;\\n])${esc}=`),
  ];
  let best = -1;
  for (const re of patterns) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text))) {
      const at = m.index + m[0].length;
      // Prefer the assignment whose value looks like a catalog literal.
      const v = skipWs(at);
      const ch = text[v];
      if (ch === "{" || ch === "[" || ch === '"' || ch === "'" || ch === "`" || /[0-9.\-]/.test(ch)) {
        return at;
      }
      if (best < 0) best = at;
    }
  }
  return best;
}

const found = {};
for (const name of wanted) {
  const at = findAssign(name);
  if (at < 0) {
    found[name] = { error: "sin asignacion" };
    continue;
  }
  const val = readValue(at);
  if (!val) {
    found[name] = { error: "sin valor", at };
    continue;
  }
  found[name] = { at, raw: val.raw, bytes: val.raw.length };
}

const values = {};
const report = {};
const order = wanted.slice();
let guard = 0;
while (guard < 80) {
  guard++;
  let progressed = false;
  for (const name of order) {
    if (values[name] !== undefined || !found[name] || found[name].error) continue;
    const raw = found[name].raw;
    const deps = [...new Set([...raw.matchAll(/\b([$A-Za-z_][\w$]*)\b/g)].map((m) => m[1]))]
      .filter((d) => d !== name && found[d] && values[d] === undefined && !found[d].error);
    if (deps.length) {
      report[name] = { waiting: deps.slice(0, 8), bytes: found[name].bytes };
      continue;
    }
    try {
      const keys = Object.keys(values);
      const prelude = keys.map((k) => `var ${k}=env[${JSON.stringify(k)}];`).join("\n");
      values[name] = Function("env", `${prelude}\nreturn (${raw});`)(values);
      report[name] = { ok: true, bytes: found[name].bytes, kind: Array.isArray(values[name]) ? "array" : typeof values[name] };
      progressed = true;
    } catch (e) {
      report[name] = { error: String(e), bytes: found[name].bytes, preview: raw.slice(0, 80) };
    }
  }
  if (!progressed) break;
}

for (const name of order) {
  if (!found[name]) continue;
  if (found[name].error) report[name] = found[name];
  else if (values[name] === undefined && !report[name]?.error) {
    report[name] = { error: "sin resolver", preview: found[name].raw.slice(0, 80) };
  }
}

const catalogs = {
  entrevistas: "zf",
  elenco: "Df",
  amenaza: "Ff",
  catastrofes: "of",
  vecinos: "A9",
  diario: "U8",
  tutorial: "iy",
  campana: "i9",
  delegado: "g9",
  nombres: "Xg",
};

for (const [label, name] of Object.entries(catalogs)) {
  if (values[name] !== undefined) {
    fs.writeFileSync(path.join(outDir, `${label}.json`), JSON.stringify(values[name], null, 2));
  }
}
for (const name of ["zf", "Df", "Ff", "of", "A9", "U8", "iy", "i9", "g9", "Xg", "B9", "F9", "cg", "Eg", "Cf"]) {
  if (values[name] !== undefined) {
    fs.writeFileSync(path.join(outDir, `var_${name}.json`), JSON.stringify(values[name], null, 2));
  }
}

const summary = {
  client: "0.1.83",
  bundle: "jugar-CThfPA4h.js",
  ok: Object.keys(values).length,
  failed: Object.entries(report).filter(([, v]) => !v.ok).map(([k, v]) => ({ name: k, ...v })),
};
fs.writeFileSync(path.join(outDir, "pendientes_report.json"), JSON.stringify({ summary, report }, null, 2));
console.log(JSON.stringify(summary, null, 2));
