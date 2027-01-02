import { createClient } from '@supabase/supabase-js'
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const datos = join(raiz, '..', 'epuyen', 'datos')

// Env load - reads the local keys without printing them.
function leerEnv() {
  const texto = readFileSync(join(raiz, '.env.local'), 'utf8').replace(/^\uFEFF/, '')
  const env = {}
  for (const linea of texto.split(/\r?\n/)) {
    const corte = linea.indexOf('=')
    if (corte < 1) continue
    env[linea.slice(0, corte).trim()] = linea.slice(corte + 1).trim()
  }
  return env
}

// CSV parse - keeps quoted commas inside one field.
function parseCsv(texto) {
  const filas = []
  let campo = ''
  let fila = []
  let citado = false
  for (let i = 0; i < texto.length; i += 1) {
    const c = texto[i]
    if (citado) {
      if (c === '"' && texto[i + 1] === '"') {
        campo += '"'
        i += 1
      } else if (c === '"') citado = false
      else campo += c
    } else if (c === '"') citado = true
    else if (c === ',') {
      fila.push(campo)
      campo = ''
    } else if (c === '\n') {
      fila.push(campo.replace(/\r$/, ''))
      filas.push(fila)
      fila = []
      campo = ''
    } else campo += c
  }
  if (campo || fila.length) {
    fila.push(campo.replace(/\r$/, ''))
    filas.push(fila)
  }
  const [cabecera, ...cuerpo] = filas.filter((item) => item.some((valor) => valor !== ''))
  return cuerpo.map((item) => Object.fromEntries(cabecera.map((clave, i) => [clave, item[i] ?? ''])))
}

function numero(valor) {
  return Number(valor || 0)
}

function millones1(pesos) {
  return Number((pesos / 1_000_000).toFixed(1))
}

// Epuyén rows - the municipal board only shows this town's published series.
function deEpuyen(filas) {
  return filas.filter((fila) => fila.municipio === 'Epuyén')
}

const env = leerEnv()
if (!env.VITE_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error('Faltan las claves de la base en .env.local')
}

const db = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
const exportado = spawnSync('npx', ['--yes', 'tsx', 'scripts/exportar-tablero.ts'], {
  cwd: raiz,
  encoding: 'utf8',
  shell: true,
})
if (exportado.status !== 0) {
  throw new Error(exportado.stderr || 'No se pudo exportar el tablero')
}
const tablero = JSON.parse(exportado.stdout)

const archivos = readdirSync(datos).filter((nombre) => nombre.endsWith('.csv'))
const datasets = archivos.map((archivo) => ({
  id: archivo.replace(/\.csv$/, ''),
  archivo,
  filas: parseCsv(readFileSync(join(datos, archivo), 'utf8')),
  actualizado_en: new Date().toISOString(),
}))

const copa = deEpuyen(datasets.find((item) => item.id === 'coparticipacion')?.filas ?? [])
const pagosCopa = copa.map((fila) => ({ fecha: fila.fecha, neto: numero(fila.total_neto) }))
const porMes = new Map()
for (const pago of pagosCopa) {
  const mes = pago.fecha.slice(0, 7)
  const actual = porMes.get(mes) ?? { mes, neto: 0, pagos: 0 }
  actual.neto += pago.neto
  actual.pagos += 1
  porMes.set(mes, actual)
}
const ultimoMes = pagosCopa.at(-1)?.fecha.slice(0, 7)
const copaReciente = copa
  .filter((fila) => fila.fecha.startsWith(ultimoMes ?? ''))
  .map((fila) => ({
    fecha: fila.fecha,
    neto: millones1(numero(fila.total_neto)),
    federal: millones1(numero(fila.coparticipacion_federal)),
    petroleo: millones1(numero(fila.regalias_petroleo)),
  }))

const cortesFiscales = deEpuyen(datasets.find((item) => item.id === 'fiscal_resumen')?.filas ?? []).map((fila) => ({
  anio: Number(fila.anio),
  periodo: fila.periodo,
  ingresos: numero(fila.ingresos_totales),
  tributos: numero(fila.tributos_propios),
  coparticipacion: numero(fila.coparticipacion),
  personal: numero(fila.personal),
  gastos: numero(fila.gastos_totales),
  remanente: numero(fila.remanente_anterior),
  resultado: numero(fila.resultado_financiero),
}))

const cortesPlanta = deEpuyen(datasets.find((item) => item.id === 'personal')?.filas ?? []).map((fila) => ({
  periodo: fila.periodo,
  planta: numero(fila.planta),
  contratos: numero(fila.contratos),
  total: numero(fila.total),
  nomina: numero(fila.nomina_total),
}))

if (pagosCopa.length) {
  tablero.pagosCopa = pagosCopa
  tablero.copaMensual = [...porMes.values()]
  tablero.copaReciente = copaReciente
}
if (cortesFiscales.length) tablero.cortesFiscales = cortesFiscales
if (cortesPlanta.length) tablero.cortesPlanta = cortesPlanta

const ahora = new Date().toISOString()
const { error: errorDatos } = await db.from('dataset_csv').upsert(datasets)
if (errorDatos) throw new Error(errorDatos.message)
const { error: errorTablero } = await db.from('conjunto_publico').upsert({
  id: 'tablero',
  payload: tablero,
  actualizado_en: ahora,
})
if (errorTablero) throw new Error(errorTablero.message)

const { count, error: errorCapas } = await db.from('capa_trabajo').select('id', { count: 'exact', head: true })
if (errorCapas) throw new Error(errorCapas.message)
if ((count ?? 0) === 0) {
  const capas = [
    { id: 'mapa-general', nombre: 'Mapa General', visible: true, origen: 'general', orden: 0 },
    ...tablero.gabinete.map((puesto, i) => ({
      id: `gab-${i}`,
      nombre: puesto.cargo,
      visible: false,
      origen: 'gabinete',
      orden: i + 1,
    })),
  ]
  const { error: alta } = await db.from('capa_trabajo').insert(capas)
  if (alta) throw new Error(alta.message)
}

console.log(
  JSON.stringify({
    datasets: datasets.length,
    pagosCopa: tablero.pagosCopa.length,
    cortesFiscales: tablero.cortesFiscales.length,
    cortesPlanta: tablero.cortesPlanta.length,
    normas: tablero.normas.length,
  }),
)
