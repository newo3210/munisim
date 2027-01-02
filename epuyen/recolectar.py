"""Descarga datos públicos de Epuyén y municipios vecinos y los deja en CSV limpios.

Uso: python recolectar.py [fiscal coparticipacion personal inflacion censo clima incendios concejo]
Sin argumentos corre todas las etapas. Requiere xlrd y openpyxl.
"""
import collections
import csv
import datetime
import hashlib
import html
import io
import json
import math
import os
import re
import subprocess
import sys
import unicodedata
import xml.etree.ElementTree as ET
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import openpyxl
import xlrd

# Configuración - rutas, municipios cubiertos y punto de referencia de Epuyén.
BASE = Path(__file__).resolve().parent
CRUDO = Path(os.environ.get('EPUYEN_CRUDO', BASE / 'crudo'))
DATOS = BASE / 'datos'
MUNICIPIOS = {'epuyen': 'Epuyén', 'el hoyo': 'El Hoyo', 'cholila': 'Cholila',
              'el maiten': 'El Maitén', 'lago puelo': 'Lago Puelo'}
LAT, LON = -42.23, -71.35
ECONOMIA = 'https://economia.chubut.gov.ar/'
HOY = datetime.date.today()
avisos = []
fuentes = []


# Utilidades - normalización de texto, descargas con caché, lectura de planillas y escritura de CSV.
def norm(s):
    s = unicodedata.normalize('NFKD', str(s)).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'\s+', ' ', s).strip()


def num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def avisar(msg):
    avisos.append(msg)
    print('AVISO:', msg)


def bajar(url, nombre, refrescar=False):
    """Descarga url a la caché. Con refrescar=True vuelve a pedirla y conserva la copia previa si falla."""
    CRUDO.mkdir(parents=True, exist_ok=True)
    destino = CRUDO / nombre
    if destino.exists() and destino.stat().st_size and not refrescar:
        return destino
    tmp = destino.with_suffix(destino.suffix + '.tmp')
    r = subprocess.run(['curl', '-sfL', '--retry', '2', '-m', '300', '-o', str(tmp), url])
    if r.returncode == 0 and tmp.exists() and tmp.stat().st_size:
        tmp.replace(destino)
        return destino
    tmp.unlink(missing_ok=True)
    if destino.exists():
        avisar(f'No se pudo actualizar {url}; se usa la copia anterior')
        return destino
    raise RuntimeError(f'Falló la descarga de {url} (curl {r.returncode})')


def nombre_cache(url):
    return hashlib.sha1(url.encode()).hexdigest()[:10] + '_' + url.rsplit('/', 1)[-1]


def planilla(path):
    with open(path, 'rb') as fh:
        es_xlsx = fh.read(2) == b'PK'
    if es_xlsx:
        wb = openpyxl.load_workbook(io.BytesIO(Path(path).read_bytes()), data_only=True, read_only=True)
        return {ws.title: [[('' if v is None else v) for v in r[:80]] for r in ws.iter_rows(values_only=True, max_col=80)]
                for ws in wb.worksheets}
    wb = xlrd.open_workbook(path)
    return {s.name: [s.row_values(i) for i in range(s.nrows)] for s in wb.sheets()}


def escribir(nombre, cols, filas):
    DATOS.mkdir(exist_ok=True)
    with open(DATOS / nombre, 'w', newline='', encoding='utf-8') as fh:
        w = csv.writer(fh)
        w.writerow(cols)
        for f in filas:
            w.writerow([round(v, 2) if isinstance(v, float) else v for v in f])
    print(f'{nombre}: {len(filas)} filas')


