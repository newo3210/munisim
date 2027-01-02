// Domain types - map points, works, cabinet seats and missing-data markers.
export type LatLng = { lat: number; lng: number }

export type Zona = {
  id: string
  nombre: string
  centro: LatLng
}

export type Obra = {
  id: string
  nombre: string
  fecha: string
  financiamiento: string
  monto: number
  plazoDias: number | null
}

export type Secretario = {
  grupo: string
  area: string
  cargo: string
  titular: string | null
  vacante: boolean
}

export type MarcaMapa = {
  id: string
  nombre: string
  tipo: 'sede' | 'servicio' | 'turismo'
  punto: LatLng
}

// Map catalog - selectable kinds already used by claims, works, notes and places.
export type CategoriaMapa = 'reclamo' | 'obra' | 'nota' | 'servicio' | 'turismo'

export const CATEGORIAS_MAPA: { id: CategoriaMapa; label: string }[] = [
  { id: 'reclamo', label: 'Reclamo' },
  { id: 'obra', label: 'Obra' },
  { id: 'nota', label: 'Nota' },
  { id: 'servicio', label: 'Servicio' },
  { id: 'turismo', label: 'Turismo' },
]

// User mark - point placed on the map with title, note, catalog and work layer.
export type MarcaUsuario = {
  id: string
  punto: LatLng
  titulo: string
  descripcion: string
  categoria: CategoriaMapa
  capaId: string
  creado?: string
}

export type AreaDibujada = {
  id: string
  nombre: string
  titulo: string
  descripcion: string
  categoria: CategoriaMapa
  capaId: string
  puntos: LatLng[]
  creado?: string
}

// Work layer - named group of marks and polygons that can be hidden.
export type CapaTrabajo = {
  id: string
  nombre: string
  visible: boolean
  origen: 'general' | 'gabinete' | 'nueva'
}

export const CAPA_GENERAL = 'mapa-general'

// Starting layers - Mapa General shown; each cabinet seat starts hidden.
export function capasIniciales(puestos: Secretario[]): CapaTrabajo[] {
  return [
    { id: CAPA_GENERAL, nombre: 'Mapa General', visible: true, origen: 'general' },
    ...puestos.map((puesto, i) => ({
      id: `gab-${i}`,
      nombre: puesto.cargo,
      visible: false,
      origen: 'gabinete' as const,
    })),
  ]
}

// Coordinate label - automatic lat, lng with six decimals.
export function textoCoord(punto: LatLng): string {
  return `${punto.lat.toFixed(6)}, ${punto.lng.toFixed(6)}`
}

// Catalog label - readable name for a stored map category.
export function etiquetaCategoria(id: CategoriaMapa): string {
  return CATEGORIAS_MAPA.find((item) => item.id === id)?.label ?? id
}

export type PagoCopa = {
  fecha: string
  neto: number
  federal: number
  petroleo: number
}

export type NotaDato = {
  id: string
  titulo: string
  detalle: string
}

// Missing-data marker - the UI phrase used whenever a real figure is absent.
export const SIN_DATO = 'sin dato real'

// Municipality seed - only figures taken from public census, budget and treasury sheets.
export let MUNICIPIO = {
  nombre: 'Epuyén',
  provincia: 'Chubut',
  poblacion: 2413,
  hogares: 969,
  presupuestoAnual: 5181277036.37,
  remanenteT2: 51669529,
  fecha: '31 dic 2026',
}

export const CENTRO_MAPA: LatLng = { lat: -42.2278, lng: -71.368 }

// Place labels - OSM coordinates for the town and nearby parajes.
export let ZONAS: Zona[] = [
  { id: 'centro', nombre: 'Centro', centro: { lat: -42.2291, lng: -71.3721 } },
  { id: 'pedregoso', nombre: 'El Pedregoso', centro: { lat: -42.2199, lng: -71.4204 } },
  { id: 'lago', nombre: 'Lago Epuyén', centro: { lat: -42.2159, lng: -71.4291 } },
  { id: 'bonito', nombre: 'Puerto Bonito', centro: { lat: -42.218, lng: -71.4381 } },
  { id: 'coihue', nombre: 'Cerro Coihue', centro: { lat: -42.2283, lng: -71.3502 } },
  { id: 'pinar', nombre: 'Pinar / Aldea', centro: { lat: -42.1435, lng: -71.4072 } },
]

