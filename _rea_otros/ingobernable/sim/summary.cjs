// Summary writer - turns the result files into one readable text report (results/summary.txt).
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', 'results');

// Readers and formatters - load JSON/CSV and print aligned tables.
const has = f => fs.existsSync(path.join(R, f));
const J = f => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));
const C = f => { const [h, ...rows] = fs.readFileSync(path.join(R, f), 'utf8').trim().split('\n').map(l => l.split(',')); return rows.map(r => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };
const out = [];
const H = t => out.push('', '== ' + t + ' ==');
const table = (rows, cols) => {
  cols ||= Object.keys(rows[0]);
  const w = cols.map(c => Math.max(c.length, ...rows.map(r => String(r[c] ?? '').length)));
  for (const r of [Object.fromEntries(cols.map(c => [c, c])), ...rows]) out.push(cols.map((c, i) => String(r[c] ?? '').padEnd(w[i])).join('  ').trimEnd());
};
const kv = o => Object.entries(o).map(([k, v]) => `${k} ${v}`).join(', ');
const tally = list => { const m = {}; for (const o of list) for (const k in o) m[k] = (m[k] || 0) + o[k]; return Object.fromEntries(Object.entries(m).sort((a, b) => b[1] - a[1])); };

// Header and probes.
const meta = J('meta.json');
out.push(`Ingobernable ${meta.version} - ${meta.total} simulaciones`, kv(meta.runs));
if (has('probes.json')) {
  const p = J('probes.json');
  H('Sondas'); out.push('inicio: ' + kv(p.inicio), 'determinista: ' + p.determinista, 'laffer: ' + kv(p.laffer));
  for (const k in p.acciones) out.push(`${k}: ${kv(p.acciones[k])}`);
  for (const k in p.antagonismo) out.push(`antagonismo ${k}: ${kv(p.antagonismo[k])}`);
  for (const d in p.desgasteAprob) out.push(`aprobacion +25, dificultad ${d}: ` + p.desgasteAprob[d].map(([m, v]) => `m${m}=${v}`).join(' '));
  out.push('inaccion [mes, exp inactivo, exp activo, ap inactivo, ap activo]: ' + JSON.stringify(p.inaccion));
  table(Object.entries(p.presidentes).map(([k, v]) => ({ presidente: k, ...v })), ['presidente', 'ap', 'es', 'inf', 'br', 'usd', 'ex', 'co', 'sat', 'dev', 'vote', 'pbi', 'gasto', 'bal', 'social', 'deuda', 'fmi']);
}

// Lab results - paired impulses and timing.
if (has('impulse.json')) {
  const imp = J('impulse.json');
  H('Impulsos (diferencia contra la gemela sin tocar; voto a 0/1/3/6/12/18 meses)');
  table(Object.entries(imp).map(([caso, v]) => ({ caso, ...Object.fromEntries(Object.keys(v).map(t => ['v' + t, v[t].vote])), ap12: v[12].ap, es12: v[12].es, inf12: v[12].inf, br12: v[12].br, usd12: v[12].usd, sat12: v[12].sat, es18: v[18].es, inf18: v[18].inf, br18: v[18].br, usd18: v[18].usd })));
}
if (has('timing.json')) for (const [d, t] of Object.entries(J('timing.json'))) { H('Momento de la decision, ' + d + ' (puntos de voto final)'); const rows = Object.entries(t).map(([caso, v]) => ({ caso, ...v })); table(rows, ['caso', ...Object.keys(Object.values(t)[0])]); }

// Full games - presidents, endings, series, actions and events.
if (has('presidents.csv')) {
  H('Presidentes y estilos'); table(C('presidents.csv'));
  const e = J('endings.json'); H('Finales por estilo (MEDIO)');
  for (const st of [...new Set(Object.keys(e).map(k => k.split('|')[2]))]) out.push(st + ': ' + kv(tally(Object.entries(e).filter(([k]) => k.startsWith('MEDIO') && k.endsWith('|' + st)).map(x => x[1]))));
  out.push('todos: ' + kv(tally(Object.values(e))));
  H('Finales por caso'); for (const k in e) out.push(k + ': ' + kv(e[k]));
  const a = J('actions.json'); H('Acciones por partida (ordenado, MEDIO)'); for (const k in a) out.push(k + ': ' + kv(a[k]));
  const s = J('series.json'); for (const k in s) { H('Serie media ' + k); table(s[k]); }
  const ev = J('events_freq.json'); H(`Eventos (${Object.keys(ev).length} distintos, ${Object.values(ev).reduce((x, y) => x + y, 0)} en total)`); out.push(kv(Object.fromEntries(Object.entries(ev).slice(0, 30))));
}

// Ablations and sweeps.
if (has('ablation.csv')) {
  H('Ablaciones (ordenadas por cambio en reeleccion)');
  table(C('ablation.csv').sort((a, b) => a.d_reelecto - b.d_reelecto));
  const e = J('ablation_endings.json'); H('Finales por ablacion'); for (const k in e) out.push(k + ': ' + kv(e[k]));
  H('Reeleccion por presidente'); table(Object.entries(J('ablation_by_president.json')).map(([cambio, v]) => ({ cambio, ...v })));
}
if (has('sweeps.csv')) { H('Barridos'); table(C('sweeps.csv')); }

// Strategy searches and long runs.
const val = v => table(Object.entries(v).map(([caso, { ends, ...r }]) => ({ caso, ...r, finales: kv(ends) })));
if (has('search.json')) {
  const s = J('search.json'); H('Busqueda general'); out.push(JSON.stringify(s.policy));
  for (const l of s.log) out.push(`${l.round}  ${l.fit}  ${l.change}`);
  val(s.validation);
}
if (has('components.json')) { H('Componentes de la mejor estrategia (sin campaña, salvo los dos presidentes dificiles)'); val(J('components.json')); }
if (has('search_hard.json')) for (const [w, s] of Object.entries(J('search_hard.json'))) { H('Busqueda ' + w); for (const l of s.chosen) out.push(`${l.round}  ${l.fit}  ${l.change}`); val(s.validation); }
if (has('longrun.csv')) { H('Varios mandatos'); table(C('longrun.csv')); const e = J('longrun_endings.json'); for (const k in e) out.push(k + ': ' + kv(e[k])); }

fs.writeFileSync(path.join(R, 'summary.txt'), out.join('\n') + '\n');
console.log('summary.txt', out.length, 'lines');
