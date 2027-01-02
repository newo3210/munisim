const fs = require('fs');
const path = require('path');

// Paths - shipped client and generated extraction folder (gitignored).
const client = path.join(__dirname, '..', 'client');
const out = path.join(client, 'extract');

// Split core.js - separates the compiled game JSON from the browserify engine bundle.
function splitCore() {
  const src = fs.readFileSync(path.join(client, 'core.js'), 'utf8');
  const start = src.indexOf('{');
  let end = src.indexOf('\n');
  let json = src.slice(start, end).trim();
  if (json.endsWith(';')) json = json.slice(0, -1);
  let game;
  try {
    game = JSON.parse(json);
  } catch (e) {
    const idx = src.indexOf(';(function');
    end = idx;
    json = src.slice(start, idx);
    game = JSON.parse(json);
  }
  if (typeof game.compiled === 'string') {
    json = game.compiled;
    game = JSON.parse(json);
  }
  return { game, json, bundle: src.slice(end + 1) };
}

// Action formatter - renders compiled dendry actions as readable text.
function fmt(a) {
  if (a == null) return '';
  if (typeof a === 'string') return a;
  if (Array.isArray(a)) return a.map(fmt).join('\n');
  if (a.$code !== undefined) return a.$code;
  return JSON.stringify(a);
}

// Scene dumper - groups subscenes under their root scene, one text file each.
function dumpScenes(game) {
  const dir = path.join(out, 'scenes');
  fs.mkdirSync(dir, { recursive: true });
  const groups = {};
  for (const [id, s] of Object.entries(game.scenes)) {
    const root = id.split('.')[0];
    const lines = [`===== @${id}`];
    for (const [k, v] of Object.entries(s)) {
      if (k === 'id') continue;
      if (k === 'content') {
        const t = (Array.isArray(v) ? v.map(c => (typeof c === 'string' ? c : JSON.stringify(c))).join('') : String(v));
        lines.push(`content: ${t.slice(0, 600)}`);
        continue;
      }
      if (['onArrival', 'onDeparture', 'onDisplay', 'viewIf', 'chooseIf'].includes(k)) {
        lines.push(`${k}:\n${fmt(v)}`);
        continue;
      }
      lines.push(`${k}: ${JSON.stringify(v)}`);
    }
    (groups[root] = groups[root] || []).push(lines.join('\n'));
  }
  const index = [];
  for (const [root, parts] of Object.entries(groups)) {
    const text = parts.join('\n\n');
    fs.writeFileSync(path.join(dir, root + '.txt'), text);
    const s = game.scenes[root] || {};
    index.push(`${root}\t${parts.length}\t${text.length}\t${s.isCard ? 'CARD ' : ''}${s.isHand ? 'HAND ' : ''}${s.isDeck ? 'DECK ' : ''}${JSON.stringify(s.tags || '')}\t${JSON.stringify(s.title || '')}\t${fmt(s.viewIf).replace(/\s+/g, ' ').slice(0, 200)}`);
  }
  fs.writeFileSync(path.join(out, 'index.tsv'), index.join('\n'));
}

// CLI entry - writes game JSON, engine bundle and readable scene dumps.
if (require.main === module) {
  const { game, json, bundle } = splitCore();
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'game.json'), json);
  fs.writeFileSync(path.join(out, 'bundle.js'), bundle);
  dumpScenes(game);
  console.log(Object.keys(game), game.title, game.author, Object.keys(game.scenes).length, bundle.length);
}

module.exports = { splitCore, fmt };
