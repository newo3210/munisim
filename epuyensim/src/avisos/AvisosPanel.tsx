import { useState } from 'react'
import { Window } from '../cui/Window'
import { avisosSistema, colorUrgencia, diasHasta, type AvisoCola, type AvisoManual } from '../data/calendario'
import { SIN_DATO } from '../data/estado'

// Panel props - queue, manual store and the notice opened from the header.
type AvisosPanelProps = {
  hoy: string
  cola: AvisoCola[]
  manuales: AvisoManual[]
  seleccionado: string | null
  onSeleccionar: (id: string) => void
  onManuales: (avisos: AvisoManual[]) => void
  onClose: () => void
}

// Empty form - blank title, description and date for a new manual notice.
const FORM_VACIO = { titulo: '', descripcion: '', fecha: '' }

// Notices panel - full detail, date queue and editable manual reminders.
export function AvisosPanel({ hoy, cola, manuales, seleccionado, onSeleccionar, onManuales, onClose }: AvisosPanelProps) {
  const copa = avisosSistema(hoy).find((aviso) => aviso.id === 'copa-proxima')
  const actual = cola.find((aviso) => aviso.id === seleccionado) ?? cola[0] ?? null
  // Form state - draft used to create or edit a manual notice.
  const [form, setForm] = useState(FORM_VACIO)
  const [editando, setEditando] = useState<string | null>(null)

  // Save manual notice - creates or updates title, description and date.
  function guardar() {
    const titulo = form.titulo.trim()
    const descripcion = form.descripcion.trim()
    if (!titulo || !form.fecha || form.fecha < hoy) return
    if (editando) {
      onManuales(manuales.map((aviso) => (aviso.id === editando ? { ...aviso, titulo, descripcion, fecha: form.fecha } : aviso)))
      onSeleccionar(editando)
    } else {
      const id = `manual-${Date.now()}`
      onManuales([...manuales, { id, titulo, descripcion, fecha: form.fecha }])
      onSeleccionar(id)
    }
    setForm(FORM_VACIO)
    setEditando(null)
  }

  // Edit start - copies the selected manual notice into the form.
  function editar(aviso: AvisoManual) {
    setEditando(aviso.id)
    setForm({ titulo: aviso.titulo, descripcion: aviso.descripcion, fecha: aviso.fecha })
  }

  // Delete manual notice - removes it from the stored queue.
  function borrar(id: string) {
    onManuales(manuales.filter((aviso) => aviso.id !== id))
    if (editando === id) {
      setEditando(null)
      setForm(FORM_VACIO)
    }
  }

  return (
    <div className="sheet-scrim" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <Window title="Avisos" onClose={onClose} wide>
          {actual ? (
            <div className="aviso-detalle">
              <b>{actual.titulo}</b>
              <div className="pop-fila">
                <span>Vence</span>
                <span style={{ color: colorUrgencia(diasHasta(hoy, actual.fecha)) }}>{actual.fecha}</span>
              </div>
              <div className="pop-fila">
                <span>Faltan</span>
                <span>
                  {diasHasta(hoy, actual.fecha) === 0 ? 'hoy' : `${diasHasta(hoy, actual.fecha)} días`}
                </span>
              </div>
              <p>{actual.descripcion || SIN_DATO}</p>
              {actual.origen === 'manual' ? (
                <div className="aviso-acciones">
                  <button
                    type="button"
                    className="cui-btn"
                    onClick={() => {
                      const manual = manuales.find((aviso) => aviso.id === actual.id)
                      if (manual) editar(manual)
                    }}
                  >
                    Editar
                  </button>
                  <button type="button" className="cui-btn" onClick={() => borrar(actual.id)}>
                    Borrar
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <p className="muted">No hay vencimientos con fecha en la cola.</p>
          )}

          {copa ? (
            <div className="lista-item estatico">
              <b>{copa.titulo}</b>
              <span>{copa.descripcion}</span>
            </div>
          ) : null}

          <div className="aviso-cola">
            {cola.map((aviso) => (
              <button
                key={aviso.id}
                type="button"
                className={`lista-item ${actual?.id === aviso.id ? 'on' : ''}`}
                onClick={() => onSeleccionar(aviso.id)}
              >
                <b style={{ color: colorUrgencia(diasHasta(hoy, aviso.fecha)) }}>{aviso.titulo}</b>
                <span>
                  {aviso.fecha} · {aviso.origen === 'manual' ? 'manual' : 'calendario'}
                </span>
              </button>
            ))}
          </div>

          {/* Manual form - title, description and due date. */}
          <div className="aviso-form">
            <b>{editando ? 'Editar aviso' : 'Nuevo aviso'}</b>
            <label>
              Título
              <input value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} />
            </label>
            <label>
              Descripción
              <input value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
            </label>
            <label>
              Fecha
              <input type="date" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} />
            </label>
            <div className="aviso-acciones">
              <button type="button" className="cui-btn cui-btn-primary" onClick={guardar}>
                Guardar
              </button>
              {editando ? (
                <button
                  type="button"
                  className="cui-btn"
                  onClick={() => {
                    setEditando(null)
                    setForm(FORM_VACIO)
                  }}
                >
                  Cancelar
                </button>
              ) : null}
            </div>
          </div>
        </Window>
      </div>
    </div>
  )
}
