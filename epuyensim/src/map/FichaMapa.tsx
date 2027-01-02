import { useState } from 'react'
import { Window } from '../cui/Window'
import {
  CATEGORIAS_MAPA,
  etiquetaCategoria,
  type CapaTrabajo,
  type CategoriaMapa,
} from '../data/estado'

// Sheet mode - create and edit write fields; view only shows them.
export type ModoFicha = 'crear' | 'editar' | 'ver'

// Feature kind - a point mark or a drawn polygon.
export type TipoFicha = 'marca' | 'area'

// Sheet props - draft or saved map feature, plus save, edit and delete actions.
type FichaMapaProps = {
  modo: ModoFicha
  tipo: TipoFicha
  titulo: string
  descripcion: string
  categoria: CategoriaMapa
  capaId: string
  capas: CapaTrabajo[]
  crearCapaNueva: boolean
  coordenadas: string
  onCrearCapaNueva: (activo: boolean) => void
  onGuardar: (datos: { titulo: string; descripcion: string; categoria: CategoriaMapa; capaId: string }) => void
  onEditar: () => void
  onBorrar: () => void
  onCerrar: () => void
}

// Map feature sheet - fill on create, read after save, then edit or delete.
export function FichaMapa({
  modo,
  tipo,
  titulo,
  descripcion,
  categoria,
  capaId,
  capas,
  crearCapaNueva,
  coordenadas,
  onCrearCapaNueva,
  onGuardar,
  onEditar,
  onBorrar,
  onCerrar,
}: FichaMapaProps) {
  // Draft fields - copied from the feature when the sheet opens or switches to edit.
  const [form, setForm] = useState({ titulo, descripcion, categoria, capaId })
  const [aviso, setAviso] = useState('')
  const editable = modo !== 'ver'
  const nombre = tipo === 'marca' ? 'Marca' : 'Área'

  // Save - title and catalog are required; coordinates stay automatic.
  function guardar() {
    const limpio = form.titulo.trim()
    if (!limpio) {
      setAviso('Completá el título.')
      return
    }
    onGuardar({ titulo: limpio, descripcion: form.descripcion.trim(), categoria: form.categoria, capaId: form.capaId })
  }

  return (
    <div className="sheet-scrim" onClick={onCerrar}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <Window title={modo === 'crear' ? `Nueva ${nombre.toLowerCase()}` : nombre} onClose={onCerrar} wide>
          {editable ? (
            <div className="material-form">
              {/* Feature fields - layer first, then title, coordinates, description and catalog. */}
              <label>
                Capa
                <select
                  value={form.capaId}
                  disabled={tipo === 'area' && modo === 'crear' && crearCapaNueva}
                  onChange={(e) => setForm({ ...form, capaId: e.target.value })}
                >
                  {capas.map((capa) => (
                    <option key={capa.id} value={capa.id}>
                      {capa.nombre}
                    </option>
                  ))}
                </select>
              </label>
              {tipo === 'area' && modo === 'crear' ? (
                <label className="ficha-check">
                  <input type="checkbox" checked={crearCapaNueva} onChange={(e) => onCrearCapaNueva(e.target.checked)} />
                  Crear capa nueva
                </label>
              ) : null}
              <label>
                Título
                <input value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} />
              </label>
              <label>
                Coordenadas
                <textarea className="ficha-coords" value={coordenadas} readOnly rows={tipo === 'area' ? 4 : 1} />
              </label>
              <label>
                Descripción
                <textarea value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} rows={3} />
              </label>
              <label>
                Catalogar
                <select
                  value={form.categoria}
                  onChange={(e) => setForm({ ...form, categoria: e.target.value as CategoriaMapa })}
                >
                  {CATEGORIAS_MAPA.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="aviso-acciones">
                <button type="button" className="cui-btn cui-btn-primary" onClick={guardar}>
                  Guardar
                </button>
                <button type="button" className="cui-btn" onClick={onCerrar}>
                  Cancelar
                </button>
              </div>
              {aviso ? <p className="muted">{aviso}</p> : null}
            </div>
          ) : (
            <div className="ficha-lectura">
              {/* Read view - saved fields, then edit and delete. */}
              <div className="pop-fila">
                <span>Capa</span>
                <span>{capas.find((capa) => capa.id === capaId)?.nombre ?? capaId}</span>
              </div>
              <div className="pop-fila">
                <span>Título</span>
                <span>{titulo}</span>
              </div>
              <div className="pop-fila">
                <span>Coordenadas</span>
                <span className="ficha-coords-vista">{coordenadas}</span>
              </div>
              <div className="pop-fila">
                <span>Descripción</span>
                <span>{descripcion || '—'}</span>
              </div>
              <div className="pop-fila">
                <span>Catálogo</span>
                <span>{etiquetaCategoria(categoria)}</span>
              </div>
              <div className="aviso-acciones">
                <button type="button" className="cui-btn cui-btn-primary" onClick={onEditar}>
                  Editar
                </button>
                <button type="button" className="cui-btn" onClick={onBorrar}>
                  Borrar
                </button>
              </div>
            </div>
          )}
        </Window>
      </div>
    </div>
  )
}
