# Build a readable summary.txt from the JSON results.
import json, os, statistics

here = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(here, '..', 'results')
L = lambda f: json.load(open(os.path.join(R, f + '.json'), encoding='utf8'))
has = lambda f: os.path.exists(os.path.join(R, f + '.json'))
out = []
w = out.append

def sec(t):
    w(''); w('=' * 100); w(t); w('=' * 100)

def f(x, d=1):
    return '-' if x is None else f'{x:.{d}f}'

def table(head, rows):
    rows = [[str(c) for c in r] for r in rows]
    wd = [max(len(str(h)), *(len(r[i]) for r in rows)) for i, h in enumerate(head)]
    w('  '.join(str(h).ljust(wd[i]) if i == 0 else str(h).rjust(wd[i]) for i, h in enumerate(head)))
    for r in rows:
        w('  '.join(c.ljust(wd[i]) if i == 0 else c.rjust(wd[i]) for i, c in enumerate(r)))

pct = lambda a: f"{round(a['win'] * 100)}%"
oc = lambda a: ' '.join(f'{k}:{v}' for k, v in a['outcomes'].items())
ok = lambda a, k: f"{round(a[k]['rate'] * 100)}%/{int(a[k]['year']) or '-'}"

def aggs(rows, key=lambda a: a['name']):
    table(['plan', 'n', 'win', 'winYr', 'endYr', 'T', 'Traw', 'Gt', 'ext', 'mood', 'PC', 'short', 'peak', 'score', 'wShort', 'wVolc', 'srm', 'outcomes'],
          [[key(a), a['n'], pct(a), int(a['win_year']) or '-', f(a['end_year']), f(a['temp'], 2), f(a['tgav'], 2), f(a['ghg']), f(a['ext']),
            f(a['outlook']), f(a['pc'], 0), f(a['shortage']), f(a['peak'], 2), f(a['score'], 0), a['win_shortage'], a['win_volcano'], a['srm'], oc(a)] for a in rows])

w('HALF-EARTH SOCIALISM 1.0.20 - resultados del simulador')
w('T = temperatura del juego (C); Traw = salida de Hector sin modificadores; Gt = GtCO2eq/ano; ext = tasa de extincion;')
w('mood = contentedness; short = penalizacion de animo por escasez; wShort = victorias con short > 3; wVolc = victorias con volcan;')
w('score = puntaje interno del simulador (el juego no tiene puntaje). Valores finales = promedio en el ultimo informe de cada partida.')

sec('CORRIDAS')
total = 0
for s in ['search', 'search_nosrm', 'search_free']:
    if has(s):
        d = L(s); total += d['runs']
        w(f"{s}: {d['runs']} corridas, {d['generations']} generaciones x {d['population']} candidatos x {d['seeds']} semillas; "
          f"re-evaluacion {d['rerank_seeds']} semillas: inicio {f(d['start']['score'])} ({pct(d['start'])}, {d['start']['win_year']}) -> final {f(d['rerank']['score'])} ({pct(d['rerank'])}, {d['rerank']['win_year']})")
prev = 0
for k, v in sorted(L('counts').items(), key=lambda x: x[1]):
    w(f'  {k}: {v - prev}'); prev = v
total += prev
if has('validation'):
    v = L('validation'); total += v['runs']; w(f"validation: {v['runs']}")
if has('extra'):
    e = L('extra'); total += e['runs']; w(f"extra: {e['runs']}")
c = L('check'); total += 2 * c['of']; w(f"check: {2 * c['of']}")
w(f'TOTAL partidas: {total}')

sec('VERIFICACION')
s = L('source_check')
w(f"commit {s['commit']} ({s['date']}); assets identicos en wasm: {s['assets_identical']}; SRI audio: {s['audio_sri_match']}; "
  f"textos UI encontrados: {s['ui_strings']['found']}/{s['ui_strings']['checked']}; hash git en wasm: {s['git_hash_found']}")
