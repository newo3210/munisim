import { BANCAS, BLOQUES, etiquetaVoto, textoConteo, votoDeBanca, type Banca, type VotoBanca } from '../data/concejo'
import { SIN_DATO } from '../data/estado'
import type { Norma } from '../data/normas2026'

// Arc props - selected norm, selected seat and the click handlers from the council sheet.
type ConcejoArcoProps = {
  norma: Norma | null
  bancaId: string | null
  onBanca: (id: string) => void
}

// Seat geometry - seven points along a semicircle, left to right in published order.
function puntoArco(indice: number, total: number) {
  const t = total === 1 ? 0.5 : indice / (total - 1)
  const angulo = Math.PI - t * Math.PI
  return {
    x: 160 + Math.cos(angulo) * 118,
    y: 138 - Math.sin(angulo) * 96,
  }
}

// Vote class - maps a determined vote, or the missing-data state, to a CSS color.
function claseVoto(voto: VotoBanca | null, bloque: Banca['bloque']) {
  if (!voto) return `banca-${bloque}`
  if (voto === SIN_DATO) return 'banca-sin-dato'
  return `banca-voto-${voto}`
}

// Council arc - seven seats with party, person and vote color for the selected norm.
export function ConcejoArco({ norma, bancaId, onBanca }: ConcejoArcoProps) {
  const banca = BANCAS.find((b) => b.id === bancaId) ?? null
  const voto = banca && norma ? votoDeBanca(banca, norma) : null

  return (
    <div className="concejo-arco">
      <svg viewBox="0 0 320 156" role="img" aria-label="Arco de siete bancas del Concejo">
        <path d="M42 138 A118 96 0 0 1 278 138" fill="none" stroke="#3d5a40" strokeWidth="2" />
        {BANCAS.map((item, i) => {
          const p = puntoArco(i, BANCAS.length)
          const votoItem = norma ? votoDeBanca(item, norma) : null
          return (
            <g key={item.id}>
              <circle
                cx={p.x}
                cy={p.y}
                r={bancaId === item.id ? 13 : 11}
                className={`banca-punto ${claseVoto(votoItem, item.bloque)} ${bancaId === item.id ? 'on' : ''}`}
                onClick={() => onBanca(item.id)}
              />
              <text x={p.x} y={p.y + 4} textAnchor="middle" className="banca-nro">
                {i + 1}
              </text>
            </g>
          )
        })}
      </svg>

      <ol className="banca-lista">
        {BANCAS.map((item, i) => {
          const votoItem = norma ? votoDeBanca(item, norma) : null
          return (
            <li key={item.id}>
              <button type="button" className={bancaId === item.id ? 'on' : ''} onClick={() => onBanca(item.id)}>
                <i className={`banca-punto ${claseVoto(votoItem, item.bloque)}`} />
                <span>
                  {i + 1}. {item.nombre}
                </span>
                <small>
                  {item.partido}
                  {votoItem ? ` · ${etiquetaVoto(votoItem)}` : ''}
                </small>
              </button>
            </li>
          )
        })}
      </ol>

      {banca ? (
        <div className="banca-ficha">
          <b>
            Banca {BANCAS.findIndex((b) => b.id === banca.id) + 1} · {banca.nombre}
          </b>
          <div className="pop-fila">
            <span>Cargo</span>
            <span>{banca.cargo}</span>
          </div>
          <div className="pop-fila">
            <span>Partido / bloque</span>
            <span>{banca.partido}</span>
          </div>
          <div className="pop-fila">
            <span>Voto</span>
            <span>{voto ? etiquetaVoto(voto) : 'elegí una norma'}</span>
          </div>
        </div>
      ) : (
        <p className="muted">Tocá un punto del arco para ver partido, persona y voto.</p>
      )}

      {norma ? (
        <div className="banca-conteo">
          {BLOQUES.map((bloque) => (
            <div key={bloque.id} className="pop-fila">
              <span>{bloque.nombre}</span>
              <span>{textoConteo(norma[bloque.id])}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
