const fs = require("fs");
const path = require("path");

const text = fs.readFileSync(path.join(__dirname, "v083", "jugar-CThfPA4h.js"), "utf8");
const outDir = path.join(__dirname, "extract", "v083");
fs.mkdirSync(outDir, { recursive: true });

// Doc anchors - unique comments that introduce each pending catalog.
const anchors = {
  entrevistas: "Entrevistas en vivo",
  elenco: "El elenco fijo del mandato",
  amenaza: "La amenaza del mandato",
  catastrofes: "Catástrofes típicas del AMBA",
  vecinos: "Qué dicen los vecinos al tocar un barrio",
  diario: "Tapa del diario local",
  tutorial: "Asistente de la primera partida",
  campana: "Promesas de campaña, campaña y finales",
  delegado: "Modo delegado municipal",
  nombres: "Nombres y apellidos comunes en la Argentina",
};

function skipWs(i) {
  while (i < text.length && /\s/.test(text[i])) i++;
  return i;
}

function readString(i) {
  const q = text[i];
  let esc = false;
  for (let j = i + 1; j < text.length; j++) {
    const c = text[j];
    if (esc) { esc = false; continue; }
    if (c === "\\") { esc = true; continue; }
    if (c === q) return { end: j + 1, raw: text.slice(i, j + 1) };
  }
  return null;
}

function readBalanced(i) {
  const open = text[i];
  const close = open === "{" ? "}" : open === "[" ? "]" : ")";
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

function assignmentBefore(index) {
  let i = index - 1;
  while (i >= 0 && /\s/.test(text[i])) i--;
  if (text[i] === "{" || text[i] === "[" || text[i] === '"' || text[i] === "'") {
    i--;
    while (i >= 0 && /\s/.test(text[i])) i--;
  }
  if (text[i] !== "=") return null;
  i--;
  while (i >= 0 && /\s/.test(text[i])) i--;
  let end = i + 1;
  while (i >= 0 && /[\w$]/.test(text[i])) i--;
  const name = text.slice(i + 1, end);
  return name || null;
}

function findAssign(name) {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(?:^|[,;\\n{])${esc}=`, "g");
  let best = null;
  let m;
  while ((m = re.exec(text))) {
    const at = m.index + m[0].length;
    const v = skipWs(at);
    const ch = text[v];
    if (ch === "{" || ch === "[" || ch === '"' || ch === "'" || /[0-9.\-]/.test(ch)) {
      best = at;
      // Prefer the assignment nearest a catalog-looking value; keep scanning for a later literal.
    }
  }
  return best;
}

function idsIn(raw) {
  const ids = new Set();
  let inStr = null, esc = false;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (c === "\\") { esc = true; continue; }
      if (c === inStr) inStr = null;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") { inStr = c; continue; }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i + 1;
      while (j < raw.length && /[\w$]/.test(raw[j])) j++;
      const id = raw.slice(i, j);
      const prev = raw[i - 1];
      const next = raw[j];
      if (prev !== "." && next !== ":") ids.add(id);
      i = j - 1;
    }
  }
  return [...ids];
}

const reserved = new Set(["true", "false", "null", "undefined", "Object", "assign", "NaN", "Infinity"]);

function resolve(name, cache, stack) {
  if (cache[name] !== undefined) return cache[name];
  if (stack.has(name)) throw new Error("ciclo " + name);
  const at = findAssign(name);
  if (at == null) throw new Error("sin asignacion " + name);
  const val = readValue(at);
  if (!val) throw new Error("sin valor " + name);
  stack.add(name);
  const raw = val.raw;
  if (raw.startsWith('"') || raw.startsWith("'") || /^-?\d|^\.\d/.test(raw) || raw === "true" || raw === "false" || raw === "null") {
    cache[name] = Function(`return (${raw});`)();
    stack.delete(name);
    return cache[name];
  }
  const deps = idsIn(raw).filter((id) => !reserved.has(id));
  const env = {};
  for (const dep of deps) env[dep] = resolve(dep, cache, stack);
  const keys = Object.keys(env);
  const prelude = keys.map((k) => `var ${k}=env[${JSON.stringify(k)}];`).join("\n");
  cache[name] = Function("env", `${prelude}\nreturn (${raw});`)(env);
  stack.delete(name);
  return cache[name];
}

const report = {};
for (const [label, needle] of Object.entries(anchors)) {
  const idx = text.indexOf(needle);
  if (idx < 0) {
    report[label] = { error: "ancla ausente" };
    continue;
  }
  const quote = text.lastIndexOf('"', idx);
  const docName = assignmentBefore(quote);
  if (!docName) {
    report[label] = { error: "sin nombre de documento", idx };
    continue;
  }
  // Aggregator is the object that references the doc variable.
  const ref = new RegExp(`(?:_doc|_nota):${docName.replace("$", "\\$")}\\b`);
  const hit = ref.exec(text);
  if (!hit) {
    report[label] = { error: "sin agregador", docName, idx };
    continue;
  }
  const aggName = assignmentBefore(hit.index);
  if (!aggName) {
    report[label] = { error: "agregador sin nombre", docName };
    continue;
  }
  try {
    const cache = {};
    const value = resolve(aggName, cache, new Set());
    fs.writeFileSync(path.join(outDir, `${label}.json`), JSON.stringify(value, null, 2));
    report[label] = {
      ok: true,
      docName,
      aggName,
      keys: value && typeof value === "object" ? Object.keys(value).slice(0, 12) : [],
      bytes: JSON.stringify(value).length,
    };
  } catch (e) {
    report[label] = { error: String(e), docName, aggName };
  }
}

fs.writeFileSync(path.join(outDir, "catalogos_report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
