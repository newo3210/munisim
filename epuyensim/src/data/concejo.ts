import { SIN_DATO } from './estado'
import type { ConteoBloque, Norma } from './normas2026'

// Council types - published seat, bloc id and the vote shown on the arc.
export type BloqueId = 'jxc' | 'arriba' | 'ptp'

export type VotoBanca = 'favor' | 'contra' | 'abstencion' | 'ausente' | typeof SIN_DATO

export type Banca = {
  id: string
  nombre: string
  cargo: string
  bloque: BloqueId
  partido: string
}

export type Bloque = {
  id: BloqueId
  nombre: string
  bancas: number
}

// Bloc labels used by the 2026 digesto tally.
export let BLOQUES: Bloque[] = [
  { id: 'jxc', nombre: 'Juntos por el Cambio', bancas: 4 },
  { id: 'arriba', nombre: 'Arriba Chubut', bancas: 2 },
  { id: 'ptp', nombre: 'Partido del Trabajo, la Educación y el Pueblo', bancas: 1 },
]

// Current published seats - names from the council site, blocs crossed with public sources.
export let BANCAS: Banca[] = [
  {
    id: 'sabaria',
    nombre: 'Débora Roxana Sabaria',
    cargo: 'Presidenta',
    bloque: 'jxc',
    partido: 'Juntos por el Cambio',
  },
  {
    id: 'oporto',
    nombre: 'Juliana Belén Oporto',
    cargo: 'Vicepresidenta',
    bloque: 'jxc',
    partido: 'Juntos por el Cambio',
  },
  {
    id: 'gonzalez',
    nombre: 'Elián Agustín González',
    cargo: 'Segundo vicepresidente',
    bloque: 'jxc',
    partido: 'Juntos por el Cambio',
  },
  {
    id: 'saihueque',
    nombre: 'Alfredo Oracio Saihueque',
    cargo: 'Concejal',
    bloque: 'jxc',
    partido: 'Juntos por el Cambio',
  },
  {
    id: 'caprano',
    nombre: 'Mirta Angélica Caprano',
    cargo: 'Concejala',
    bloque: 'arriba',
    partido: 'Arriba Chubut',
  },
  {
    id: 'silva',
    nombre: 'Honorio Raúl Silva',
    cargo: 'Concejal',
    bloque: 'arriba',
    partido: 'Arriba Chubut',
  },
  {
    id: 'barria',
    nombre: 'Lidia Beatriz Barría',
    cargo: 'Concejala',
    bloque: 'ptp',
    partido: 'Partido del Trabajo, la Educación y el Pueblo',
  },
]

// Named absences - only sessions whose official note lists who was missing.
export const AUSENTES_NOMINADOS: Record<string, string[]> = {
  '2026-10-14': ['gonzalez', 'silva'],
  '2026-10-28': [],
}

// First date with a public roll call of the seven current titulares.
export const FECHA_PADRON_ACTUAL = '2026-10-14'

// Vote labels - Spanish copy for the arc, legend and seat card.
export function etiquetaVoto(voto: VotoBanca): string {
  if (voto === 'favor') return 'a favor'
  if (voto === 'contra') return 'en contra'
  if (voto === 'abstencion') return 'abstención'
  if (voto === 'ausente') return 'ausente'
  return SIN_DATO
}

// Bloc tally text - favor, contra, abstention and absence counts for one bloc.
export function textoConteo(conteo: ConteoBloque): string {
  const partes = [
    conteo.favor ? `${conteo.favor} a favor` : '',
    conteo.contra ? `${conteo.contra} en contra` : '',
    conteo.abstencion ? `${conteo.abstencion} abstención` : '',
    conteo.ausente ? `${conteo.ausente} ausente` : '',
  ].filter(Boolean)
  return partes.length ? partes.join(' · ') : '0 votos'
}

function total(conteo: ConteoBloque): number {
  return conteo.favor + conteo.contra + conteo.abstencion + conteo.ausente
}

function unicaCategoria(conteo: ConteoBloque): VotoBanca | null {
  const n = total(conteo)
  if (n <= 0) return null
  if (conteo.favor === n) return 'favor'
  if (conteo.contra === n) return 'contra'
  if (conteo.abstencion === n) return 'abstencion'
  if (conteo.ausente === n) return 'ausente'
  return null
}

function unicaEntrePresentes(conteo: ConteoBloque): VotoBanca | null {
  const presentes = conteo.favor + conteo.contra + conteo.abstencion
  if (presentes <= 0) return null
  if (conteo.favor === presentes) return 'favor'
  if (conteo.contra === presentes) return 'contra'
  if (conteo.abstencion === presentes) return 'abstencion'
  return null
}

// Seat vote - assigns a named vote only when the public tally identifies that person.
export function votoDeBanca(banca: Banca, norma: Norma, bancas: Banca[] = BANCAS): VotoBanca {
  if (norma.fecha < FECHA_PADRON_ACTUAL) return SIN_DATO

  const conteo = norma[banca.bloque]
  const miembros = bancas.filter((b) => b.bloque === banca.bloque)
  const ausentes = AUSENTES_NOMINADOS[norma.fecha]

  if (miembros.length === 1) {
    return unicaCategoria(conteo) ?? SIN_DATO
  }

  if (ausentes) {
    if (ausentes.includes(banca.id)) return conteo.ausente > 0 ? 'ausente' : SIN_DATO
    const ausentesBloque = miembros.filter((m) => ausentes.includes(m.id)).length
    if (ausentesBloque !== conteo.ausente) return SIN_DATO
    if (total(conteo) !== miembros.length) return SIN_DATO
    return unicaEntrePresentes(conteo) ?? SIN_DATO
  }

  if (total(conteo) !== miembros.length) return SIN_DATO
  return unicaCategoria(conteo) ?? SIN_DATO
}

// Named vote groups - people whose published tally identifies favor, contra, abstention or absence.
export function resumenVotos(norma: Norma) {
  const favor: string[] = []
  const contra: string[] = []
  const abstencion: string[] = []
  const ausente: string[] = []
  const sinDato: string[] = []
  for (const banca of BANCAS) {
    const voto = votoDeBanca(banca, norma)
    if (voto === 'favor') favor.push(banca.nombre)
    else if (voto === 'contra') contra.push(banca.nombre)
    else if (voto === 'abstencion') abstencion.push(banca.nombre)
    else if (voto === 'ausente') ausente.push(banca.nombre)
    else sinDato.push(banca.nombre)
  }
  return { favor, contra, abstencion, ausente, sinDato }
}

// Contra total - published against-votes across the three blocs.
export function totalContra(norma: Norma): number {
  return norma.jxc.contra + norma.arriba.contra + norma.ptp.contra
}

// Name list - joins determined voters, or marks the unnamed remainder.
export function textoVotantes(nombres: string[], restoSinDato: boolean, vacio: string): string {
  if (nombres.length && restoSinDato) return `${nombres.join(', ')} · resto ${SIN_DATO}`
  if (nombres.length) return nombres.join(', ')
  if (restoSinDato) return SIN_DATO
  return vacio
}

// Apply council - replaces seats and blocs with the database copy.
export function aplicarConcejo(datos: { bancas: Banca[]; bloques: Bloque[] }) {
  BANCAS = datos.bancas
  BLOQUES = datos.bloques
}
