import { PAGOS_COPA } from './historico'
import { SIN_DATO } from './estado'

// Quarter label - T1 to T4 for the month where the clock is standing.
export type Trimestre = 'T1' | 'T2' | 'T3' | 'T4'

// Due notice - dated reminder shown in the header queue.
export type AvisoCola = {
  id: string
  titulo: string
  descripcion: string
  fecha: string
  origen: 'sistema' | 'manual'
}

// Manual notice input - title, description and due date typed by the user.
export type AvisoManual = {
  id: string
  titulo: string
  descripcion: string
  fecha: string
}

const CLAVE_AVISOS = 'epuyensim.avisos'

// Local ISO day - YYYY-MM-DD from the browser clock, without UTC shift.
export function hoyIso(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${fecha.getFullYear()}-${mes}-${dia}`
}

// Quarter of a date - January-March is T1, through October-December as T4.
export function trimestreDeFecha(fecha: Date): Trimestre {
  return (`T${Math.floor(fecha.getMonth() / 3) + 1}` as Trimestre)
}

// Quarter of a month key - YYYY-MM mapped to T1-T4.
export function trimestreDeMes(mes: string): Trimestre {
  const n = Number(mes.slice(5, 7))
  return (`T${Math.floor((n - 1) / 3) + 1}` as Trimestre)
}

// Days until due date - negative when the date has already passed.
export function diasHasta(hoy: string, fecha: string): number {
  const a = new Date(`${hoy}T00:00:00`)
  const b = new Date(`${fecha}T00:00:00`)
  return Math.round((b.getTime() - a.getTime()) / 86_400_000)
}

// Urgency color - green when far, red on the due day.
export function colorUrgencia(dias: number): string {
  const horizonte = 90
  const lejos = Math.min(1, Math.max(0, dias / horizonte))
  const cerca = 1 - lejos
  const r = Math.round(124 + (255 - 124) * cerca)
  const g = Math.round(255 + (107 - 255) * cerca)
  const b = Math.round(107 + (74 - 107) * cerca)
  return `rgb(${r}, ${g}, ${b})`
}

// Next fixed day - first candidate on or after today.
function proximaFecha(hoy: string, fechas: string[]): string | null {
  return fechas.find((fecha) => fecha >= hoy) ?? null
}

// Quarter ends - March, June, September and December of this year and the next.
function cortesTrimestre(anio: number): string[] {
  return [`${anio}-03-31`, `${anio}-06-30`, `${anio}-09-30`, `${anio}-12-31`]
}

// Payroll ends - June and December cuts published to the Province.
function cortesPlanta(anio: number): string[] {
  return [`${anio}-06-30`, `${anio}-12-31`]
}

// System notices - quarter cut, payroll load and area budgets still ahead.
export function avisosSistema(hoy: string): AvisoCola[] {
  const anio = Number(hoy.slice(0, 4))
  const corte = proximaFecha(hoy, [...cortesTrimestre(anio), ...cortesTrimestre(anio + 1)])
  const planta = proximaFecha(hoy, [...cortesPlanta(anio), ...cortesPlanta(anio + 1)])
  const areas = proximaFecha(hoy, [`${anio}-08-31`, `${anio + 1}-08-31`])
  const ultimo = PAGOS_COPA[PAGOS_COPA.length - 1]
  const lista: AvisoCola[] = []

  if (corte) {
    const t = trimestreDeMes(corte.slice(0, 7))
    lista.push({
      id: `corte-${corte}`,
      titulo: `Corte del trimestre ${t} ${corte.slice(0, 4)}`,
      descripcion: `Cierre del trimestre ${t}. La ejecución pública se publica por corte trimestral. El día en que el municipio debe presentarla: ${SIN_DATO}.`,
      fecha: corte,
      origen: 'sistema',
    })
  }

  if (planta) {
    const mes = planta.endsWith('06-30') ? 'junio' : 'diciembre'
    lista.push({
      id: `planta-${planta}`,
      titulo: `Carga de planta de personal · ${mes} ${planta.slice(0, 4)}`,
      descripcion: `Corte de planta de personal de ${mes}. La última planta publicada en la base es junio 2026. El día de presentación: ${SIN_DATO}.`,
      fecha: planta,
      origen: 'sistema',
    })
  }

  if (areas) {
    lista.push({
      id: `areas-${areas}`,
      titulo: `Presupuestos de área · ${areas.slice(0, 4)}`,
      descripcion: 'Las áreas presentan su presupuesto antes del 31 de agosto (Ordenanza 1161/2017). El Ejecutivo lo eleva antes del 31 de octubre.',
      fecha: areas,
      origen: 'sistema',
    })
  }

  lista.push({
    id: 'copa-proxima',
    titulo: 'Coparticipación',
    descripcion: ultimo
      ? `Próximo pago: fecha ${SIN_DATO}, monto ${SIN_DATO}. Último pago publicado: ${ultimo.fecha}, neto ${(ultimo.neto / 1_000_000).toFixed(1)} millones.`
      : `Próximo pago: fecha ${SIN_DATO}, monto ${SIN_DATO}.`,
    fecha: '',
    origen: 'sistema',
  })

  return lista
}

// Dated queue - notices with a real due date, soonest first. Undated ones stay in the panel.
export function colaAvisos(hoy: string, manuales: AvisoManual[]): AvisoCola[] {
  const sistema = avisosSistema(hoy).filter((aviso) => aviso.fecha && aviso.fecha >= hoy)
  const propios = manuales
    .filter((aviso) => aviso.fecha >= hoy)
    .map((aviso) => ({
      ...aviso,
      origen: 'manual' as const,
    }))
  return [...sistema, ...propios].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.titulo.localeCompare(b.titulo))
}

// Stored manual notices - only well-formed rows survive a reload.
export function leerAvisosManuales(): AvisoManual[] {
  try {
    const crudo = localStorage.getItem(CLAVE_AVISOS)
    if (!crudo) return []
    const datos = JSON.parse(crudo) as AvisoManual[]
    if (!Array.isArray(datos)) return []
    return datos.filter((aviso) => aviso?.id && aviso.titulo && aviso.fecha)
  } catch {
    return []
  }
}

// Persist manual notices - title, description and date edited in the panel.
export function guardarAvisosManuales(avisos: AvisoManual[]) {
  localStorage.setItem(CLAVE_AVISOS, JSON.stringify(avisos))
}
