import type { ReactNode } from 'react'
import { Window } from './Window'

// Dialog props - confirm/cancel overlay used before spending caja or closing the week.
type DialogProps = {
  title: string
  children?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

// Confirm dialog - CUI modal with OK / Cancel actions.
export function Dialog({
  title,
  children,
  confirmLabel = 'OK',
  cancelLabel = 'Cancelar',
  onConfirm,
  onCancel,
}: DialogProps) {
  return (
    <div className="cui-dialog-scrim">
      <Window title={title} onClose={onCancel}>
        <div className="cui-dialog-body">{children}</div>
        <div className="cui-dialog-actions">
          <button type="button" className="cui-btn" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className="cui-btn cui-btn-primary" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </Window>
    </div>
  )
}
