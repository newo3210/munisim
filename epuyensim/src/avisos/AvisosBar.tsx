import { useEffect, useRef, useState } from 'react'
import { colorUrgencia, diasHasta, type AvisoCola } from '../data/calendario'

// Bar props - dated queue, selected index and open handler.
type AvisosBarProps = {
  avisos: AvisoCola[]
  indice: number
  hoy: string
  onIndice: (indice: number) => void
  onAbrir: (id: string) => void
}

// Header notices - full-title chips beside week close, with a cursor for the rest.
export function AvisosBar({ avisos, indice, hoy, onIndice, onAbrir }: AvisosBarProps) {
  // Selected chip - scrolled into view when the cursor moves.
  const activo = useRef<HTMLButtonElement | null>(null)
  // Narrow layout - one full title between the cursors so both arrows stay on screen.
  const [angosto, setAngosto] = useState(() => window.matchMedia('(max-width: 860px)').matches)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 860px)')
    const sync = () => setAngosto(mq.matches)
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    activo.current?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  }, [indice, avisos.length])

  if (!avisos.length) return null

  const seguro = Math.min(Math.max(0, indice), avisos.length - 1)
  const vista = angosto ? avisos.slice(seguro, seguro + 1) : avisos

  return (
    <div className="hud-avisos">
      <button
        type="button"
        className="cui-btn hud-aviso-cursor"
        onClick={() => onIndice(Math.max(0, seguro - 1))}
        disabled={seguro <= 0}
        aria-label="Aviso anterior"
      >
        ‹
      </button>
      {vista.map((aviso) => {
        const dias = diasHasta(hoy, aviso.fecha)
        const color = colorUrgencia(dias)
        const i = avisos.findIndex((item) => item.id === aviso.id)
        return (
          <button
            key={aviso.id}
            ref={i === seguro ? activo : undefined}
            type="button"
            className={`hud-aviso-chip ${i === seguro ? 'on' : ''}`}
            style={{ borderColor: color, color }}
            onClick={() => onAbrir(aviso.id)}
          >
            {aviso.titulo}
          </button>
        )
      })}
      <button
        type="button"
        className="cui-btn hud-aviso-cursor"
        onClick={() => onIndice(Math.min(avisos.length - 1, seguro + 1))}
        disabled={seguro >= avisos.length - 1}
        aria-label="Aviso siguiente"
      >
        ›
      </button>
    </div>
  )
}