w('catalogo: ' + json.dumps(s['catalog']))
w(f"estado recortado identico: {c['identical']}/{c['of']}")
e = L('emulator_fit'); w(f"emulador: {e['paths']} trayectorias ({e['test_paths']} de prueba), rmse {e['rmse']:.4f} C, max {e['max_abs']:.3f} C")
if has('validation'):
    v = L('validation'); w(f"validacion en partidas: rmse {v['rmse']:.4f} C, max {v['max_abs']:.3f} C sobre {v['points']} anos")
    rows = []
    for k in v['cases']:
        n = k['name'] + (' (sandbox)' if k['sandbox'] else '')
        rows += [dict(k['real'], name=n + ' HECTOR'), dict(k['emu'], name=n + ' emu')]
    aggs(rows)
    for k in v['cases'][:2]:
        for r in k['first_rows'][1:3]:
            w(f"  {k['name']} {r['year']}: T {r['temp']:.3f} Gt {r['ghg']:.2f} ext {r['ext']:.2f} mood {r['outlook']:.2f} PC {r['pc']} parts {r['pc_parts']}")

sec('ESTADO INICIAL 2022')
i = L('initial'); r = i['row']
w(' '.join(f'{k}={r[k]:.3f}' for k in ['temp', 'ghg', 'ext', 'outlook', 'pc', 'pop', 'lic', 'income', 'land', 'protected', 'water', 'fuel', 'elec', 'animal', 'slr', 'hab']) + f" plant={i['plant']:.3f}")
w(f"hector input (PgC, TgCH4, TgN2O) {i['hector']}; ext clima {i['ext_climate']:.2f}")
w(f"animo regional medio: vegano {i['vegan_outlook']}, vegetariano {i['veg_outlook']}, cuotas {i['quota_outlook']}, aire {i['air_outlook']}")
w('crecimiento poblacional 2022/2050/2080 por ingreso: ' + json.dumps([[round(x * 100, 2) for x in g] for g in i['growth_2022_2050_2080']]))
w('reservas (anos): ' + ', '.join(f"{x['f']} {x['years']:.0f}" for x in i['feedstocks']))
w('anos reales por puntos 1,2,3,4,6,8,12: ' + '; '.join(f"{x['cost']}: {x['years']}" for x in i['points_table']))
table(['proceso', 'sector', 'mix%', 'lock', 'max%', 'g/u', 'Gt', 'ext', 'land%', 'Gt100', 'ext100', 'land100%', 'wat100%', 'elec100'],
      [[p['name'], p['sector'][:6], p['share'], 'L' if p['locked'] else '', p['max_share'], f(p['g_per_unit'], 2), f(p['ghg_now']), f(p['ext_now']), f(p['land_now'] * 100),
        f(p['ghg_full']), f(p['ext_full']), f(p['land_full'] * 100), f(p['water_full'] * 100), f(p['elec_full_pwh'])] for p in sorted(i['processes'], key=lambda p: p['sector'])])
by = {}
for p in i['processes']:
    b = by.setdefault(p['sector'], [0, 0, 0]); b[0] += p['ghg_now']; b[1] += p['ext_now']; b[2] += p['land_now']
for k, b in by.items(): w(f'  {k}: {b[0]:.1f} Gt, ext {b[1]:.1f}, land {b[2] * 100:.1f}%')
table(['industria', 'fuel', 'elec', 'Gt'], [[x['name'], f(x['fuel_pwh']), f(x['elec_pwh']), f(x['ghg'])] for x in i['industries']])
table(['faccion', 'rel', 'support', 'lock', 'apoya', 'opone'], [[n['name'], n['rel'], n['support'], n['locked'], n['supports'], n['opposes']] for n in i['npcs']])
w('costos dinamicos / mayoria: ' + '; '.join(f"{x['name']} {x['cost']}{' M' if x['needs_majority'] else ''}{' L' if x['locked'] else ''}" for x in i['costs']))

