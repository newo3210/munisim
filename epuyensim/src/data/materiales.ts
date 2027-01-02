// Uploaded material - file or link queued in Notas with routing fields.
export type MaterialNota = {
  id: string
  titulo: string
  descripcion: string
  motivo: string
  confidencialidad: string
  tipoDocumento: string
  destinatario: string
  origen: 'archivo' | 'link'
  nombreArchivo: string
  mime: string
  contenidoTexto: string
  imagen: string
  enlace: string
  archivoPath?: string
  creado: string
}

const CLAVE_MATERIALES = 'epuyensim.materiales'

// Stored queue - newest material first, dropping rows without id or title.
export function leerMateriales(): MaterialNota[] {
  try {
    const crudo = localStorage.getItem(CLAVE_MATERIALES)
    if (!crudo) return []
    const datos = JSON.parse(crudo) as MaterialNota[]
    if (!Array.isArray(datos)) return []
    return datos.filter((item) => item?.id && item.titulo)
  } catch {
    return []
  }
}

// Persist queue - returns false when the browser storage rejects the write.
export function guardarMateriales(lista: MaterialNota[]): boolean {
  try {
    localStorage.setItem(CLAVE_MATERIALES, JSON.stringify(lista))
    return true
  } catch {
    return false
  }
}