export let MARCAS: MarcaMapa[] = [
  { id: 'muni', nombre: 'Municipalidad', tipo: 'sede', punto: { lat: -42.2291093, lng: -71.3720601 } },
  { id: 'hospital', nombre: 'Hospital Rural', tipo: 'servicio', punto: { lat: -42.2290009, lng: -71.3721758 } },
  { id: 'comisaria', nombre: 'Comisaría', tipo: 'servicio', punto: { lat: -42.2346823, lng: -71.3643944 } },
  { id: 'bonito', nombre: 'Puerto Bonito', tipo: 'turismo', punto: { lat: -42.2179936, lng: -71.4381068 } },
  { id: 'stupa', nombre: 'Stupa', tipo: 'turismo', punto: { lat: -42.2257248, lng: -71.3407141 } },
]

// Works with council financing - amounts and dates from obras_convenios.csv.
export let OBRAS: Obra[] = [
  {
    id: '1362',
    nombre: 'Captación, conducción y acumulación de agua en El Pedregoso',
    fecha: '2025-04-16',
    financiamiento: 'Convenio con Infraestructura provincial',
    monto: 96094227.8,
    plazoDias: null,
  },
  {
    id: '1365',
    nombre: 'Captación, conducción y acumulación de agua en la zona alta urbana',
    fecha: '2025-05-14',
    financiamiento: 'Convenio con Infraestructura provincial',
    monto: 115720877.8,
    plazoDias: null,
  },
  {
    id: '1368',
    nombre: 'Construcción de 3 monoambientes con madera de raleo',
    fecha: '2025-05-28',
    financiamiento: 'Convenio con el IPV',
    monto: 177405209.89,
    plazoDias: null,
  },
  {
    id: '1424',
    nombre: 'Captación, impulsión y almacenamiento de agua, etapa 1',
    fecha: '2026-12-09',
    financiamiento: 'Plan GALINA (Decreto 1900/2026)',
    monto: 238523428.85,
    plazoDias: 240,
  },
  {
    id: '1425',
    nombre: 'Captación, impulsión y almacenamiento de agua, etapa 2',
    fecha: '2026-12-09',
    financiamiento: 'Plan GALINA (Decreto 1900/2026)',
    monto: 221393771.37,
    plazoDias: null,
  },
  {
    id: '1426',
    nombre: 'Captación, impulsión y almacenamiento de agua, etapa 3',
    fecha: '2026-12-09',
    financiamiento: 'Plan GALINA (Decreto 1900/2026)',
    monto: 219831378.44,
    plazoDias: null,
  },
  {
    id: '1427',
    nombre: 'Reacondicionamiento del cementerio municipal',
    fecha: '2026-12-09',
    financiamiento: 'Plan GALINA (Decreto 1900/2026)',
    monto: 36000000,
    plazoDias: null,
  },
  {
    id: '1428',
    nombre: 'Adecuación y reparación de la calefacción del gimnasio',
    fecha: '2026-12-09',
    financiamiento: 'Plan GALINA (Decreto 1900/2026)',
    monto: 26500000,
    plazoDias: null,
  },
  {
    id: '1429',
    nombre: 'Sala de ventas y elaboración del molino harinero',
    fecha: '2026-12-09',
    financiamiento: 'Plan GALINA (Decreto 1900/2026)',
    monto: 26000000,
    plazoDias: null,
  },
  {
    id: '1430',
    nombre: 'Finalización del centro cultural en Puerto Bonito',
    fecha: '2026-12-09',
    financiamiento: 'Plan GALINA (Decreto 1900/2026)',
    monto: 25056340.98,
    plazoDias: null,
  },
]