sec('HECTOR REAL: trayectorias fijas')
h = L('hector_curves'); ys = h.pop('years')
table(['curva', 'primero', 'pico', 'T<=1'] + ys, [[k, f(v['first'], 3), f(v['peak'], 2), v['below1'] or '-'] + [f(x, 2) for x in v['pts']] for k, v in h.items()])

sec('ARQUETIPOS')
A = L('archetypes'); aggs(A)
table(['plan', 'ghg<=0', 'ext<=20', 'T<=1', 'land', 'prot', 'pop', 'lic', 'energy', 'coal', 'claimed', 'spent', 'proj', 'minO', 'cum', 'fossil', 'disast'],
      [[a['name'], ok(a, 'ok_ghg'), ok(a, 'ok_ext'), ok(a, 'ok_temp'), f(a['land'], 2), f(a['protected'], 2), f(a['pop'], 2), f(a['lic']), f(a['energy'], 0), f(a['coalition'], 2),
        f(a['claimed']), f(a['spent'], 0), f(a['projects']), f(a['min_o']), f(a['cum'], 0), f(a['fossil']), f(a['disasters'], 0)] for a in A])
w('(ghg<=0 solo cuenta si ocurre antes del cierre del ciclo)')
table(['PC acumulado', 'temp', 'mood', 'ext', 'ghg', 'proj', 'req', 'honey'], [[a['name']] + [f(x, 0) for x in a['pc_parts']] for a in A])
for a in A:
    if a['allies']: w(f"{a['name']}: " + ', '.join(f'{k} {v:.2f}' for k, v in a['allies'].items()))

def ser(rows, cols=('temp', 'tgav', 'ghg', 'ext', 'outlook', 'pc', 'pop', 'lic', 'land', 'protected', 'fuel', 'elec', 'shortage', 'hab', 'slr', 'temp_outlook', 'coalition', 'water')):
    table(['year', 'n'] + list(cols), [[r['year'], r['n']] + [f(r[c], 2 if c in ('temp', 'tgav', 'land', 'protected', 'slr', 'coalition', 'water', 'pop') else 1) for c in cols] for r in rows])

sec('SERIES (promedio de partidas vivas)')
S = L('series')
for k in ['idle', 'verde_moderada', 'fuerte', 'fuerte_sin_srm', 'rewilding']:
    if k in S: w(k); ser(S[k])

sec('SANDBOX hasta 2085 (sin derrota ni victoria)')
B = L('sandbox'); aggs(B['agg'])
for a in B['agg']:
    fo = a['first_all_ok']
    w(f"{a['name']}: cumple las 3 metas en algun informe {a['both_ok']}/{a['n']}" + (f", mediana {statistics.median(fo)}" if fo else '') + f"; claimed {a['claimed']} prot {a['protected']}")
    table(['year', 'T', 'Traw', 'Gt', 'ext', 'mood', 'PC', 'pop', 'lic', 'land', 'energy', 'short', 'hab', 'slr', 'water'],
          [[x['year'], f(x['temp'], 2), f(x['tgav'], 2), f(x['ghg']), f(x['ext']), f(x['outlook']), f(x['pc'], 0), f(x['pop'], 2), f(x['lic']), f(x['land'], 2), f(x['energy'], 0), f(x['shortage']), f(x['hab']), f(x['slr'], 2), f(x['water'], 2)] for x in a['at']])
for k, v in B['series'].items(): w(k); ser(v)
w('idle sin eventos'); ser(L('idle_det'))

sec('EVENTOS')
E = L('events')
w('idle sandbox: ' + '; '.join(f'{n} {p:.2f}@{int(y)}' for n, p, y in L('events_idle_sandbox')))
for k in ['idle', 'fuerte', 'fuerte_sin_srm', 'geoingenieria_sin_veto', 'tecno_nuclear', 'decrecimiento', 'rewilding']:
    if k in E: w(f'{k}: ' + '; '.join(f'{n} {p:.2f}@{int(y)}' for n, p, y in E[k]))

