import { hoyIso } from './calendario'
import { SIN_DATO, type AreaDibujada, type MarcaUsuario } from './estado'
import { CORTES_FISCALES, PAGOS_COPA, PRESUPUESTOS } from './historico'
import { NORMAS_2026 } from './normas2026'
import type { AvisoManual } from './calendario'
import type { MaterialNota } from './materiales'

// First administrative year archived by the automatic close.
const ANIO_ARCHIVO = 2026

// Period kind - week close, year close, or the opening of a new recording year.
export type TipoCierre = 'semana' | 'anio' | 'apertura'

// Saved period summary - only figures that exist in the board or the public series.
export type ResumenPeriodo = {
  id: string
  tipo: TipoCierre
  desde: string
  hasta: string
  cerradoEn: string
  titulo: string
  tesoreria: string
  coparticipacion: number | null
  pagosCopa: number
  normas: number
  notas: number
  avisos: number
  marcas: number
  areas: number
  presupuesto: number | null
  corteFiscal: string
  detalle: string[]
}

// Board slice used to count dated activities inside a period.
export type FuentesCierre = {
  materiales: MaterialNota[]
  manuales: AvisoManual[]
  marcas: MarcaUsuario[]
  areas: AreaDibujada[]
}

// Monday of a local date - administrative weeks run Monday to Sunday.
export function lunesDeIso(dia: string): string {
  const fecha = new Date(`${dia}T00:00:00`)
  const corrimiento = (fecha.getDay() + 6) % 7
  fecha.setDate(fecha.getDate() - corrimiento)
  return hoyIso(fecha)
}

// Sunday after a Monday - last day of the administrative week.
export function domingoDeLunes(lunes: string): string {
  const fecha = new Date(`${lunes}T00:00:00`)
  fecha.setDate(fecha.getDate() + 6)
  return hoyIso(fecha)
}

// Day inside a closed range - inclusive ISO comparison.
function enRango(dia: string, desde: string, hasta: string): boolean {
  return dia >= desde && dia <= hasta
}

// Date part of a timestamp - local calendar day when the value is parseable.
function diaDe(valor: string | undefined): string | null {
  if (!valor) return null
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return valor.slice(0, 10) || null
  return hoyIso(fecha)
}

// Completed weeks - every Monday-Sunday span whose Sunday is already past.
export function semanasCompletas(hoy: string): { desde: string; hasta: string }[] {
  const lista: { desde: string; hasta: string }[] = []
  let lunes = lunesDeIso(`${ANIO_ARCHIVO}-01-01`)
  while (true) {
    const domingo = domingoDeLunes(lunes)
    if (domingo >= hoy) break
    lista.push({ desde: lunes, hasta: domingo })
    const siguiente = new Date(`${lunes}T00:00:00`)
    siguiente.setDate(siguiente.getDate() + 7)
    lunes = hoyIso(siguiente)
  }
  return lista
}

// Closed years - every finished year from the archive start up to last year.
export function aniosCerrados(hoy: string): number[] {
  const actual = Number(hoy.slice(0, 4))
  const lista: number[] = []
  for (let anio = ANIO_ARCHIVO; anio < actual; anio += 1) lista.push(anio)
  return lista
}

// Week summary - public movements and dated board activity for one Monday-Sunday span.
export function armarResumenSemana(desde: string, hasta: string, fuentes: FuentesCierre): ResumenPeriodo {
  const pagos = PAGOS_COPA.filter((pago) => enRango(pago.fecha, desde, hasta))
  const normas = NORMAS_2026.filter((norma) => enRango(norma.fecha, desde, hasta))
  const notas = fuentes.materiales.filter((item) => {
    const dia = diaDe(item.creado)
    return dia ? enRango(dia, desde, hasta) : false
  })
  const avisos = fuentes.manuales.filter((aviso) => enRango(aviso.fecha, desde, hasta))
  const marcas = fuentes.marcas.filter((marca) => {
    const dia = diaDe(marca.creado)
    return dia ? enRango(dia, desde, hasta) : false
  })
  const areas = fuentes.areas.filter((area) => {
    const dia = diaDe(area.creado)
    return dia ? enRango(dia, desde, hasta) : false
  })
  const neto = pagos.reduce((suma, pago) => suma + pago.neto, 0)
  return {
    id: `semana-${desde}`,
    tipo: 'semana',
    desde,
    hasta,
    cerradoEn: new Date().toISOString(),
    titulo: `Semana ${desde} a ${hasta}`,
    tesoreria: SIN_DATO,
    coparticipacion: pagos.length ? neto : null,
    pagosCopa: pagos.length,
    normas: normas.length,
    notas: notas.length,
    avisos: avisos.length,
    marcas: marcas.length,
    areas: areas.length,
    presupuesto: null,
    corteFiscal: SIN_DATO,
    detalle: [
      ...pagos.map((pago) => `Coparticipación ${pago.fecha}`),
      ...normas.map((norma) => `${norma.tipo} ${norma.numero}`),
      ...notas.map((nota) => `Nota: ${nota.titulo}`),
      ...marcas.map((marca) => `Marca: ${marca.titulo}`),
      ...areas.map((area) => `Área: ${area.titulo}`),
    ],
  }
}

