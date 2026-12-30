const fs = require("fs");
const path = require("path");
const dir = process.argv[2];
const U9 = JSON.parse(fs.readFileSync(path.join(dir, "var_U9.json"), "utf8"));
const kg = JSON.parse(fs.readFileSync(path.join(dir, "var_kg.json"), "utf8"));

const obras = (U9.tipos || []).map(t => ({
  id: t.id, rubro: t.rubro, nombre: t.nombre, secretaria: t.secretaria,
  costo: t.costo, dias: t.dias, gestion: t.gestion ? t.gestion.ante : null,
  grande: !!t.grande, soloDecision: !!t.soloDecision, mantenimiento: t.mantenimiento ?? null
}));
const byRubro = {};
for (const o of obras) (byRubro[o.rubro] ||= []).push(o.nombre);

const bySec = {};
const byKind = {};
const events = kg.map(e => {
  const sec = e.secretaria || "(sin secretaria)";
  (bySec[sec] ||= []).push(e.id);
  const kind = e.kind || e.tipo || e.categoria || e.grupo || (e.catastrofe ? "catastrofe" : null) || (e.zone ? "zonal" : "general");
  (byKind[kind] ||= []).push(e.id);
  return {
    id: e.id,
    secretaria: e.secretaria || null,
    zone: !!e.zone,
    escena: e.escena || null,
    keys: Object.keys(e),
    nOptions: (e.options||[]).length,
    optionIds: (e.options||[]).map(o => o.id),
    titulo: e.titulo || e.title || e.nombre || null
  };
});

// unique event keys
const keyCount = {};
for (const e of kg) for (const k of Object.keys(e)) keyCount[k] = (keyCount[k]||0)+1;

// consequence kinds
const cons = {};
for (const e of kg) for (const o of e.options||[]) for (const c of o.consequences||[]) {
  cons[c.kind] = (cons[c.kind]||0)+1;
}

console.log(JSON.stringify({
  obrasCount: obras.length,
  rubros: U9.rubros,
  byRubro,
  obras,
  proyectos: (U9.proyectos || U9.concejo || null),
  accionesKeys: Object.keys(U9),
  eventsCount: kg.length,
  eventKeyCount: keyCount,
  bySec: Object.fromEntries(Object.entries(bySec).map(([k,v]) => [k, {n:v.length, ids:v}])),
  consequenceKinds: cons,
  sampleEvent: kg[0]
}, null, 2));