sec('PROYECTOS COMPLETADOS (ano mediano, fraccion)')
for k, v in L('completed').items():
    if v: w(f'{k}: ' + '; '.join(f'{n} {y} ({p})' for y, p, n in v))

sec('PARTIDAS DE EJEMPLO (mediana)')
for k, v in L('samples').items():
    w(f"-- {k}: {v['outcome']} aliados {v['allies']}")
    w('  mix ' + ', '.join(f'{n} {m}' for n, m in v['mix']))
    w('  ext ' + ', '.join(f'{n} {m:.1f}' for n, m in v['ext_by']))
    if k in ('idle', 'fuerte', 'fuerte_sin_srm', 'fuerte_sin_limites', 'rewilding', 'verde_moderada'):
        for r in v['rows'][1:]:
            w(f"  {r['year']} T {r['temp']:.2f}/{r['tgav']:.2f} Gt {r['ghg']:.1f} ext {r['ext']:.1f} o {r['outlook']:.1f} pc {r['pc']} {r['pc_parts']} f {r['fuel']:.0f} e {r['elec']:.0f} sh {r['shortage']:.1f} land {r['land']:.2f}+{r['protected']:.2f}")
    if k.startswith('fuerte'):
        cur = None
        for y, n in v['log']:
            if y != cur: w(f'  {y}:'); cur = y
            out[-1] += ' ' + n + ';'

sec('PALANCAS AISLADAS en 2022 (diferencia contra nada)')
V = L('levers')
for mode in ['det', 'ev']:
    for j in [1, 2]:
        b = V[0][mode][j]
        w(f"[{mode}] {b['year']} base: " + ' '.join(f'{k}={b[k]}' for k in ['temp', 'ghg', 'ext', 'outlook', 'pc', 'pop', 'energy', 'land', 'shortage']))
        table(['palanca', 'dT', 'dGt', 'dExt', 'dMood', 'dPC', 'dPop', 'dEnergy', 'dLand', 'dShort', 'dCum'],
              [[x['name']] + [f(x[mode][j][k] - b[k], d) for k, d in [('temp', 2), ('ghg', 1), ('ext', 1), ('outlook', 1), ('pc', 0), ('pop', 2), ('energy', 1), ('land', 2), ('shortage', 1)]] + [f(x['det_cum'] - V[0]['det_cum'], 0)] for x in V[1:]])
w('con reglas reales (30 semillas)'); aggs([x['real'] for x in V])

sec('PROYECTOS: impacto inmediato en 2022 y en 2050 (inyectado solo, sin eventos)')
P = {p['name']: p for p in L('projects')}
Q = L('projects_2050')
table(['proyecto', 'tipo', 'cost', 'L', 'M', 'dGt0', 'dExt0', 'claim', 'dMood0', 'dT0', 'dEn0', 'dT50', 'dGt50', 'dExt50', 'dMood50', 'dCum', 'dSh'],
      [[q['name'], P[q['name']]['kind'][:3], P[q['name']]['cost'], 'L' if P[q['name']]['locked'] else '', 'M' if P[q['name']]['majority'] else '',
        f(P[q['name']]['d_ghg'], 2), f(P[q['name']]['d_ext']), f(P[q['name']]['claimed_ext']), f(P[q['name']]['d_outlook']), f(P[q['name']]['d_temp'], 2), f(P[q['name']]['d_energy']),
        f(q['d_temp'], 3), f(q['d_ghg']), f(q['d_ext']), f(q['d_o']), f(q['d_cum'], 0), f(q['d_sh'])] for q in sorted(Q, key=lambda q: q['d_cum'])])
w('Electrify Road Vehicles en obra [ano, elec PWh, fuel PWh, Gt]: ' + ' '.join(f'[{a},{b:.0f},{c:.0f},{d:.0f}]' for a, b, c, d in L('ev_transient')))

