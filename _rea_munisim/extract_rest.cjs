const fs = require("fs");
const path = require("path");
const text = fs.readFileSync(path.join(process.argv[2], "assets", "jugar-Dfv5aqPm.js"), "utf8");
const outDir = process.argv[3];

function findAssign(name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(?:const|let|var)\\s+${escaped}\\s*=|(?:^|[,;\\n])${escaped}=`);
  const m = re.exec(text);
  return m ? m.index + m[0].length : -1;
}
function extractLiteral(start) {
  let i = start;
  while (/\s/.test(text[i])) i++;
  const open = text[i];
  if (open !== "{" && open !== "[") return null;
  let depth=0, inStr=null, esc=false;
  for (let j=i;j<text.length;j++) {
    const c=text[j];
    if (inStr) { if (esc) {esc=false; continue;} if (c==="\\") {esc=true; continue;} if (c===inStr) inStr=null; continue; }
    if (c==='"'||c==="'"||c==="`") { inStr=c; continue; }
    if (c==="{"||c==="[") depth++;
    else if (c==="}"||c==="]") { depth--; if (depth===0) return text.slice(i,j+1); }
  }
  return null;
}
function evalLit(raw) {
  try { return Function(`"use strict"; return (${raw});`)(); }
  catch(e) { return { __error: String(e), raw: raw.slice(0,180) }; }
}

const names = ["X9","Y9","W9","Q9","K9","J9","Z9","eg","$9","Hf","Bf","Vf","Nf","_f","Gf","Cf","ef","hg","bg","fg","gg","mg","xg","tf","nf"];
const got = {};
for (const n of names) {
  const idx = findAssign(n);
  if (idx < 0) { got[n] = "missing"; continue; }
  const raw = extractLiteral(idx);
  if (!raw) { got[n] = "not-literal:"+text.slice(idx, idx+80); continue; }
  const val = evalLit(raw);
  got[n] = val.__error ? val : "ok";
  fs.writeFileSync(path.join(outDir, "var_"+n.replace("$","S")+".json"), JSON.stringify(val, null, 2));
}
console.log(JSON.stringify(got, null, 2));

const kg = JSON.parse(fs.readFileSync(path.join(outDir, "var_kg.json"), "utf8"));
const grouped = {};
for (const e of kg) {
  const k = e.secretaria || "(ninguna)";
  (grouped[k] ||= []).push({ id:e.id, title:e.title, rutina:!!e.rutina, dilema:!!e.dilema, zone:!!e.zone, historia:!!e.historia });
}
fs.writeFileSync(path.join(outDir, "events_by_secretaria.json"), JSON.stringify(grouped, null, 2));
console.log("event titles by sec:");
for (const [k, arr] of Object.entries(grouped)) {
  console.log("\n==", k, arr.length);
  for (const e of arr) console.log(" -", e.id, "|", e.title, e.rutina?"[rutina]":"", e.dilema?"[dilema]":"", e.historia?"[historia]":"");
}
