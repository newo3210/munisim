import type { ReactNode } from 'react'

// DOS card props - title in the top border, optional left/right alignment.
type CardProps = {
  title?: string
  mode?: 'left' | 'right'
  children?: ReactNode
  className?: string
}

// DOS card - groups related CUI content with a labeled frame.
export function Card({ title, mode = 'left', children, className = '' }: CardProps) {
  return (
    <section className={`cui-card ${className}`.trim()}>
      {title ? (
        <header className={`cui-card-title cui-card-title-${mode}`}>
          <span>┤ {title} ├</span>
        </header>
      ) : null}
      <div className="cui-card-body">{children}</div>
    </section>
  )
}