// Executive organigram - Anexo I año 2026, with later corrections for six posts.
export let GABINETE: Secretario[] = [
  { grupo: 'Departamento Ejecutivo', area: 'Intendencia', cargo: 'Intendente Municipal', titular: 'Sr. José Alfredo Contreras', vacante: false },
  { grupo: 'Departamento Ejecutivo', area: 'Gobierno', cargo: 'Secretaría de Gobierno', titular: 'Sr. Leonardo Antonio Chacón', vacante: false },
  { grupo: 'Departamento Ejecutivo', area: 'Privada', cargo: 'Secretaría Privada', titular: 'Srta. Magalí Jacqueline Quilodrán', vacante: false },
  { grupo: 'Direcciones', area: 'Producción y Trabajo', cargo: 'Dirección de Producción y Trabajo', titular: 'Gabriela', vacante: false },
  { grupo: 'Direcciones', area: 'Cultura', cargo: 'Dirección de Cultura', titular: 'Sr. Ignacio Reyes Castaños', vacante: false },
  { grupo: 'Direcciones', area: 'Turismo', cargo: 'Dirección de Turismo', titular: 'Sra. González Fernanda Nayme', vacante: false },
  { grupo: 'Direcciones', area: 'Acción Social', cargo: 'Dirección de Acción Social, desarrollo humano y familia', titular: 'Sra. Celina Dora Contreras', vacante: false },
  { grupo: 'Direcciones', area: 'Deportes', cargo: 'Dirección de Deportes', titular: 'Sr. Amhed Nahuel', vacante: false },
  { grupo: 'Direcciones', area: 'Infracciones', cargo: 'Dirección de Infracciones', titular: 'Sra. María Eugenia Delgado', vacante: false },
  { grupo: 'Direcciones', area: 'Obras Públicas', cargo: 'Dirección de Obras Públicas', titular: 'Sr. Conrado', vacante: false },
  { grupo: 'Direcciones', area: 'Tierras y Catastro', cargo: 'Dirección de Tierras y Catastro', titular: null, vacante: true },
  { grupo: 'Continuación del anexo', area: 'Inspectoría', cargo: 'Dirección de Inspectoría', titular: 'Sra. Capranos Lucía', vacante: false },
  { grupo: 'Continuación del anexo', area: 'Asesoría Legal', cargo: 'Asesoría Legal', titular: 'Escribano Gonzalo', vacante: false },
  { grupo: 'Continuación del anexo', area: 'Ambiente', cargo: 'Coordinación de Ambiente', titular: 'Mara', vacante: false },
  { grupo: 'Continuación del anexo', area: 'Prensa', cargo: 'Dirección de Prensa', titular: 'Mariano Leandro Montini', vacante: false },
]

// December 2026 coparticipation payments for Epuyén, from coparticipacion.csv.
export let COPA_RECIENTE: PagoCopa[] = [
  { fecha: '2026-12-01', neto: 43.2, federal: 38.8, petroleo: 0 },
  { fecha: '2026-12-09', neto: 37.4, federal: 6.4, petroleo: 29.4 },
  { fecha: '2026-12-15', neto: 16.9, federal: 9.3, petroleo: 0 },
  { fecha: '2026-12-22', neto: 77.7, federal: 26.8, petroleo: 37.3 },
  { fecha: '2026-12-29', neto: 44.6, federal: 39.9, petroleo: 0 },
]

// 2027 budget groups - millions of pesos summed from presupuesto_2027.csv.
export let PRESUPUESTO_2027 = {
  propios: 1003.7,
  coparticipacion: 2098.5,
  transferenciasProvinciales: 391.4,
  personal: 2716.4,
  bienesConsumo: 161.9,
  servicios: 590.8,
  trabajosPublicos: 1026.0,
  concejoPersonal: 193.8,
  concejoFuncionamiento: 40.4,
}

