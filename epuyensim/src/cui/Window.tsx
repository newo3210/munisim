import type { ReactNode } from 'react'

// Window props - titled overlay used for sheets, dialogs and the pause menu.
type WindowProps = {
  title: string
  onClose?: () => void
  children?: ReactNode
  className?: string
  wide?: boolean
}

// CUI window - MuniSim-style centered sheet with a DOS title bar.
export function Window({ title, onClose, children, className = '', wide = false }: WindowProps) {
  return (
    <div className={`cui-window ${wide ? 'cui-window-wide' : ''} ${className}`.trim()} role="dialog" aria-label={title}>
      <div className="cui-window-bar">
        <span className="cui-window-title">{title}</span>
        {onClose ? (
          <button type="button" className="cui-window-close" onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        ) : null}
      </div>
      <div className="cui-window-body">{children}</div>
    </div>
  )
}