sec('ABLACIONES sobre fuerte'); aggs(L('ablations'))
table(['ablacion', 'energy', 'land', 'claimed', 'coal', 'minO', 'spent', 'cum'], [[a['name'], f(a['energy'], 0), f(a['land'], 2), f(a['claimed']), f(a['coalition'], 2), f(a['min_o']), f(a['spent'], 0), f(a['cum'], 0)] for a in L('ablations')])
if has('extra'):
    sec('EXTRA')
    for k, v in L('extra').items():
        if k == 'runs': continue
        w(k)
        if isinstance(v, list) and v and 'outcomes' in v[0]: aggs(v)
        else: w(json.dumps(v))

sec('VARIANTES DE REGLAS'); aggs(L('variants'), lambda a: a['variant'] + '/' + a['name'])
for a in L('variants'):
    if 'first_all_ok' in a: w(f"{a['name']} sin eventos, primer ano con 3 metas: {a['first_all_ok']}")

sec('MOMENTO DE INICIO')
T = L('timing'); aggs(T['plan'])
table(['inicio', 'peak', 'cum', 'T50', 'Gt50', 'ext50', 'T85', 'raw85', 'Gt85', 'ext85'],
      [[a['name'], f(a['sandbox']['peak'], 2), f(a['sandbox']['cum'], 0)] + [f(a['sandbox']['at'][j][k], d) for j, k, d in [(0, 'temp', 2), (0, 'ghg', 1), (0, 'ext', 1), (1, 'temp', 2), (1, 'tgav', 2), (1, 'ghg', 1), (1, 'ext', 1)]] for a in T['plan'] if 'sandbox' in a])
b = V[0]
table(['inyeccion', 'dCum', 'dT85', 'dGt85', 'dExt85', 'dPop85'], [[x['name'], f(x['cum'] - b['det_cum'], 0), f(x['at'][1]['temp'] - b['det'][2]['temp'], 2), f(x['at'][1]['ghg'] - b['det'][2]['ghg']), f(x['at'][1]['ext'] - b['det'][2]['ext']), f(x['at'][1]['pop'] - b['det'][2]['pop'], 2)] for x in T['injected']])

sec('IMPULSOS en 2030 (diferencia contra base)')
I = L('impulses'); base = I['base']
for k, v in I.items():
    if k == 'base': continue
    w(k)
    table(['year', 'dT', 'dGt', 'dExt', 'dMood', 'dPC', 'dShort', 'pc_parts'], [[r[0]] + [f(r[j] - q[j], 2 if j == 1 else 1) for j in range(1, 7)] + [r[7]] for r, q in zip(v, base) if 2035 <= r[0] <= 2060 or r[0] == 2085])
w('base parts: ' + ' '.join(f'{r[0]}:{r[7]}' for r in base[1:]))

sec('REGIONES')
G = L('regions')
w('calentamiento global con habitabilidad 0: ' + ', '.join(f'{n} {t}' for n, t in G['hab_zero_at']))
for k, v in G.items():
    if k == 'hab_zero_at': continue
    for s in v:
        cnt = {}
        for r in s['regions']: cnt[r[2]] = cnt.get(r[2], 0) + 1
        w(f"{k} {s['year']}: {cnt} hab<5: {[r[0] for r in s['regions'] if r[5] < 5]} mood<5: {[r[0] for r in s['regions'] if r[4] < 5]}")
        if k == 'fuerte': w('  ' + ', '.join(f'{n} {r}/{s_}%' for n, r, s_ in s['npcs']))
    if k in ('idle', 'fuerte'):
        table(['region', 'popM', 'income', 'dev', 'mood', 'hab', 'Thi', 'licB'], v[-1]['regions'])

open(os.path.join(R, 'summary.txt'), 'w', encoding='utf8').write('\n'.join(out) + '\n')
print(len(out), 'lines; total runs', total)
