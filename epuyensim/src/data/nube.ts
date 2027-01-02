import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js'
import { aplicarConcejo, type Banca, type Bloque } from './concejo'
import {
  aplicarEstado,
  capasIniciales,
  GABINETE,
  type AreaDibujada,
  type CapaTrabajo,
  type CategoriaMapa,
  type LatLng,
  type MarcaUsuario,
  type TableroEstado,
} from './estado'
import { aplicarHistorico, type TableroHistorico } from './historico'
import { aplicarNormas, type Norma } from './normas2026'
import type { AvisoManual } from './calendario'
import type { ResumenPeriodo } from './cierres'
import type { MaterialNota } from './materiales'

// Shared board payload - public figures plus the series shown in Caja and Concejo.
export type TableroPublico = TableroEstado &
  TableroHistorico & {
    bancas: Banca[]
    bloques: Bloque[]
    normas: Norma[]
  }

// Live board snapshot - operational rows that every open browser should share.
export type TableroOperativo = {
  materiales: MaterialNota[]
  manuales: AvisoManual[]
  capas: CapaTrabajo[]
  marcas: MarcaUsuario[]
  areas: AreaDibujada[]
  resumenes: ResumenPeriodo[]
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const clave = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// Browser client - publishable key only; the service role stays on the seed script.
export const nube: SupabaseClient | null = url && clave ? createClient(url, clave) : null

// Require client - the board cannot open without the shared database.
function cliente(): SupabaseClient {
  if (!nube) throw new Error('Falta la conexión a la base online.')
  return nube
}

// Public load - reads the seeded figures and writes them into the in-memory board.
export async function cargarTableroPublico(): Promise<void> {
  const { data, error } = await cliente().from('conjunto_publico').select('payload').eq('id', 'tablero').maybeSingle()
  if (error) throw new Error(error.message)
  if (!data?.payload) throw new Error('La base online todavía no tiene las cifras públicas.')
  const tablero = data.payload as TableroPublico
  aplicarEstado(tablero)
  aplicarHistorico(tablero)
  aplicarConcejo(tablero)
  aplicarNormas(tablero.normas)
}

// Operational load - notes, notices, layers and drawings shared by every session.
export async function cargarTableroOperativo(): Promise<TableroOperativo> {
  const db = cliente()
  const [materiales, manuales, capas, marcas, areas, resumenes] = await Promise.all([
    db.from('material_nota').select('*').order('creado', { ascending: false }),
    db.from('aviso_manual').select('*').order('fecha'),
    db.from('capa_trabajo').select('*').order('orden'),
    db.from('marca_usuario').select('*'),
    db.from('area_dibujada').select('*'),
    db.from('resumen_periodo').select('*').order('hasta', { ascending: false }),
  ])
  const fallo = [materiales, manuales, capas, marcas, areas, resumenes].find((item) => item.error)
  if (fallo?.error) throw new Error(fallo.error.message)
  const capasLeidas = (capas.data ?? []).map(capaDesdeFila)
  return {
    materiales: (materiales.data ?? []).map(materialDesdeFila),
    manuales: (manuales.data ?? []).map(avisoDesdeFila),
    capas: capasLeidas.length ? capasLeidas : capasIniciales(GABINETE),
    marcas: (marcas.data ?? []).map(marcaDesdeFila),
    areas: (areas.data ?? []).map(areaDesdeFila),
    resumenes: (resumenes.data ?? []).map(resumenDesdeFila),
  }
}

// Period close write - inserts missing week, year and opening summaries without replacing older closes.
export async function guardarResumenesSiFaltan(lista: ResumenPeriodo[]): Promise<void> {
  if (!lista.length) return
  const { error } = await cliente()
    .from('resumen_periodo')
    .upsert(lista.map(resumenAFila), { onConflict: 'id', ignoreDuplicates: true })
  if (error) throw new Error(error.message)
}

// Seed layers - writes the starting layer list when the shared table is still empty.
export async function asegurarCapas(capas: CapaTrabajo[]): Promise<void> {
  const db = cliente()
  const { count, error } = await db.from('capa_trabajo').select('id', { count: 'exact', head: true })
  if (error) throw new Error(error.message)
  if ((count ?? 0) > 0) return
  const { error: alta } = await db.from('capa_trabajo').insert(capas.map((capa, orden) => capaAFila(capa, orden)))
  if (alta) throw new Error(alta.message)
}

// Material write - stores the note and, when present, the uploaded file.
export async function guardarMaterialNube(material: MaterialNota, archivo?: File | null): Promise<MaterialNota> {
  const db = cliente()
  let guardado = material
  if (archivo) {
    const path = `${material.id}/${archivo.name}`
    const { error } = await db.storage.from('materiales').upload(path, archivo, { upsert: true, contentType: archivo.type || undefined })
    if (error) throw new Error(error.message)
    const publica = db.storage.from('materiales').getPublicUrl(path).data.publicUrl
    guardado = {
      ...material,
      archivoPath: path,
      imagen: material.imagen ? publica : '',
    }
  }
  const { error } = await db.from('material_nota').upsert(materialAFila(guardado))
  if (error) throw new Error(error.message)
  return guardado
}

// Manual notices write - replaces the shared notice list with the edited rows.
export async function guardarManualesNube(lista: AvisoManual[]): Promise<void> {
  const db = cliente()
  const { data, error } = await db.from('aviso_manual').select('id')
  if (error) throw new Error(error.message)
  const vivos = new Set(lista.map((aviso) => aviso.id))
  const sobrantes = (data ?? []).map((fila) => String(fila.id)).filter((id) => !vivos.has(id))
  if (sobrantes.length) {
    const { error: baja } = await db.from('aviso_manual').delete().in('id', sobrantes)
    if (baja) throw new Error(baja.message)
  }
  if (!lista.length) return
  const { error: alta } = await db.from('aviso_manual').upsert(lista.map(avisoAFila))
  if (alta) throw new Error(alta.message)
}

// Layer write - upserts the shared layer list, including visibility.
export async function guardarCapasNube(capas: CapaTrabajo[]): Promise<void> {
  const { error } = await cliente().from('capa_trabajo').upsert(capas.map((capa, orden) => capaAFila(capa, orden)))
  if (error) throw new Error(error.message)
}

// Mark write - inserts or updates one shared map mark.
export async function guardarMarcaNube(marca: MarcaUsuario): Promise<void> {
  const { error } = await cliente().from('marca_usuario').upsert(marcaAFila(marca))
  if (error) throw new Error(error.message)
}

// Area write - inserts or updates one shared polygon.
export async function guardarAreaNube(area: AreaDibujada): Promise<void> {
  const { error } = await cliente().from('area_dibujada').upsert(areaAFila(area))
  if (error) throw new Error(error.message)
}

// Mark delete - removes one shared map mark.
export async function borrarMarcaNube(id: string): Promise<void> {
  const { error } = await cliente().from('marca_usuario').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

// Area delete - removes one shared polygon.
export async function borrarAreaNube(id: string): Promise<void> {
  const { error } = await cliente().from('area_dibujada').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

// Live subscription - reloads the shared board when another session writes.
export function suscribirTablero(onCambio: () => void): () => void {
  if (!nube) return () => {}
  const db = nube
  const canal: RealtimeChannel = db
    .channel('epuyensim-tablero')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'conjunto_publico' }, onCambio)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'material_nota' }, onCambio)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'aviso_manual' }, onCambio)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'capa_trabajo' }, onCambio)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'marca_usuario' }, onCambio)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'area_dibujada' }, onCambio)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'resumen_periodo' }, onCambio)
    .subscribe()
  return () => {
    void db.removeChannel(canal)
  }
}

