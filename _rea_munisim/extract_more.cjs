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
  while (i < text.length && /\s/.test(text[i])) i++;
  const open = text[i];
  if (open !== "{" && open !== "[") return { start:i, raw:text.slice(i, i+120), kind:"other" };
  let depth=0, inStr=null, esc=false;
  for (let j=i;j<text.length;j++) {
    const c=text[j];
    if (inStr) { if (esc) {esc=false; continue;} if (c==="\\") {esc=true; continue;} if (c===inStr) inStr=null; continue; }
    if (c==='"'||c==="'"||c==="`") { inStr=c; continue; }
    if (c==="{"||c==="[") depth++;
    else if (c==="}"||c==="]") { depth--; if (depth===0) return { start:i, end:j+1, raw:text.slice(i,j+1), kind:open }; }
  }
  return null;
}

const names = ["cg","ug","$9","$d","zf","af","of","Ff","Of","Df","jf","i9","g9","iy","Eg","pg","U8","_8"];
for (const n of names) {
  const idx = findAssign(n);
  console.log(n, idx);
  if (idx<0) continue;
  const lit = extractLiteral(idx);
  if (!lit) { console.log("  no lit"); continue; }
  fs.writeFileSync(path.join(outDir, `raw_${n.replace("$","S")}.txt`), lit.raw);
  console.log("  ", lit.kind, lit.raw.length, lit.raw.slice(0,120).replace(/\n/g," "));
}

// find proyectos catalog
for (const needle of ["proyectos:[","publicidad:{","operativos:{","gestiones:{","campana:{","inauguracion:{","auditoria:{"]) {
  console.log("needle", needle, text.indexOf(needle));
}