def enlaces(pagina):
    t = bajar(ECONOMIA + pagina + '/', pagina + '.html', refrescar=True).read_text('utf-8', 'ignore')
    out = []
    for u, a in re.findall(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', t, re.S):
        if 'uploads' in u and re.search(r'\.xlsx?$', u, re.I):
            out.append((u, html.unescape(re.sub('<[^>]+>', '', a)).strip()))
    if not out:
        raise RuntimeError(f'No se encontraron planillas en {pagina}')
    return out


def bajar_todas(items):
    """items: lista de (url, refrescar)."""
    with ThreadPoolExecutor(6) as ex:
        return list(ex.map(lambda it: bajar(it[0], nombre_cache(it[0]), it[1]), items))


def fuente(conjunto, etiqueta, url):
    fuentes.append([conjunto, etiqueta, url])


def columnas_municipio(filas):
    """Ubica la fila de encabezado y las columnas de cada municipio (el nombre puede ocupar dos filas)."""
    for i, r in enumerate(filas[:15]):
        if any('epuy' in norm(v) for v in r):
            sig = filas[i + 1] if i + 1 < len(filas) else []
            cols = {}
            for j, v in enumerate(r):
                k = norm(v)
                completo = (k + ' ' + norm(sig[j] if j < len(sig) else '')).strip()
                m = MUNICIPIOS.get(k) or MUNICIPIOS.get(completo)
                if m:
                    cols[j] = m
            return i, cols
    return None, {}


# Ejecución fiscal - esquema ahorro-inversión en base devengado, acumulado del año.
FISCAL = [
    ('ingresos_corrientes', None, r'^i\. '),
    ('tributos_propios', 'ic', r'jurisdiccion municipal'),
    ('impuesto_inmobiliario', 'ic', r'^inmobiliario'),
    ('impuesto_automotor', 'ic', r'automotor'),
    ('ingresos_brutos', 'ic', r'^ingresos brutos$'),
    ('planes_pago_morosos', 'ic', r'planes de pago'),
    ('tasas', 'ic', r'tasas'),
    ('derechos', 'ic', r'derechos'),
    ('coparticipacion', 'ic', r'jurisdiccion provincial'),
    ('regalias', 'ic', r'^regalias$'),
    ('otros_ingresos_propios', 'ic', r'no tributarios|vta\.? ?bienes|venta de bienes|rentas de la propiedad'),
    ('transferencias_recibidas', 'ic', r'transferencias corrientes'),
    ('atp_corrientes', 'ic', r'tesoro provincial'),
    ('atn_corrientes', 'ic', r'tesoro nacional'),
    ('gastos_corrientes', None, r'^ii\. '),
    ('personal', 'gc', r'personal'),
    ('bienes_consumo', 'gc', r'bienes de consumo'),
    ('servicios', 'gc', r'^-?\s*servicios$'),
    ('intereses', 'gc', r'rentas de la propiedad'),
    ('transferencias_otorgadas', 'gc', r'transferencias corrientes'),
    ('resultado_corriente', None, r'^iii\. '),
    ('ingresos_capital', None, r'^iv\. '),
    ('transferencias_capital', 'ik', r'transferencias de capital'),
    ('gastos_capital', None, r'^v\. '),
    ('ingresos_totales', 'fin', r'ingresos totales'),
    ('gastos_totales', 'fin', r'gastos totales'),
    ('resultado_financiero', 'fin', r'resultado financiero'),
    ('remanente_anterior', 'fin', r'remanente financiero'),
    ('endeudamiento_nuevo', 'fin', r'endeudamiento publico'),
    ('amortizacion_deuda', 'fin', r'amortiz\.'),
]
SECCIONES = {'i': 'ic', 'ii': 'gc', 'iii': '', 'iv': 'ik', 'v': 'gk', 'vi': ''}
CORTES = {'marzo': 'T1', 'junio': 'T2', 'septiembre': 'T3', 'diciembre': 'T4'}


def fiscal():
    items = []
    for u, a in enlaces('infopresmuni'):
        k = norm(a)
        if 'planta' in k:
            continue
        y = re.search(r'20\d\d', k)
        corte = 'presupuesto' if 'presupuesto' in k else next((v for m, v in CORTES.items() if m in k), None)
        if not y or not corte:
            avisar(f'Planilla fiscal sin período reconocido: {a}')
            continue
        items.append((int(y.group()), corte, a, u))
    archivos = bajar_todas([(u, y >= HOY.year - 1) for y, _, _, u in items])
    claves = [c for c, _, _ in FISCAL]
    resumen, detalle = {}, []
    for (y, corte, a, u), f in zip(items, archivos):
        fuente('fiscal', a, u)
        for hoja, filas in planilla(f).items():
            i0, cols = columnas_municipio(filas)
            if i0 is None:
                avisar(f'{a} / {hoja}: no se encontró el encabezado')
                continue
            sec = 'fin' if 'financ' in norm(hoja) else ''
            for r in filas[i0 + 2:]:
                lab = re.sub(r'\s+', ' ', str(r[0])).strip()
                if not lab:
                    continue
                c = norm(lab)
                m = re.match(r'^(i{1,3}|iv|vi?)\. ', c)
                if m and sec != 'fin':
                    sec = SECCIONES[m.group(1)]
                clave = next((k for k, s, p in FISCAL if (s is None or s == sec) and re.search(p, c)), None)
                for j, mun in cols.items():
                    v = r[j] if j < len(r) else ''
                    if not num(v):
                        continue
                    detalle.append([y, corte, mun, hoja.strip(), lab, float(v)])
                    if clave:
                        d = resumen.setdefault((y, corte, mun), collections.defaultdict(float))
                        d[clave] += v
    for (y, corte, mun), d in resumen.items():
        if abs(d['ingresos_totales'] - d['gastos_totales'] - d['resultado_financiero']) > 1000:
            avisar(f'Fiscal {y} {corte} {mun}: el resultado no cierra')
        if abs(d['tributos_propios'] + d['coparticipacion'] + d['otros_ingresos_propios']
               + d['transferencias_recibidas'] - d['ingresos_corrientes']) > max(1000, 0.005 * d['ingresos_corrientes']):
            avisar(f'Fiscal {y} {corte} {mun}: los componentes no suman los ingresos corrientes')
    escribir('fiscal_resumen.csv', ['anio', 'periodo', 'municipio'] + claves,
             [[*k, *[round(d[c]) for c in claves]] for k, d in sorted(resumen.items())])
    escribir('fiscal_detalle.csv', ['anio', 'periodo', 'municipio', 'hoja', 'concepto', 'valor'], detalle)


# Planta de personal - cargos y nómina semestral informados a la Provincia.
def personal():
    urls = [(u, a) for u, a in enlaces('infopresmuni') if 'planta' in norm(a)]
    archivos = bajar_todas([(u, True) for u, _ in urls])
    datos = {}
    for (u, a), f in sorted(zip(urls, archivos), key=lambda t: t[0][0]):  # la versión más nueva pisa a la anterior
        fuente('personal', a, u)
        for hoja, filas in planilla(f).items():
            if 'contrat' not in norm(hoja):
                continue
            i0, cols = columnas_municipio(filas)
            for i, r in enumerate(filas[i0 + 2:-2], i0 + 2):
                m = re.match(r'(junio|diciembre) (20\d\d)', norm(r[0]))
                if not m:
                    continue
                per = f"{m.group(2)}-{'06' if m.group(1) == 'junio' else '12'}"
                p, c = filas[i + 1], filas[i + 2]
                for j, mun in cols.items():
                    if num(r[j]) and r[j] > 0:
                        vals = [x if num(x) else 0 for x in (p[j], c[j], r[j], p[j + 1], c[j + 1], r[j + 1])]
                        datos[(per, mun)] = [per, mun, *[round(x) for x in vals]]
    escribir('personal.csv', ['periodo', 'municipio', 'planta', 'contratos', 'total',
                              'nomina_planta', 'nomina_contratos', 'nomina_total'], [datos[k] for k in sorted(datos)])


# Coparticipación - cada pago semanal, con retenciones cuando la planilla las informa.
COPART = [('regalias_petroleo', 'petrol'), ('regalias_gas', 'gas'), ('regalias_hidro', 'hidroel'),
          ('consenso_fiscal', 'consenso'), ('bono_compensacion', 'bono'), ('ingresos_brutos', 'iibb'),
          ('coparticipacion_federal', 'federal'), ('fondo_solidario', 'solidario')]


def fecha_hoja(top, hoja, anio):
    for v in top:
        if isinstance(v, datetime.datetime):
            return v.date().isoformat()
        if num(v) and 40000 < v < 60000:
            return (datetime.date(1899, 12, 30) + datetime.timedelta(days=v)).isoformat()
    m = re.match(r'(\d{1,2})-(\d{1,2})', hoja.strip())
    return f'{anio}-{int(m.group(2)):02d}-{int(m.group(1)):02d}' if m else ''


def coparticipacion():
    items, anio = [], None
    for u, a in enlaces('infocopmuni'):
        k = norm(a)
        if 'masa' in k:
            anio = int(re.search(r'20\d\d', k).group())
            continue
        q = re.search(r'([1-4])', k)
        if anio and q:
            items.append((anio, int(q.group(1)), u))
        else:
            avisar(f'Planilla de coparticipación no reconocida: {a}')
    archivos = bajar_todas([(u, y >= HOY.year - 1) for y, _, u in items])
    claves = ['coparticipacion_federal', 'consenso_fiscal', 'regalias_petroleo', 'regalias_gas',
              'regalias_hidro', 'ingresos_brutos', 'bono_compensacion', 'fondo_solidario', 'otros']
    pagos = []
    for (y, q, u), f in zip(items, archivos):
        fuente('coparticipacion', f'{y} T{q}', u)
        suma, control = collections.Counter(), {}
        for hoja, filas in planilla(f).items():
            i0 = next((i for i, r in enumerate(filas[:15]) if any('total' in norm(v) for v in r)), None)
            if i0 is None:
                avisar(f'Coparticipación {y} T{q} / {hoja}: sin encabezado')
                continue
            top = [v for r in filas[:i0] for v in r if v != '']
            etiqueta = norm(hoja) + ' ' + norm(' '.join(str(v) for v in top[:6]))
            if 'acum' in etiqueta:
                continue
            h = [norm(v) for v in filas[i0]]
            t = next(j for j, v in enumerate(h) if 'total' in v)
            es_total = 'trimestre' in etiqueta
            fecha = '' if es_total else fecha_hoja(top, hoja, y)
            if not es_total and not fecha:
                avisar(f'Coparticipación {y} T{q} / {hoja}: hoja sin fecha, se omite')
                continue
            for r in filas[i0 + 1:]:
                mun = MUNICIPIOS.get(re.sub(r'^municipalidad de ', '', norm(r[0]))) if r else None
                if not mun:
                    continue
                val = lambda j: float(r[j]) if j < len(r) and num(r[j]) else 0.0
                if es_total:
                    control[mun] = val(t)
                    continue
                d = collections.defaultdict(float)
                for j in range(1, t):
                    d[next((c for c, p in COPART if p in h[j]), 'otros')] += val(j)
                ret = {'issys': 0.0, 'otras': 0.0}
                for j in range(t + 1, len(h)):
                    if 'issys' in h[j]:
                        ret['issys'] += val(j)
                    elif 'retenc' in h[j]:
                        ret['otras'] += val(j)
                if abs(sum(d.values()) - val(t)) > 10:
                    avisar(f'Coparticipación {fecha} {mun}: los componentes no suman el total')
                suma[mun] += val(t)
                pagos.append([fecha, y, f'T{q}', mun, *[d[c] for c in claves], val(t),
                              ret['issys'], ret['otras'], val(t) - ret['issys'] - ret['otras']])
        for mun in MUNICIPIOS.values():
            if mun not in suma:
                avisar(f'Coparticipación {y} T{q} {mun}: no se encontraron pagos')
            elif mun not in control:
                avisar(f'Coparticipación {y} T{q} {mun}: falta el total trimestral de control')
        for mun, v in control.items():
            if abs(suma[mun] - v) > 100:
                avisar(f'Coparticipación {y} T{q} {mun}: pagos {suma[mun]:.0f} vs total trimestral {v:.0f}')
    pagos.sort(key=lambda r: (r[1], r[2], r[0], r[3]))
    escribir('coparticipacion.csv', ['fecha', 'anio', 'trimestre', 'municipio', *claves, 'total_bruto',
                                     'retencion_issys', 'otras_retenciones', 'total_neto'], pagos)


# Inflación - IPC nacional del INDEC para pasar montos a pesos constantes.
def inflacion():
    u = 'https://apis.datos.gob.ar/series/api/series/?ids=148.3_INIVELNAL_DICI_M_26&limit=1000&format=csv'
    fuente('inflacion', 'IPC nacional, nivel general (dic 2016 = 100)', u)
    filas = list(csv.reader(open(bajar(u, 'ipc.csv', True), encoding='utf-8')))[1:]
    escribir('ipc.csv', ['mes', 'ipc'], [[f[0][:7], f[1]] for f in filas])


# Censo 2022 - totales de Epuyén y detalle por radio censal.
CENSO_VARS = {
    'VIVIENDA_CODLOC', 'VIVIENDA_V01', 'VIVIENDA_V02', 'VIVIENDA_V04',
    'HOGAR_H14', 'HOGAR_H18', 'HOGAR_H19', 'HOGAR_H20CP', 'HOGAR_H22', 'HOGAR_H23', 'HOGAR_H24A',
    'HOGAR_H24B', 'HOGAR_H24C', 'HOGAR_INMAT', 'HOGAR_IPMH', 'HOGAR_NBI_TOT', 'HOGAR_TIPHOGAR',
    'PERSONA_EDADGRU', 'PERSONA_P02', 'PERSONA_CONDACT', 'PERSONA_DESCAPOR', 'PERSONA_P30',
    'PERSONA_LETRA', 'PERSONA_P13', 'PERSONA_P17', 'PERSONA_P19', 'PERSONA_P20', 'PERSONA_MNI',
}


def censo():
    raiz = 'https://infra.datos.gob.ar/catalog/indec/dataset/48/distribution/'
    u, ud = raiz + '48.7/download/26-chubut-2022.zip', raiz + '48.26/download/diccionario-variables.csv'
    fuente('censo', 'Censo 2022 por radio censal, Chubut', u)
    z = zipfile.ZipFile(bajar(u, 'censo.zip'))
    desc = {r['cod_variable']: r['descripcion'] for r in csv.DictReader(open(bajar(ud, 'vars.csv'), encoding='utf-8-sig'))}
    leer = lambda n: csv.DictReader(io.TextIOWrapper(z.open(f'26-chubut-2022-{n}.csv'), encoding='utf-8-sig'))
    gl = collections.defaultdict(dict)
    for r in leer('vivienda'):
        if r['cod_variable'] == 'VIVIENDA_CODGL':
            gl[r['codigo']][norm(r['categoria'])] = int(r['cantidad'])
    radios = {cod for cod, g in gl.items() if 'epuyen' in g}
    for cod in radios:
        if len(gl[cod]) > 1:
            avisar(f'Censo: el radio {cod} es compartido {gl[cod]}')
    agg, por_radio = collections.Counter(), collections.Counter()
    for n in ('vivienda', 'hogar', 'persona'):
        for r in leer(n):
            if r['codigo'] in radios and r['cod_variable'] in CENSO_VARS:
                k = (r['cod_variable'], r['cod_categoria'], re.sub(r'\s+', ' ', r['categoria']))
                agg[('Total', *k)] += int(r['cantidad'])
                por_radio[(r['codigo'], *k)] += int(r['cantidad'])
    agg.update(por_radio)
    orden = lambda t: (t[0] != 'Total', t[0], t[1], int(t[2]) if t[2].isdigit() else 0)
    escribir('censo_2022.csv', ['radio', 'cod_variable', 'variable', 'cod_categoria', 'categoria', 'cantidad'],
             [[m, v, desc.get(v, ''), c, cat, agg[(m, v, c, cat)]] for m, v, c, cat in sorted(agg, key=orden)])


# Clima - reanálisis diario de Open-Meteo agregado por mes.
def clima():
    fin = HOY - datetime.timedelta(days=6)
    variables = 'temperature_2m_mean,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,relative_humidity_2m_min'
    u = (f'https://archive-api.open-meteo.com/v1/archive?latitude={LAT}&longitude={LON}&start_date=1996-01-01'
         f'&end_date={fin}&daily={variables}&timezone=America%2FArgentina%2FBuenos_Aires')
    fuente('clima', 'Open-Meteo, reanálisis diario en Epuyén', u)
    d = json.loads(bajar(u, 'clima.json', True).read_text('utf-8'))['daily']
    meses = collections.defaultdict(list)
    for i, dia in enumerate(d['time']):
        fila = [d[v][i] for v in variables.split(',')]
        if None not in fila:
            meses[dia[:7]].append(fila)
    out = []
    for mes, f in sorted(meses.items()):
        med, mx, mn, pr, vi, hr = zip(*f)
        n = len(f)
        out.append([mes, n, sum(med) / n, sum(mx) / n, sum(mn) / n, max(mx), min(mn), sum(pr),
                    sum(p < 1 for p in pr), sum(t >= 25 for t in mx), sum(t < 0 for t in mn),
                    sum(max(0, 18 - t) for t in med), sum(vi) / n, sum(hr) / n])
    escribir('clima_mensual.csv', ['mes', 'dias', 'temp_media', 'temp_max_media', 'temp_min_media', 'temp_max', 'temp_min',
                                   'precipitacion_mm', 'dias_sin_lluvia', 'dias_25c_o_mas', 'dias_helada',
                                   'grados_dia_calefaccion_18', 'viento_max_medio_kmh', 'humedad_min_media'], out)


# Incendios - focos de calor VIIRS (NASA FIRMS) por mes, a 20 y 60 km de Epuyén.
def incendios():
    def url(y):
        return f'https://firms.modaps.eosdis.nasa.gov/data/country/viirs-snpp/{y}/viirs-snpp_{y}_Argentina.csv'

    def uno(y):
        try:
            return y, bajar(url(y), f'f{y}.csv')
        except RuntimeError:
            if y >= HOY.year - 1:
                avisar(f'FIRMS todavía no publica el archivo anual {y}')
                return y, None
            raise

    with ThreadPoolExecutor(6) as ex:
        archivos = [(y, f) for y, f in ex.map(uno, range(2012, HOY.year)) if f]
    fuente('incendios', 'NASA FIRMS, VIIRS S-NPP anual Argentina', url(archivos[-1][0]).replace(str(archivos[-1][0]), '{anio}'))
    kx = 111.2 * math.cos(math.radians(LAT))
    out = []
    for y, f in archivos:
        c20, c60, dias = collections.Counter(), collections.Counter(), collections.defaultdict(set)
        for r in csv.DictReader(open(f, encoding='utf-8')):
            la = float(r['latitude'])
            if abs(la - LAT) > 0.6 or r.get('type', '0') != '0' or r['confidence'] == 'l':
                continue
            km = math.hypot((la - LAT) * 111.2, (float(r['longitude']) - LON) * kx)
            mes = r['acq_date'][:7]
            if km <= 60:
                c60[mes] += 1
            if km <= 20:
                c20[mes] += 1
                dias[mes].add(r['acq_date'])
        for m in range(1, 13):
            mes = f'{y}-{m:02d}'
            out.append([mes, c20[mes], len(dias[mes]), c60[mes]])
    escribir('focos_calor_mensual.csv', ['mes', 'focos_20km', 'dias_con_foco_20km', 'focos_60km'], out)


# Concejo Deliberante - índice del digesto (sin títulos, que suelen traer nombres) y videos de sesiones.
CATALOGO_HCD = 'https://www.hcdepuyen.gob.ar/digesto/data/catalog.json'
VIDEOS_HCD = 'https://www.youtube.com/feeds/videos.xml?channel_id=UC9rcHc9qP8P7oE05EKEAKWQ'
TIPOS_NORMA = {'ordenanzas': 'ordenanza', 'resoluciones': 'resolucion',
               'declaraciones': 'declaracion', 'comunicaciones': 'comunicacion'}
TEMAS = [  # gana el primero que coincide
    ('emergencias', r'emergencia|catastrof|incendi|igne|bomber|alerta|hanta|interfase'),
    ('tributos', r'\btasas?\b|impuest|impositiv|tarifari|tributari|moratoria|modulo municipal|eximi|exenc|descuent|cobro|habilitacion comercial|ingresos brutos|infraccion|faltas'),
    ('presupuesto', r'presupuest|partida|calculo de recursos|aporte|subsidio|prestamo|credito|deuda|fondo|desequilibrio|cuentas? (bancaria|en banco|banco)|plazos? f'),
    ('obras', r'\bobras?\b|construcci|red de (gas|agua)|agua potable|pozos? de agua|gasoducto|gas domiciliario|captacion|vivienda|i\.?p\.?v|cloac|alumbrado|caminos|cordon|refaccion'),
    ('tierras', r'adjudic|tierras?\b|\blotes?\b|parcela|fracciona|mensura|ocupacion|cesion|transfer|inmueble|catastr|comodato|desafecta|donacion|titularidad|calle cedida'),
    ('personal', r'dietas|sueldo|salari|remunera|retribucion|personal|escalafon|bonific|viatico|representacion|planta (permanente|temporaria)|empleado'),
    ('ambiente', r'ambient|bosque|residuo|\brsu\b|recicl|miner|\bmina\b|reserva|parque|forest|arbol|laguna|lago|contamina|area natural|cuenca'),
    ('produccion', r'aserradero|produc|artesan|feria|industrial|turis|molino|lena\b|emprend|cooperativa|riego|economia social'),
    ('institucional', r'concejal|autoridad|receso|sesion|comision|representante|renuncia|licencia|secretari|reglamento|bloque|reuni|veto|elector|elecci|banca del vecino|digesto'),
    ('social', r'interes|ayuda|beca|cultur|deport|escuela|educa|salud|hospital|biblioteca|homenaje|reconoc|ilustre|huesped de honor|nombre.{0,4} (de |a )?(la )?calle|encuentro|taller|tecnicatura|profesorado|estudiant'),
    ('convenios', r'convenio|adhesi|adhier|ratific'),
]
MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
         'septiembre', 'octubre', 'noviembre', 'diciembre']


