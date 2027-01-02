import { resumenVotos, textoVotantes, totalContra } from '../data/concejo'
import type { Norma } from '../data/normas2026'

// Summary props - selected 2026 norm whose named votes are listed.
type ResumenVotosProps = {
  norma: Norma
}

// Vote summary - who voted in favor, against, abstained or was absent.
export function ResumenVotos({ norma }: ResumenVotosProps) {
  const grupos = resumenVotos(norma)
  const resto = grupos.sinDato.length > 0
  const abstenciones = norma.jxc.abstencion + norma.arriba.abstencion + norma.ptp.abstencion
  const ausencias = norma.jxc.ausente + norma.arriba.ausente + norma.ptp.ausente

  return (
    <div className="voto-resumen">
      <div className="pop-fila">
        <span>A favor</span>
        <span>{textoVotantes(grupos.favor, resto, 'nadie')}</span>
      </div>
      <div className="pop-fila">
        <span>En contra</span>
        <span>{textoVotantes(grupos.contra, resto && totalContra(norma) > 0, 'nadie')}</span>
      </div>
      {abstenciones > 0 ? (
        <div className="pop-fila">
          <span>Abstención</span>
          <span>{textoVotantes(grupos.abstencion, resto && abstenciones > grupos.abstencion.length, 'nadie')}</span>
        </div>
      ) : null}
      {ausencias > 0 ? (
        <div className="pop-fila">
          <span>Ausente</span>
          <span>{textoVotantes(grupos.ausente, resto && ausencias > grupos.ausente.length, 'nadie')}</span>
        </div>
      ) : null}
    </div>
  )
}