// Row mappers - database columns to the board types and back.
function materialDesdeFila(fila: Record<string, unknown>): MaterialNota {
  return {
    id: String(fila.id),
    titulo: String(fila.titulo ?? ''),
    descripcion: String(fila.descripcion ?? ''),
    motivo: String(fila.motivo ?? ''),
    confidencialidad: String(fila.confidencialidad ?? ''),
    tipoDocumento: String(fila.tipo_documento ?? ''),
    destinatario: String(fila.destinatario ?? 'Todos'),
    origen: fila.origen === 'link' ? 'link' : 'archivo',
    nombreArchivo: String(fila.nombre_archivo ?? ''),
    mime: String(fila.mime ?? ''),
    contenidoTexto: String(fila.contenido_texto ?? ''),
    imagen: String(fila.imagen ?? ''),
    enlace: String(fila.enlace ?? ''),
    archivoPath: String(fila.archivo_path ?? ''),
    creado: String(fila.creado ?? ''),
  }
}

function materialAFila(material: MaterialNota) {
  return {
    id: material.id,
    titulo: material.titulo,
    descripcion: material.descripcion,
    motivo: material.motivo,
    confidencialidad: material.confidencialidad,
    tipo_documento: material.tipoDocumento,
    destinatario: material.destinatario,
    origen: material.origen,
    nombre_archivo: material.nombreArchivo,
    mime: material.mime,
    contenido_texto: material.contenidoTexto,
    imagen: material.imagen,
    enlace: material.enlace,
    archivo_path: material.archivoPath ?? '',
    creado: material.creado,
  }
}

