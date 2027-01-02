import { useRef, useState, type FormEvent } from 'react'
import { GABINETE } from '../data/estado'
import type { MaterialNota } from '../data/materiales'

// Form props - queue write and the confirmation shown after a successful upload.
type SubirMaterialProps = {
  onSubir: (material: MaterialNota, archivo?: File | null) => Promise<boolean>
}

// Empty draft - local file or link, plus the note fields named for the queue.
const FORM_VACIO = {
  origen: 'archivo' as 'archivo' | 'link',
  enlace: '',
  titulo: '',
  descripcion: '',
  motivo: '',
  confidencialidad: '',
  tipoDocumento: '',
  destinatario: 'Todos',
}

// Size caps - the shared database keeps the note; oversized files stay out.
const MAX_IMAGEN = 1_200_000
const MAX_TEXTO = 200_000

// Destination list - Todos, then each cabinet seat from the 2026 organigram.
const DESTINOS = ['Todos', ...GABINETE.map((puesto) => puesto.cargo)]

// Image check - mime first, then common image extensions when mime is empty.
function esImagen(archivo: File): boolean {
  if (archivo.type.startsWith('image/')) return true
  return /\.(png|jpe?g|gif|webp|bmp)$/i.test(archivo.name)
}

// Text or image check - mime first, then common extensions when mime is empty.
function esTextoOImagen(archivo: File): boolean {
  if (archivo.type.startsWith('text/') || esImagen(archivo)) return true
  return /\.(txt|md|csv)$/i.test(archivo.name)
}

// File reader - text stays text, images become a data URL for the notes queue.
function leerArchivo(archivo: File): Promise<{ contenidoTexto: string; imagen: string }> {
  return new Promise((resolve, reject) => {
    const lector = new FileReader()
    lector.onerror = () => reject(new Error('No se pudo leer el archivo'))
    lector.onload = () => {
      const valor = typeof lector.result === 'string' ? lector.result : ''
      if (esImagen(archivo)) resolve({ contenidoTexto: '', imagen: valor })
      else resolve({ contenidoTexto: valor, imagen: '' })
    }
    if (esImagen(archivo)) lector.readAsDataURL(archivo)
    else lector.readAsText(archivo)
  })
}

// Upload form - local file or link, then title, description and routing fields.
export function SubirMaterial({ onSubir }: SubirMaterialProps) {
  // Draft state - chosen file, field values and the last validation message.
  const [form, setForm] = useState(FORM_VACIO)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [aviso, setAviso] = useState('')
  const archivoRef = useRef<HTMLInputElement>(null)

  // Field write - keeps the draft in one object.
  function setCampo<K extends keyof typeof FORM_VACIO>(clave: K, valor: (typeof FORM_VACIO)[K]) {
    setForm((actual) => ({ ...actual, [clave]: valor }))
  }

  // Submit - validates the draft, reads the file when needed, then queues the note.
  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    const titulo = form.titulo.trim()
    const descripcion = form.descripcion.trim()
    const motivo = form.motivo.trim()
    const confidencialidad = form.confidencialidad.trim()
    const tipoDocumento = form.tipoDocumento.trim()
    const enlace = form.enlace.trim()

    if (!titulo || !descripcion || !motivo || !confidencialidad || !tipoDocumento) {
      setAviso('Completá título, descripción, motivo, confidencialidad y tipo de documento.')
      return
    }

    let nombreArchivo = ''
    let mime = ''
    let contenidoTexto = ''
    let imagen = ''

    if (form.origen === 'archivo') {
      if (!archivo) {
        setAviso('Elegí un archivo local de texto o una imagen.')
        return
      }
      if (!esTextoOImagen(archivo)) {
        setAviso('El archivo tiene que ser de texto o una imagen.')
        return
      }
      if (esImagen(archivo) && archivo.size > MAX_IMAGEN) {
        setAviso('La imagen supera el tamaño que puede guardar la base.')
        return
      }
      if (!esImagen(archivo) && archivo.size > MAX_TEXTO) {
        setAviso('El archivo de texto supera el tamaño que puede guardar la base.')
        return
      }
      try {
        const leido = await leerArchivo(archivo)
        contenidoTexto = leido.contenidoTexto
        imagen = leido.imagen
      } catch {
        setAviso('No se pudo leer el archivo.')
        return
      }
      nombreArchivo = archivo.name
      mime = archivo.type
    } else {
      if (!/^https?:\/\//i.test(enlace)) {
        setAviso('El link tiene que empezar con http:// o https://.')
        return
      }
    }

    const material: MaterialNota = {
      id: `material-${Date.now()}`,
      titulo,
      descripcion,
      motivo,
      confidencialidad,
      tipoDocumento,
      destinatario: form.destinatario,
      origen: form.origen,
      nombreArchivo,
      mime,
      contenidoTexto,
      imagen,
      enlace: form.origen === 'link' ? enlace : '',
      creado: new Date().toISOString(),
    }

    if (!(await onSubir(material, archivo))) {
      setAviso('No se pudo guardar en la cola de Notas.')
      return
    }

    setForm(FORM_VACIO)
    setArchivo(null)
    if (archivoRef.current) archivoRef.current.value = ''
    setAviso('Quedó en la cola de Notas.')
  }

  return (
    <form className="material-form" onSubmit={enviar}>
      {/* Source choice - local text or image, or a link. */}
      <div className="material-origen">
        <label>
          <input
            type="radio"
            name="origen"
            checked={form.origen === 'archivo'}
            onChange={() => setCampo('origen', 'archivo')}
          />
          Archivo local
        </label>
        <label>
          <input type="radio" name="origen" checked={form.origen === 'link'} onChange={() => setCampo('origen', 'link')} />
          Link
        </label>
      </div>

      {form.origen === 'archivo' ? (
        <label className="material-archivo">
          Elegir archivo
          <input
            ref={archivoRef}
            className="material-archivo-input"
            type="file"
            accept="text/*,image/*,.txt,.md,.csv"
            onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
          />
          <span className="cui-btn">{archivo ? archivo.name : 'Elegir texto o imagen'}</span>
        </label>
      ) : (
        <label>
          Link
          <input value={form.enlace} onChange={(e) => setCampo('enlace', e.target.value)} placeholder="https://" />
        </label>
      )}

      {/* Note fields - title, description, motive, confidentiality, type and destination. */}
      <label>
        Título
        <input value={form.titulo} onChange={(e) => setCampo('titulo', e.target.value)} />
      </label>
      <label>
        Descripción
        <textarea value={form.descripcion} onChange={(e) => setCampo('descripcion', e.target.value)} rows={3} />
      </label>
      <label>
        Motivo
        <input value={form.motivo} onChange={(e) => setCampo('motivo', e.target.value)} />
      </label>
      <label>
        Nivel de confidencialidad
        <input value={form.confidencialidad} onChange={(e) => setCampo('confidencialidad', e.target.value)} />
      </label>
      <label>
        Tipo de documento
        <input value={form.tipoDocumento} onChange={(e) => setCampo('tipoDocumento', e.target.value)} />
      </label>
      <label>
        Enviar a
        <select value={form.destinatario} onChange={(e) => setCampo('destinatario', e.target.value)}>
          {DESTINOS.map((destino) => (
            <option key={destino} value={destino}>
              {destino}
            </option>
          ))}
        </select>
      </label>

      <div className="aviso-acciones">
        <button type="submit" className="cui-btn cui-btn-primary">
          Subir a Notas
        </button>
      </div>
      {aviso ? <p className="muted">{aviso}</p> : null}
    </form>
  )
}
