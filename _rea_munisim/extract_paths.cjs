const fs = require("fs");
const path = require("path");
const jugar = fs.readFileSync(path.join(process.argv[2], "assets", "jugar-Dfv5aqPm.js"), "utf8");
const worker = fs.readFileSync(path.join(process.argv[2], "assets", "dibujante.worker-u1W-EuO7.js"), "utf8");

function uniq(re, text, limit=200) {
  const s = new Set();
  let m;
  const r = new RegExp(re, "g");
  while ((m = r.exec(text))) {
    s.add(m[1] ?? m[0]);
    if (s.size >= limit) break;
  }
  return [...s];
}

const out = {
  size: jugar.length,
  lines: jugar.split(/\n/).length,
  fetchUrls: uniq(String.raw`fetch\((?:[\w.]+\()?["']([^"']+)["']`, jugar, 100),
  quotedPaths: uniq(String.raw`["'](/[a-zA-Z0-9_./?&=%-]+)["']`, jugar, 300),
  workerPaths: uniq(String.raw`["'](/[a-zA-Z0-9_./?&=%-]+)["']`, worker, 200),
  tsFiles: uniq(String.raw`((?:game|src|ui|data|map)[\\/][A-Za-z0-9_./-]+\.(?:ts|js|json))`, jugar, 200),
  api: uniq(String.raw`/api/[A-Za-z0-9_./?-]+`, jugar, 100),
  localStorage: uniq(String.raw`["'](munisim\.[A-Za-z0-9._-]+)["']`, jugar, 80),
};

// catalog-like object keys around known systems
for (const key of ["rubros","sesgos","secretarias","secretaría","atributos","reclamos","obras","proyectos","operativos","estrategias","bloques","metas","derrotas","amenazas","entrevistas","publicidad","gestiones"]) {
  out["count_"+key] = (jugar.match(new RegExp(key, "g")) || []).length;
}

console.log(JSON.stringify(out, null, 2));
