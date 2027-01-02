import { useMemo, useState } from 'react'
import type { Norma } from '../data/normas2026'

// Nav props - chronological 2026 norms and the setter used by the council sheet.
type NormaNavProps = {
  normas: Norma[]
  normaId: string
  onNorma: (id: string) => void
}

// Month view - optional calendar override while the user browses months.
type MesVista = {
  anio: number
  mes: number
}

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

// Month parts - year and 1-based month taken from an ISO date.
function partesFecha(fecha: string) {
  const [anio, mes] = fecha.split('-').map(Number)
  return { anio, mes }
}

// ISO day - builds YYYY-MM-DD without timezone shifts.
function isoDia(anio: number, mes: number, dia: number) {
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

// Monday-first pad - empty cells before the first day of the month.
function huecosInicio(anio: number, mes: number) {
  return (new Date(anio, mes - 1, 1).getDay() + 6) % 7
}

// Days in month - last calendar day for the visible month.
function diasDelMes(anio: number, mes: number) {
  return new Date(anio, mes, 0).getDate()
}

// Month shift - moves a 2026 view one month backward or forward.
function mesDesplazado(vista: MesVista, delta: number): MesVista {
  const siguiente = vista.mes + delta
  if (siguiente < 1) return { anio: vista.anio, mes: 1 }
  if (siguiente > 12) return { anio: vista.anio, mes: 12 }
  return { anio: vista.anio, mes: siguiente }
}

// Norm navigator - previous/next cursor plus a 2026 calendar of session dates.
export function NormaNav({ normas, normaId, onNorma }: NormaNavProps) {
  const indice = Math.max(
    0,
    normas.findIndex((n) => n.id === normaId),
  )
  const norma = normas[indice]
  // Month browse - null means the calendar follows the selected norm.
  const [vista, setVista] = useState<MesVista | null>(null)
  // Calendar panel - hidden until the user asks for dates or same-day norms.
  const [abierto, setAbierto] = useState(false)

  const porFecha = useMemo(() => {
    const mapa = new Map<string, Norma[]>()
    for (const item of normas) {
      const lista = mapa.get(item.fecha) ?? []
      lista.push(item)
      mapa.set(item.fecha, lista)
    }
    return mapa
  }, [normas])

  if (!norma) return null

  const delDia = porFecha.get(norma.fecha) ?? []
  const visible = vista ?? partesFecha(norma.fecha)
  const huecos = huecosInicio(visible.anio, visible.mes)
  const dias = diasDelMes(visible.anio, visible.mes)

  // Cursor step - walks the chronological list and returns the calendar to that date.
  function moverNorma(delta: number) {
    const siguiente = normas[indice + delta]
    if (!siguiente) return
    setVista(null)
    onNorma(siguiente.id)
  }

  // Day pick - selects the first norm of that session date.
  function elegirDia(fecha: string) {
    const lista = porFecha.get(fecha)
    if (!lista?.length) return
    setVista(null)
    onNorma(lista[0].id)
  }

  return (
    <div className="norma-nav">
      <div className="norma-cursor">
        <button type="button" className="cui-btn" onClick={() => moverNorma(-1)} disabled={indice <= 0} aria-label="Norma anterior">
          ‹
        </button>
        <div className="norma-actual">
          <b>
            {norma.tipo} {norma.numero}
          </b>
          <span>
            {norma.fecha} · {indice + 1}/{normas.length}
          </span>
        </div>
        <button
          type="button"
          className="cui-btn"
          onClick={() => moverNorma(1)}
          disabled={indice >= normas.length - 1}
          aria-label="Norma siguiente"
        >
          ›
        </button>
      </div>

      <button
        type="button"
        className={`cui-btn norma-pedir ${abierto ? 'cui-btn-primary' : ''}`}
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
      >
        {abierto ? 'Ocultar calendario y normas del día' : 'Calendario y normas del día'}
      </button>

      {abierto ? (
      <div className="norma-cal">
        <div className="norma-cal-bar">
          <button
            type="button"
            className="cui-btn"
            onClick={() => setVista(mesDesplazado(visible, -1))}
            disabled={visible.anio === 2026 && visible.mes === 1}
            aria-label="Mes anterior"
          >
            ‹
          </button>
          <b>
            {MESES[visible.mes - 1]} {visible.anio}
          </b>
          <button
            type="button"
            className="cui-btn"
            onClick={() => setVista(mesDesplazado(visible, 1))}
            disabled={visible.anio === 2026 && visible.mes === 12}
            aria-label="Mes siguiente"
          >
            ›
          </button>
        </div>
        <div className="norma-cal-grid">
          {DIAS.map((d) => (
            <span key={d} className="norma-cal-dow">
              {d}
            </span>
          ))}
          {Array.from({ length: huecos }, (_, i) => (
            <span key={`h-${i}`} />
          ))}
          {Array.from({ length: dias }, (_, i) => {
            const dia = i + 1
            const fecha = isoDia(visible.anio, visible.mes, dia)
            const hay = porFecha.has(fecha)
            const activo = norma.fecha === fecha
            return (
              <button
                key={fecha}
                type="button"
                className={`norma-cal-dia ${hay ? 'sesion' : ''} ${activo ? 'on' : ''}`}
                disabled={!hay}
                onClick={() => elegirDia(fecha)}
              >
                {dia}
              </button>
            )
          })}
        </div>
      </div>
      ) : null}

      {abierto && delDia.length > 1 ? (
        <div className="norma-dia">
          {delDia.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`cui-btn ${item.id === norma.id ? 'cui-btn-primary' : ''}`}
              onClick={() => {
                setVista(null)
                onNorma(item.id)
              }}
            >
              {item.tipo} {item.numero}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