def leer_csv(nombre):
    if not (DATOS / nombre).exists():
        return []
    with open(DATOS / nombre, encoding='utf-8', newline='') as fh:
        return list(csv.DictReader(fh))


def tema_norma(item):
    t = norm(item.get('titulo') or '')
    if item.get('tituloFuente') == 'filename' or re.fullmatch(r'[\d/ .-]*(honorable concejo deliberante)?', t):
        return 'sin_titulo'
    return next((tema for tema, p in TEMAS if re.search(p, t)), 'otros')


def fecha_sesion(texto, publicada):
    """Fecha de la sesión según el título o la descripción; vacía si no aparece."""
    t = norm(texto)
    m = re.search(r'\b(20\d\d)[ -](\d\d)[ -](\d\d)\b', t)
    if m:
        return '-'.join(m.groups())
    m = re.search(r'\b(\d{1,2}) de (' + '|'.join(MESES) + r')(?: (?:de|del) (20\d\d))?', t)
    if not m:
        return ''
    mes, anio = MESES.index(m.group(2)) + 1, int(m.group(3) or publicada[:4])
    if not m.group(3) and mes - int(publicada[5:7]) > 6:
        anio -= 1
    try:
        return datetime.date(anio, mes, int(m.group(1))).isoformat()
    except ValueError:
        return ''


