import { useEffect, useState } from 'react'

const BRAILLE = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏']
const BLOCKS = ['░', '▒', '▓', '█']

// One-line loader - braille spinner plus a status label, sacred.computer style.
export function OneLineLoader({ label }: { label: string }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setI((n) => (n + 1) % BRAILLE.length), 80)
    return () => window.clearInterval(id)
  }, [])
  return (
    <div className="cui-oneline" role="status">
      <span className="cui-spin">{BRAILLE[i]}</span> {label}
    </div>
  )
}

// Bar loader - block progress using shaded characters.
export function BarLoader({ value, label }: { value: number; label?: string }) {
  const clamped = Math.max(0, Math.min(100, value))
  const width = 18
  const filled = Math.round((clamped / 100) * width)
  const bar = `${'█'.repeat(filled)}${'░'.repeat(width - filled)}`
  return (
    <div className="cui-barloader">
      {label ? <span>{label}</span> : null}
      <span className="cui-barloader-track">[{bar}] {Math.round(clamped)}%</span>
    </div>
  )
}

// Block loader - single-character activity glyph.
export function BlockLoader() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setI((n) => (n + 1) % BLOCKS.length), 120)
    return () => window.clearInterval(id)
  }, [])
  return <span className="cui-blockloader">{BLOCKS[i]}</span>
}
