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
  let i = start; while (/\s/.test(text[i])) i++;
  const open = text[i];
  if (open !== "{" && open !== "[") return { kind:"other", raw:text.slice(i, i+200) };
  let depth=0, inStr=null, esc=false;
  for (let j=i;j<text.length;j++) {
    const c=text[j];
    if (inStr) { if (esc) {esc=false; continue;} if (c==="\\") {esc=true; continue;} if (c===inStr) inStr=null; continue; }
    if (c==='"'||c==="'"||c==="`") { inStr=c; continue; }
    if (c==="{"||c==="[") depth++;
    else if (c==="}"||c==="]") { depth--; if (depth===0) return { kind:open, raw:text.slice(i,j+1) }; }
  }
}
function evalLit(raw) { try { return Function(`"use strict"; return (${raw});`)(); } catch(e) { return {__error:String(e)}; } }
for (const n of ["ig","ng","rg","sg","tg","og","ag","lg","pg","zf"]) {
  const idx = findAssign(n);
  const lit = idx<0 ? null : extractLiteral(idx);
  console.log(n, idx, lit && (lit.kind + " " + (lit.raw||"").slice(0,140)));
  if (lit && lit.kind !== "other") {
    const val = evalLit(lit.raw);
    fs.writeFileSync(path.join(outDir, "var_"+n+".json"), JSON.stringify(val, null, 2));
    console.log("  eval", val.__error || "ok", Array.isArray(val)? val.length : Object.keys(val||{}).slice(0,12));
  }
}