def concejo():
    fuente('concejo', 'Catálogo del digesto del Concejo Deliberante', CATALOGO_HCD)
    cat = json.loads(bajar(CATALOGO_HCD, 'hcd_catalogo.json', True).read_text('utf-8'))
    items = cat.get('items') or []
    if cat.get('error'):
        avisar(f"Digesto: el catálogo informa un error ({cat['error']})")
    previo = leer_csv('digesto_indice.csv')
    if not items or len(items) < 0.9 * len(previo):
        raise RuntimeError(f'El catálogo del digesto trae {len(items)} normas y antes había {len(previo)}')
    manual = {(r['tipo'], r['anio'], r['numero']): r['tema'] for r in leer_csv('concejo_2026.csv')}
    vistos = collections.Counter((i['tipo'], i['anio'], i['numero']) for i in items)
    filas = []
    for i in sorted(items, key=lambda i: (i['tipo'], i['anio'], i['numero'], i['id'])):
        tipo = TIPOS_NORMA.get(i['tipo'], i['tipo'])
        tema = manual.get((tipo, str(i['anio']), str(i['numero']))) or tema_norma(i)
        filas.append([tipo, i['anio'], i['numero'], tema, i.get('origin') or '',
                      int(vistos[(i['tipo'], i['anio'], i['numero'])] > 1), i.get('pdfUrl') or ''])
    escribir('digesto_indice.csv', ['tipo', 'anio', 'numero', 'tema', 'origen', 'duplicada', 'url'], filas)

    # El canal solo publica los últimos 15 videos, así que se conservan los ya registrados.
    fuente('concejo', 'Canal de YouTube del Concejo Deliberante', VIDEOS_HCD)
    cols = ['id', 'fecha_sesion', 'fecha_publicacion', 'titulo', 'duracion_min', 'vistas', 'url']
    videos = {r['id']: r for r in leer_csv('sesiones_video.csv')}
    ns = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015',
          'm': 'http://search.yahoo.com/mrss/'}
    try:
        entradas = ET.parse(bajar(VIDEOS_HCD, 'hcd_videos.xml', True)).getroot().findall('a:entry', ns)
    except (RuntimeError, ET.ParseError) as e:
        avisar(f'No se pudo leer el canal de YouTube: {e}')
        entradas = []
    for e in entradas:
        vid, titulo = e.findtext('yt:videoId', '', ns), e.findtext('a:title', '', ns).strip()
        utc = datetime.datetime.fromisoformat(e.findtext('a:published', '', ns))
        pub = (utc - datetime.timedelta(hours=3)).date().isoformat()
        stats = e.find('.//m:statistics', ns)
        r = videos.setdefault(vid, dict.fromkeys(cols, ''))
        r.update(id=vid, fecha_publicacion=pub, titulo=titulo, url=f'https://www.youtube.com/watch?v={vid}')
        r['fecha_sesion'] = r['fecha_sesion'] or fecha_sesion(titulo + ' ' + e.findtext('.//m:description', '', ns), pub)
        if stats is not None:
            r['vistas'] = stats.get('views', '')
    orden = sorted(videos.values(), key=lambda r: (r['fecha_sesion'] or r['fecha_publicacion'] or '0', r['id']))
    escribir('sesiones_video.csv', cols, [[r[c] for c in cols] for r in orden])


# Ejecución - corre las etapas pedidas y deja el registro de fuentes y avisos.
ETAPAS = {f.__name__: f for f in (fiscal, personal, coparticipacion, inflacion, censo, clima, incendios, concejo)}

if __name__ == '__main__':
    pedidas = sys.argv[1:] or list(ETAPAS)
    for e in pedidas:
        if e not in ETAPAS:
            sys.exit(f'Etapa desconocida: {e}. Opciones: {", ".join(ETAPAS)}')
    for e in pedidas:
        ETAPAS[e]()
    previas = []
    if (DATOS / 'fuentes.csv').exists():
        previas = [r for r in list(csv.reader(open(DATOS / 'fuentes.csv', encoding='utf-8')))[1:] if r[0] not in pedidas]
    escribir('fuentes.csv', ['conjunto', 'descripcion', 'url', 'fecha_extraccion'],
             previas + [[*f, HOY.isoformat()] for f in fuentes])
    (DATOS / 'avisos.txt').write_text('\n'.join(avisos) + ('\n' if avisos else 'Sin avisos.\n'), encoding='utf-8')