// Year summary - public annual figures plus dated activity recorded that year.
export function armarResumenAnio(anio: number, fuentes: FuentesCierre): ResumenPeriodo {
  const desde = `${anio}-01-01`
  const hasta = `${anio}-12-31`
  const semana = armarResumenSemana(desde, hasta, fuentes)
  const presupuesto = PRESUPUESTOS.find((item) => item.anio === anio)
  const cortes = CORTES_FISCALES.filter((item) => item.anio === anio && /^T[1-4]$/.test(item.periodo))
  const ultimo = cortes[cortes.length - 1]
  return {
    ...semana,
    id: `anio-${anio}`,
    tipo: 'anio',
    titulo: `Cierre anual ${anio}`,
    presupuesto: presupuesto?.ingresos ?? null,
    corteFiscal: ultimo ? `${ultimo.periodo} ${anio}` : SIN_DATO,
    detalle: [
      presupuesto ? `Presupuesto ${anio} publicado` : `Presupuesto ${anio}: ${SIN_DATO}`,
      ultimo ? `Último corte fiscal publicado: ${ultimo.periodo} ${anio}` : `Corte fiscal ${anio}: ${SIN_DATO}`,
      `Pagos de coparticipación: ${semana.pagosCopa}`,
      `Normas del Concejo: ${semana.normas}`,
      `Notas subidas: ${semana.notas}`,
      `Marcas con fecha: ${semana.marcas}`,
      `Áreas con fecha: ${semana.areas}`,
      `Tesorería diaria: ${SIN_DATO}`,
    ],
  }
}

// Year opening - marks the new year as the period that records new events.
export function armarAperturaAnio(anio: number): ResumenPeriodo {
  const desde = `${anio}-01-01`
  return {
    id: `apertura-${anio}`,
    tipo: 'apertura',
    desde,
    hasta: desde,
    cerradoEn: new Date().toISOString(),
    titulo: `Apertura ${anio}`,
    tesoreria: SIN_DATO,
    coparticipacion: null,
    pagosCopa: 0,
    normas: 0,
    notas: 0,
    avisos: 0,
    marcas: 0,
    areas: 0,
    presupuesto: PRESUPUESTOS.find((item) => item.anio === anio)?.ingresos ?? null,
    corteFiscal: SIN_DATO,
    detalle: [
      `El año ${anio} queda abierto para grabar eventos nuevos.`,
      `Presupuesto ${anio}: ${PRESUPUESTOS.find((item) => item.anio === anio) ? 'publicado' : SIN_DATO}.`,
      `Tesorería diaria: ${SIN_DATO}.`,
    ],
  }
}

// Pending closes - missing week, year and opening rows for the current clock.
export function cierresPendientes(hoy: string, existentes: Set<string>, fuentes: FuentesCierre): ResumenPeriodo[] {
  const pendientes: ResumenPeriodo[] = []
  for (const anio of aniosCerrados(hoy)) {
    const id = `anio-${anio}`
    if (!existentes.has(id)) pendientes.push(armarResumenAnio(anio, fuentes))
  }
  const actual = Number(hoy.slice(0, 4))
  const apertura = `apertura-${actual}`
  if (!existentes.has(apertura)) pendientes.push(armarAperturaAnio(actual))
  for (const semana of semanasCompletas(hoy)) {
    const id = `semana-${semana.desde}`
    if (!existentes.has(id)) pendientes.push(armarResumenSemana(semana.desde, semana.hasta, fuentes))
  }
  return pendientes
}