// Missing real datasets - shown in the notes panel so gaps stay visible.
export let FALTANTES: NotaDato[] = [
  {
    id: 'caja',
    titulo: 'Saldo de tesorería',
    detalle: 'No hay caja municipal diaria. El HUD usa por ahora el presupuesto aprobado 2027. El remanente fiscal 2026 T2 es un corte contable.',
  },
  {
    id: 'conformidad',
    titulo: 'Conformidad vecinal',
    detalle: 'No hay encuesta ni índice por zona. El mapa no pinta humor social.',
  },
  {
    id: 'reclamos',
    titulo: 'Registro de reclamos',
    detalle: 'No hay bandeja municipal de reclamos, plazos ni costos de atención.',
  },
  {
    id: 'obras-avance',
    titulo: 'Avance físico de obras',
    detalle: 'Hay montos y convenios. Falta el porcentaje ejecutado, la ubicación exacta y el plazo de casi todas las obras.',
  },
  {
    id: 'gabinete',
    titulo: 'Apartado 2 del organigrama 2026',
    detalle: 'Las dos hojas del Anexo I saltan del Departamento Ejecutivo a 3. Direcciones. El apartado 2 no está en esas hojas. La Asesoría Legal figura solo como Escribano Gonzalo. Gabriela, Sr. Conrado y Mara quedaron cargados sin apellido.',
  },
  {
    id: 'voto-nominal',
    titulo: 'Voto nominativo en cada norma',
    detalle: 'El digesto 2026 se leyó por bloque. El voto de cada concejal solo se asigna cuando el conteo cierra con un nombre público.',
  },
  {
    id: 'sexta-banca',
    titulo: 'Conteo de bancas desde el 25 nov 2026',
    detalle: 'La web del 26 dic 2026 lista 7 titulares. Las normas desde el 25 nov 2026 suman 6 votos. Falta saber qué banca no figura.',
  },
  {
    id: 'partido-prensa',
    titulo: 'Nombre de bloque de Caprano y Silva',
    detalle: 'El conteo 2026 usa la columna Arriba Chubut. En abril 2026 la prensa los ubicó en el Partido Justicialista. Falta una fuente oficial actual del bloque.',
  },
  {
    id: 'croquis',
    titulo: 'Croquis de bancas en el recinto',
    detalle: 'El arco usa el orden publicado de autoridades y titulares. No hay plano oficial de asientos.',
  },
  {
    id: 'partes',
    titulo: 'Partes diarios de servicios',
    detalle: 'No hay partes de agua, calles, alumbrado ni operativos de control.',
  },
  {
    id: 'corte-plazo',
    titulo: 'Plazo de presentación del corte trimestral',
    detalle: 'La ejecución pública llega por T1, T2, T3 y T4. El día en que el municipio debe presentar cada corte no está en esta base.',
  },
  {
    id: 'copa-proxima',
    titulo: 'Próxima coparticipación',
    detalle: 'Hay pagos publicados hasta el 29 dic 2026. La fecha y el monto del próximo pago no están publicados.',
  },
]

// Format helpers - millions of pesos for HUD, sheets and tables.
export function millones(n: number): string {
  const abs = Math.abs(n)
  const txt = abs >= 100 ? abs.toFixed(0) : abs.toFixed(1)
  return `${n < 0 ? '−' : ''}$${txt} M`
}

export function millonesPesos(pesos: number): string {
  return millones(pesos / 1_000_000)
}

export function zonaPorId(id: string): Zona {
  return ZONAS.find((z) => z.id === id) ?? ZONAS[0]
}

// Public board payload - figures the UI reads after the shared database loads.
export type TableroEstado = {
  municipio: typeof MUNICIPIO
  zonas: Zona[]
  marcas: MarcaMapa[]
  obras: Obra[]
  gabinete: Secretario[]
  copaReciente: PagoCopa[]
  presupuesto2027: typeof PRESUPUESTO_2027
  faltantes: NotaDato[]
}

// Apply public board - replaces the in-memory figures with the database copy.
export function aplicarEstado(datos: TableroEstado) {
  MUNICIPIO = datos.municipio
  ZONAS = datos.zonas
  MARCAS = datos.marcas
  OBRAS = datos.obras
  GABINETE = datos.gabinete
  COPA_RECIENTE = datos.copaReciente
  PRESUPUESTO_2027 = datos.presupuesto2027
  FALTANTES = datos.faltantes
}
