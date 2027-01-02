import type { ReactNode } from 'react'

// Popover props - floating CUI panel anchored under a HUD metric.
type PopoverProps = {
  children?: ReactNode
  className?: string
}

// HUD popover - compact stats card that opens from a top-bar metric.
export function Popover({ children, className = '' }: PopoverProps) {
  return <div className={`cui-popover ${className}`.trim()}>{children}</div>
}
