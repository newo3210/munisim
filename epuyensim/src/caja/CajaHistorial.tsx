import { useMemo, useState } from 'react'
import { millonesPesos, SIN_DATO } from '../data/estado'
import { trimestreDeMes } from '../data/calendario'
import { COPA_MENSUAL, CORTES_FISCALES, CORTES_PLANTA, PAGOS_COPA, PRESUPUESTOS } from '../data/historico'

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

// Month parts - year and month number from a YYYY-MM key.
function partesMes(mes: string) {
  return { anio: Number(mes.slice(0, 4)), mes: Number(mes.slice(5, 7)) }
}

// ISO day - YYYY-MM-DD for the visible calendar.
function isoDia(anio: number, mes: number, dia: number) {
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

// Monday pad - empty cells before day 1.
function huecosInicio(anio: number, mes: number) {
  return (new Date(anio, mes - 1, 1).getDay() + 6) % 7
}

// Days in month - last calendar day.
function diasDelMes(anio: number, mes: number) {
  return new Date(anio, mes, 0).getDate()
}

// Month label - Spanish month name and year.
function etiquetaMes(mes: string) {
  const p = partesMes(mes)
  return `${MESES[p.mes - 1]} ${p.anio}`
}

// Historical caja - month cursor over real coparticipation, quarterly cuts and yearly budgets.
export function CajaHistorial() {
  // Month cursor - index into the published coparticipation months.
  const [indice, setIndice] = useState(COPA_MENSUAL.length - 1)
  // Calendar panel - hidden until asked, same pattern as the council sheet.
  const [calendario, setCalendario] = useState(false)
  // Selected payment day - only days with a real transfer can be opened.
  const [dia, setDia] = useState<string | null>(null)

  const mes = COPA_MENSUAL[indice]
  const pagosMes = useMemo(() => PAGOS_COPA.filter((pago) => pago.fecha.startsWith(mes.mes)), [mes.mes])
  const porFecha = useMemo(() => {
    const mapa = new Map<string, number>()
    for (const pago of pagosMes) mapa.set(pago.fecha, (mapa.get(pago.fecha) ?? 0) + pago.neto)
    return mapa
  }, [pagosMes])

  const partes = partesMes(mes.mes)
  const trimestre = trimestreDeMes(mes.mes)
  const corte = CORTES_FISCALES.find((item) => item.anio === partes.anio && item.periodo === trimestre)
  const presupuesto = PRESUPUESTOS.find((item) => item.anio === partes.anio)
  const planta = [...CORTES_PLANTA].reverse().find((item) => item.periodo <= mes.mes)
  const pagoDia = dia ? porFecha.get(dia) : undefined

  // Month step - walks published months and closes the day detail.
  function moverMes(delta: number) {
    const siguiente = indice + delta
    if (siguiente < 0 || siguiente >= COPA_MENSUAL.length) return
    setIndice(siguiente)
    setDia(null)
  }

  return (
    <div className="caja-historial">
      {/* Month cursor - previous and next published month. */}
      <div className="norma-cursor">
        <button type="button" className="cui-btn" onClick={() => moverMes(-1)} disabled={indice <= 0} aria-label="Mes anterior">
          ‹
        </button>
        <div className="norma-actual">
          <b>
            {etiquetaMes(mes.mes)} · {trimestre}
          </b>
          <span>
            {indice + 1}/{COPA_MENSUAL.length}
          </span>
        </div>
        <button
          type="button"
          className="cui-btn"
          onClick={() => moverMes(1)}
          disabled={indice >= COPA_MENSUAL.length - 1}
          aria-label="Mes siguiente"
        >
          ›
        </button>
      </div>

      <div className="pop-fila">
        <span>Saldo de caja del mes</span>
        <span>{SIN_DATO}</span>
      </div>
      <div className="pop-fila">
        <span>Coparticipación neta del mes</span>
        <span>{millonesPesos(mes.neto)}</span>
      </div>
      <div className="pop-fila">
        <span>Pagos publicados</span>
        <span>{mes.pagos}</span>
      </div>
      <div className="pop-fila">
        <span>Ejecución {trimestre} {partes.anio}</span>
        <span>{corte ? millonesPesos(corte.ingresos) : SIN_DATO}</span>
      </div>
      {corte ? (
        <>
          <div className="pop-fila">
            <span>Gastos acumulados {trimestre}</span>
            <span>{millonesPesos(corte.gastos)}</span>
          </div>
          <div className="pop-fila">
            <span>Personal acumulado {trimestre}</span>
            <span>{millonesPesos(corte.personal)}</span>
          </div>
          <p className="muted">El corte {trimestre} acumula desde enero. No es el saldo de caja.</p>
        </>
      ) : (
        <p className="muted">No hay corte fiscal publicado para {trimestre} {partes.anio}.</p>
      )}
      <div className="pop-fila">
        <span>Presupuesto {partes.anio}</span>
        <span>{presupuesto ? millonesPesos(presupuesto.ingresos) : SIN_DATO}</span>
      </div>
      {planta ? (
        <div className="pop-fila">
          <span>Planta de personal · {planta.periodo}</span>
          <span>
            {planta.total} · nómina {millonesPesos(planta.nomina)}
          </span>
        </div>
      ) : (
        <div className="pop-fila">
          <span>Planta de personal</span>
          <span>{SIN_DATO}</span>
        </div>
      )}

      <button
        type="button"
        className={`cui-btn norma-pedir ${calendario ? 'cui-btn-primary' : ''}`}
        onClick={() => setCalendario((v) => !v)}
        aria-expanded={calendario}
      >
        {calendario ? 'Ocultar calendario de coparticipación' : 'Calendario de coparticipación'}
      </button>

      {calendario ? (
        <div className="norma-cal">
          <div className="norma-cal-bar">
            <span />
            <b>{etiquetaMes(mes.mes)}</b>
            <span />
          </div>
          <div className="norma-cal-grid">
            {DIAS.map((d) => (
              <span key={d} className="norma-cal-dow">
                {d}
              </span>
            ))}
            {Array.from({ length: huecosInicio(partes.anio, partes.mes) }, (_, i) => (
              <span key={`h-${i}`} />
            ))}
            {Array.from({ length: diasDelMes(partes.anio, partes.mes) }, (_, i) => {
              const fecha = isoDia(partes.anio, partes.mes, i + 1)
              const hay = porFecha.has(fecha)
              return (
                <button
                  key={fecha}
                  type="button"
                  className={`norma-cal-dia ${hay ? 'sesion' : ''} ${dia === fecha ? 'on' : ''}`}
                  disabled={!hay}
                  onClick={() => setDia(fecha)}
                >
                  {i + 1}
                </button>
              )
            })}
          </div>
          {pagoDia !== undefined && dia ? (
            <p>
              {dia} · neto {millonesPesos(pagoDia)}
            </p>
          ) : (
            <p className="muted">Los días marcados tienen un pago real de coparticipación.</p>
          )}
        </div>
      ) : null}
    </div>
  )
}
