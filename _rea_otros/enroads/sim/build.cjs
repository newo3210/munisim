// Build script - extracts the model runner, I/O listings and UI config from the En-ROADS client into *.gen.* files.
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

// Paths - client download folder and generated outputs next to this script.
const CLIENT = path.join(__dirname, '..', 'client');
const findFile = (re) => {
  const f = fs.readdirSync(CLIENT).find((n) => re.test(n));
  if (!f) throw new Error(`Missing ${re} in ../client`);
  return f;
};

// Slicing helpers - cut a region of the minified bundle between two markers.
function between(src, startRe, endRe, from = 0) {
  const sub = src.slice(from);
  const a = startRe.exec(sub);
  if (!a) throw new Error(`Start marker not found: ${startRe}`);
  const start = from + a.index;
  const b = endRe.exec(src.slice(start + a[0].length));
  if (!b) throw new Error(`End marker not found: ${endRe}`);
  return { start, end: start + a[0].length + b.index };
}

// Identifier lookup - returns the minified name captured by a regex.
function ident(src, re) {
  const m = re.exec(src);
  if (!m) throw new Error(`Identifier not found: ${re}`);
  return m[1];
}

// Config extraction - evaluates the literal config block (version, graphs, inputs, groups, outcomes).
function extractConfig(src) {
  const m = /return new [\w$]+\(([\w$]+),new Map\(([\w$]+)\.map\(e=>\[e\.id,e\]\)\),new Map\(([\w$]+)\.map\(e=>\[e\.id,e\]\)\),new Map\(([\w$]+)\.map\(e=>\[e\.id,e\]\)\),([\w$]+),([\w$]+)\)/.exec(src);
  if (!m) throw new Error('Core config factory not found');
  const [, ver, inputs, graphs, groups, assumptions, outcomes] = m;
  const esc = (s) => s.replace(/\$/g, '\\$');
  const start = src.search(new RegExp(`var ${esc(ver)}=\``));
  const end = src.lastIndexOf('=class{constructor(e,t,n,r,i,a){this.modelVersion', m.index);
  const body = src.slice(start, src.lastIndexOf(']', end) + 1);
  return new Function(`${body};return {version:${ver},inputs:${inputs},graphs:${graphs},policyGroups:${groups},assumptionGroups:${assumptions},outcomes:${outcomes}};`)();
}

// Runner extraction - wraps the sdeverywhere runtime and the embedded worker source in a standalone ES module.
function extractRunner(src) {
  const { start, end } = between(src, /[\w$]+=class e\{constructor\(e,t\)\{this\.varId=e,this\.points=t\}/, /,[\w$]+=class\{constructor\(e,t,n\)\{this\.runner=e,this\.refData=n/);
  const body = 'var ' + src.slice(start, end);
  const series = ident(body, /var ([\w$]+)=class e\{/);
  const errFn = ident(body, /return ([\w$]+)\(`invalid-point-count`\)/);
  const okFn = ident(body, /return ([\w$]+)\(n\)\}function [\w$]+\(e\)\{if\(!isNaN\(e\)/);
  const outputs = ident(body, /,([\w$]+)=class\{constructor\(e,t,n,r=1\)\{this\.varIds=e/);
  const [t0, t1, inIds, outIds] = /var ([\w$]+)=[\d.e]+,([\w$]+)=[\d.e]+,([\w$]+)=`[^`]+`\.split\(`\.`\),([\w$]+)=`/.exec(body).slice(1);
  const refData = ident(body, /var ([\w$]+)=\{Constants:/);
  const loader = ident(body, /async function ([\w$]+)\(e=[\w$]+\)\{if\(e\.startsWith\(`file:`\)\)/);
  const connect = ident(body, /async function ([\w$]+)\(e,t\)\{return [\w$]+\([\w$]+\(e\),t\)\}/);
  const worker = ident(body, /var ([\w$]+)='\(function\(\)/);
  const wasm = ident(body, /new URL\(`([^`]+\.wasm)`/);
  const wasmUrl = `new URL('../client/${wasm}',import.meta.url).href`;
  const patched = body.replace(/new URL\(new URL\(`[^`]+\.wasm`,import\.meta\.url\)\.href,``\+import\.meta\.url\)\.href/, wasmUrl);
  // Stubs for the result helpers that live outside the extracted region.
  const stubs = `const ${okFn}=v=>({isOk:()=>true,value:v}),${errFn}=e=>({isOk:()=>false,error:e});`;
  const tail = `\nexport const createRunner=async()=>${connect}({source:${worker}},{wasmBinary:await ${loader}()});\nexport {${series} as Series,${outputs} as Outputs,${t0} as startTime,${t1} as endTime,${inIds} as inputIds,${outIds} as outputIds,${refData} as refData};\n`;
  return { code: stubs + patched + ';' + tail, wasm };
}

// Text cleanup - strips HTML markup from UI strings.
const clean = (s) => (s == null ? '' : String(s).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim());

// Main - writes the generated runner module and the resolved config.
async function main() {
  const bundle = findFile(/^scenario-.*\.js$/);
  const lang = findFile(/^lang-en-.*\.js$/);
  const src = fs.readFileSync(path.join(CLIENT, bundle), 'utf8');
  const cfg = extractConfig(src);
  const runner = extractRunner(src);
  const mod = await import(pathToFileURL(path.join(CLIENT, lang)).href);
  const L = Object.values(mod).find((o) => o && o.__actions);
  const t = (k) => (k ? clean(L[k]) : '');

  const inputs = cfg.inputs.map((i) => ({
    ...i,
    label: t(i.labelKey),
    listingLabel: t(i.listingLabelKey || i.labelKey),
    units: t(i.unitsKey),
    description: t(i.descriptionKey),
    rangeLabels: (i.rangeLabelKeys || []).map(t),
  }));
  const policyGroups = cfg.policyGroups.map((g) => ({ id: g.id, title: t(g.titleKey), shortTitle: t(g.shortTitleKey), description: t(g.descriptionKey), inputIds: g.inputIds, graphIds: g.graphIds }));
  const assumptionGroups = cfg.assumptionGroups.map((g) => ({ title: t(g.titleKey), inputIds: g.inputIds }));
  const graphs = cfg.graphs.map((g) => ({
    id: g.id, kind: g.kind, title: t(g.titleKey), group: t(g.groupingKey), side: g.side, unitSystem: g.unitSystem,
    xMin: g.xMin, xMax: g.xMax, yLabel: t(g.yAxisLabelKey),
    datasets: g.datasets.map((d) => ({ varId: d.varId, source: d.externalSourceName || 'Current', label: t(d.labelKey), color: d.color, style: d.lineStyle })),
  }));
  const outcomes = cfg.outcomes.map((o) => ({ varId: o.varId, label: t(o.labelKey), units: t(o.unitsKey), format: o.format, calculation: o.calculation }));

  fs.writeFileSync(path.join(__dirname, 'engine.gen.mjs'), runner.code);
  fs.writeFileSync(path.join(__dirname, 'config.gen.json'), JSON.stringify({ version: cfg.version, bundle, wasm: runner.wasm, inputs, policyGroups, assumptionGroups, graphs, outcomes }));
  console.log(`En-ROADS ${cfg.version}: ${inputs.length} inputs, ${policyGroups.length} policy groups, ${graphs.length} graphs`);
}

main().catch((e) => { console.error(e); process.exit(1); });
