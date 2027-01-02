# Compare the shipped wasm with the cloned source and count catalog facts.
import base64, collections, glob, hashlib, json, os, re, subprocess

here = os.path.dirname(os.path.abspath(__file__))
client = os.path.join(here, '..', 'client')
src = os.path.join(client, 'src')
rd = lambda *p: open(os.path.join(src, *p), 'rb').read().replace(b'\r\n', b'\n')

wasm = open(glob.glob(os.path.join(client, '*_bg.wasm'))[0], 'rb').read()
html = open(os.path.join(client, 'index.html'), encoding='utf8').read()
git = lambda *a: subprocess.run(['git', '-C', src, *a], capture_output=True, text=True).stdout.strip()
out = {'commit': git('rev-parse', '--short=8', 'HEAD'), 'date': git('log', '-1', '--format=%cs')}

out['assets_identical'] = {f: wasm.find(rd('engine', 'assets', f)) >= 0 for f in os.listdir(os.path.join(src, 'engine', 'assets'))}
sri = base64.b64encode(hashlib.sha384(rd('game', 'assets', 'js', 'audio.js')).digest()).decode()
out['audio_sri_match'] = sri in html
out['git_hash_found'] = out['commit'][:7].encode() in wasm

# UI string literals from the game crate that appear verbatim in the wasm.
lits = set()
for root, _, files in os.walk(os.path.join(src, 'game', 'src')):
    for f in files:
        t = open(os.path.join(root, f), encoding='utf8').read().split('#[cfg(test)]')[0]
        for s in re.findall(r't!\(\s*r?#?"([^"\\{}%]{20,})"', t):
            lits.add(s)
miss = sorted(s for s in lits if s.encode() not in wasm)
out['ui_strings'] = {'checked': len(lits), 'found': len(lits) - len(miss), 'missing': miss[:20]}

# Catalog counts.
w = json.loads(rd('engine', 'assets', 'DEFAULT.world'))
def effs(p):
    return p['effects'] + [e for o in p['outcomes'] for e in o['effects']]
def has(es, pred):
    return any(pred(e) for e in es)
ext = lambda e: 'WorldVariable' in e and e['WorldVariable'][0] == 'ExtinctionRate'
en = lambda e: 'Demand' in e and e['Demand'][0] in ('Fuel', 'Electricity')
hid = lambda e: 'AddEvent' in e or 'TriggerEvent' in e
P, E = w['projects'], w['events']
out['catalog'] = {
    'regions': len(w['regions']), 'industries': len(w['industries']), 'projects': len(P), 'processes': len(w['processes']), 'events': len(E),
    'kinds': collections.Counter(p['kind'] for p in P),
    'locked_projects': sum(p['locked'] for p in P), 'gradual': sum(p['gradual'] for p in P),
    'locked_processes': sum(p['locked'] for p in w['processes']),
    'phases': collections.Counter(e['phase'] for e in E),
    'locked_events': sum(e['locked'] for e in E), 'events_with_effects': sum(bool(e['effects']) for e in E),
    'projects_claimed_ext': sum(has(effs(p), ext) for p in P), 'events_claimed_ext': sum(has(e['effects'], ext) for e in E),
    'projects_inert_energy': [p['name'] for p in P if has(effs(p), en)],
    'projects_hidden': sum(has(effs(p), hid) for p in P), 'events_hidden': sum(has(e['effects'], hid) for e in E),
    'arcs': len({e['flavor']['arc'] for e in E if e['flavor']['arc']}),
    'income': collections.Counter(r['income'] for r in w['regions']),
    'materials': w['materials_by_income'],
}
json.dump(out, open(os.path.join(here, '..', 'results', 'source_check.json'), 'w'), indent=1)
print(json.dumps(out, indent=1))