function avisoDesdeFila(fila: Record<string, unknown>): AvisoManual {
  return {
    id: String(fila.id),
    titulo: String(fila.titulo ?? ''),
    descripcion: String(fila.descripcion ?? ''),
    fecha: String(fila.fecha ?? '').slice(0, 10),
  }
}

function avisoAFila(aviso: AvisoManual) {
  return { id: aviso.id, titulo: aviso.titulo, descripcion: aviso.descripcion, fecha: aviso.fecha }
}

function capaDesdeFila(fila: Record<string, unknown>): CapaTrabajo {
  const origen = fila.origen === 'gabinete' || fila.origen === 'nueva' ? fila.origen : 'general'
  return { id: String(fila.id), nombre: String(fila.nombre ?? ''), visible: Boolean(fila.visible), origen }
}

function capaAFila(capa: CapaTrabajo, orden: number) {
  return { id: capa.id, nombre: capa.nombre, visible: capa.visible, origen: capa.origen, orden }
}

function marcaDesdeFila(fila: Record<string, unknown>): MarcaUsuario {
  return {
    id: String(fila.id),
    punto: { lat: Number(fila.lat), lng: Number(fila.lng) },
    titulo: String(fila.titulo ?? ''),
    descripcion: String(fila.descripcion ?? ''),
    categoria: fila.categoria as CategoriaMapa,
    capaId: String(fila.capa_id ?? ''),
    creado: fila.creado ? String(fila.creado) : undefined,
  }
}

function marcaAFila(marca: MarcaUsuario) {
  return {
    id: marca.id,
    lat: marca.punto.lat,
    lng: marca.punto.lng,
    titulo: marca.titulo,
    descripcion: marca.descripcion,
    categoria: marca.categoria,
    capa_id: marca.capaId,
    creado: marca.creado ?? new Date().toISOString(),
  }
}

function areaDesdeFila(fila: Record<string, unknown>): AreaDibujada {
  return {
    id: String(fila.id),
    nombre: String(fila.nombre ?? ''),
    titulo: String(fila.titulo ?? ''),
    descripcion: String(fila.descripcion ?? ''),
    categoria: fila.categoria as CategoriaMapa,
    capaId: String(fila.capa_id ?? ''),
    puntos: Array.isArray(fila.puntos) ? (fila.puntos as LatLng[]) : [],
    creado: fila.creado ? String(fila.creado) : undefined,
  }
}

function areaAFila(area: AreaDibujada) {
  return {
    id: area.id,
    nombre: area.nombre,
    titulo: area.titulo,
    descripcion: area.descripcion,
    categoria: area.categoria,
    capa_id: area.capaId,
    puntos: area.puntos,
    creado: area.creado ?? new Date().toISOString(),
  }
}

// Summary mapper - stored close row to the Caja list.
function resumenDesdeFila(fila: Record<string, unknown>): ResumenPeriodo {
  const payload = (fila.payload ?? {}) as Partial<ResumenPeriodo>
  const tipo = fila.tipo === 'anio' || fila.tipo === 'apertura' ? fila.tipo : 'semana'
  return {
    id: String(fila.id),
    tipo,
    desde: String(fila.desde ?? '').slice(0, 10),
    hasta: String(fila.hasta ?? '').slice(0, 10),
    cerradoEn: String(fila.cerrado_en ?? ''),
    titulo: String(payload.titulo ?? fila.id),
    tesoreria: String(payload.tesoreria ?? ''),
    coparticipacion: typeof payload.coparticipacion === 'number' ? payload.coparticipacion : null,
    pagosCopa: Number(payload.pagosCopa ?? 0),
    normas: Number(payload.normas ?? 0),
    notas: Number(payload.notas ?? 0),
    avisos: Number(payload.avisos ?? 0),
    marcas: Number(payload.marcas ?? 0),
    areas: Number(payload.areas ?? 0),
    presupuesto: typeof payload.presupuesto === 'number' ? payload.presupuesto : null,
    corteFiscal: String(payload.corteFiscal ?? ''),
    detalle: Array.isArray(payload.detalle) ? payload.detalle.map(String) : [],
  }
}

function resumenAFila(resumen: ResumenPeriodo) {
  return {
    id: resumen.id,
    tipo: resumen.tipo,
    desde: resumen.desde,
    hasta: resumen.hasta,
    cerrado_en: resumen.cerradoEn,
    payload: resumen,
  }
}
