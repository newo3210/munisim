const fs = require("fs");
const path = require("path");
const text = fs.readFileSync(path.join(process.argv[2], "assets", "jugar-Dfv5aqPm.js"), "utf8");
const outDir = process.argv[3];

function findAssign(name) {
  const pats = [
    new RegExp(`(?:const|let|var)\\s+${name}\\s*=`),
    new RegExp(`(?:^|[,;{])${name}=`),
  ];
  for (const re of pats) {
    const m = re.exec(text);
    if (m) return m.index + m[0].length;
  }
  return -1;
}

function extractLiteral(start) {
  // skip whitespace
  let i = start;
  while (i < text.length && /\s/.test(text[i])) i++;
  const open = text[i];
  if (open !== "{" && open !== "[") {
    // maybe identifier or string
    return { start: i, end: Math.min(text.length, i+80), raw: text.slice(i, i+80), kind: "other" };
  }
  const close = open === "{" ? "}" : "]";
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
      if (depth === 0) return { start: i, end: j+1, raw: text.slice(i, j+1), kind: open };
    }
  }
  return null;
}

function evalLiteral(raw) {
  try {
    return Function(`"use strict"; return (${raw});`)();
  } catch (e) {
    return { __error: String(e), __preview: raw.slice(0, 200) };
  }
}

const names = ["oy","ey","kg","Og","Qg","wg","qg","cg","dg","F9","B9","k9","iy","U8","A9","of","zf","Df","Ff","i9","g9","Eg","Xg","$d","R9","$9","T9","L9","D9","O9","I9","V9","N9","_9","G9","H9","U9"];
const found = {};
for (const n of names) {
  const idx = findAssign(n);
  found[n] = idx;
  if (idx < 0) continue;
  const lit = extractLiteral(idx);
  if (!lit) { found[n] = { idx, error: "no literal" }; continue; }
  const val = lit.kind === "other" ? lit.raw : evalLiteral(lit.raw);
  fs.writeFileSync(path.join(outDir, `var_${n}.json`), JSON.stringify(val, null, 2));
  found[n] = { idx, kind: lit.kind, bytes: lit.raw.length, error: val && val.__error ? val.__error : null };
}
fs.writeFileSync(path.join(outDir, "vars_index.json"), JSON.stringify(found, null, 2));
console.log(JSON.stringify(found, null, 2));
