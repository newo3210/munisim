import { BANCAS, BLOQUES } from '../src/data/concejo.ts'
import {
  COPA_RECIENTE,
  FALTANTES,
  GABINETE,
  MARCAS,
  MUNICIPIO,
  OBRAS,
  PRESUPUESTO_2027,
  ZONAS,
} from '../src/data/estado.ts'
import { COPA_MENSUAL, CORTES_FISCALES, CORTES_PLANTA, PAGOS_COPA, PRESUPUESTOS } from '../src/data/historico.ts'
import { NORMAS_2026 } from '../src/data/normas2026.ts'

// Seed payload - curated board figures written to the shared database.
const tablero = {
  municipio: MUNICIPIO,
  zonas: ZONAS,
  marcas: MARCAS,
  obras: OBRAS,
  gabinete: GABINETE,
  copaReciente: COPA_RECIENTE,
  presupuesto2027: PRESUPUESTO_2027,
  faltantes: FALTANTES,
  cortesFiscales: CORTES_FISCALES,
  presupuestos: PRESUPUESTOS,
  pagosCopa: PAGOS_COPA,
  copaMensual: COPA_MENSUAL,
  cortesPlanta: CORTES_PLANTA,
  bancas: BANCAS,
  bloques: BLOQUES,
  normas: NORMAS_2026,
}

process.stdout.write(JSON.stringify(tablero))
