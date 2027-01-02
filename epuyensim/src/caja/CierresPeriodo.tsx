import { millonesPesos, SIN_DATO } from '../data/estado'
import type { ResumenPeriodo } from '../data/cierres'

// Close list props - saved automatic summaries from the shared database.
type CierresPeriodoProps = {
  resumenes: ResumenPeriodo[]
}

// Period label - year, opening or week span.
function etiqueta(resumen: ResumenPeriodo): string {
  if (resumen.tipo === 'anio') return resumen.titulo
  if (resumen.tipo === 'apertura') return resumen.titulo
  return `Semana ${resumen.desde} · ${resumen.hasta}`
}

// Automatic closes - year archive first, then weeks, newest span first.
export function CierresPeriodo({ resumenes }: CierresPeriodoProps) {
  const apertura = resumenes.filter((item) => item.tipo === 'apertura')
  const anios = resumenes.filter((item) => item.tipo === 'anio').sort((a, b) => b.desde.localeCompare(a.desde))
  const semanas = resumenes.filter((item) => item.tipo === 'semana').sort((a, b) => b.desde.localeCompare(a.desde))
  const visibles = [...apertura, ...anios, ...semanas.slice(0, 8)]

  return (
    <div className="cierres-periodo">
      {/* Close header - automatic archive, no manual week button. */}
      <b>Cierres automáticos</b>
      <p className="muted">La semana y el año se cierran solos. El saldo de tesorería sigue en {SIN_DATO}.</p>
      {visibles.length ? (
        visibles.map((resumen) => (
          <div key={resumen.id} className="lista-item estatico">
            <b>{etiqueta(resumen)}</b>
            {resumen.tipo === 'apertura' ? (
              <span>{resumen.detalle[0]}</span>
            ) : (
              <>
                <span>
                  Coparticipación:{' '}
                  {resumen.coparticipacion == null ? SIN_DATO : millonesPesos(resumen.coparticipacion)} · pagos{' '}
                  {resumen.pagosCopa}
                </span>
                <span>
                  Normas {resumen.normas} · notas {resumen.notas} · marcas {resumen.marcas} · áreas {resumen.areas}
                </span>
                {resumen.tipo === 'anio' ? (
                  <span>
                    Presupuesto: {resumen.presupuesto == null ? SIN_DATO : millonesPesos(resumen.presupuesto)} · corte{' '}
                    {resumen.corteFiscal}
                  </span>
                ) : null}
                <span>Tesorería: {resumen.tesoreria}</span>
              </>
            )}
          </div>
        ))
      ) : (
        <p className="muted">Todavía no hay un cierre guardado.</p>
      )}
    </div>
  )
}
