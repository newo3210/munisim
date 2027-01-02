import { useEffect, useMemo, useState } from 'react'
import { BarLoader, OneLineLoader } from './cui/Loaders'
import { Card } from './cui/Card'
import { DataTable } from './cui/DataTable'
import { Dialog } from './cui/Dialog'
import { Popover } from './cui/Popover'
import { TreeView } from './cui/TreeView'
import { Window } from './cui/Window'
import { AvisosBar } from './avisos/AvisosBar'
import { AvisosPanel } from './avisos/AvisosPanel'
import { CajaHistorial } from './caja/CajaHistorial'
import { CierresPeriodo } from './caja/CierresPeriodo'
import { SubirMaterial } from './material/SubirMaterial'
import { ConcejoArco } from './concejo/ConcejoArco'
import { NormaNav } from './concejo/NormaNav'
import { ResumenVotos } from './concejo/ResumenVotos'
import { BANCAS, BLOQUES } from './data/concejo'
import {
  COPA_RECIENTE,
  FALTANTES,
  CAPA_GENERAL,
  GABINETE,
  MUNICIPIO,
  OBRAS,
  PRESUPUESTO_2027,
  SIN_DATO,
  ZONAS,
  capasIniciales,
  millones,
  millonesPesos,
  textoCoord,
  zonaPorId,
  type AreaDibujada,
  type CapaTrabajo,
  type CategoriaMapa,
  type LatLng,
  type MarcaUsuario,
} from './data/estado'
import {
  colaAvisos,
  hoyIso,
  trimestreDeFecha,
  type AvisoManual,
} from './data/calendario'
import { type MaterialNota } from './data/materiales'
import { cierresPendientes, type ResumenPeriodo } from './data/cierres'
import {
  asegurarCapas,
  borrarAreaNube,
  borrarMarcaNube,
  cargarTableroOperativo,
  cargarTableroPublico,
  guardarAreaNube,
  guardarCapasNube,
  guardarManualesNube,
  guardarMarcaNube,
  guardarMaterialNube,
  guardarResumenesSiFaltan,
  suscribirTablero,
} from './data/nube'
import { NORMAS_2026 } from './data/normas2026'
import { FichaMapa, type ModoFicha, type TipoFicha } from './map/FichaMapa'
import { MapView, type CapaMapa, type HerramientaMapa } from './map/MapView'

type Panel = 'reclamos' | 'acciones' | 'obras' | 'rosca' | 'gabinete' | 'caja' | 'notas' | 'subir' | null
type HudClave = 'conformidad' | 'caja' | 'control' | null
type Dialogo = 'borrar-mapa' | null
// Open map sheet - saved or draft mark/area, in create, view or edit mode.
type FichaAbierta = { tipo: TipoFicha; id: string; modo: ModoFicha } | null
type Aviso = { id: string; texto: string }

const PANELES: { id: Exclude<Panel, 'notas' | null>; tecla: string; label: string; glifo: string }[] = [
  { id: 'reclamos', tecla: '1', label: 'Reclamos', glifo: '☰' },
  { id: 'acciones', tecla: '2', label: 'Acciones', glifo: '⚒' },
  { id: 'obras', tecla: '3', label: 'Obras', glifo: '▦' },
  { id: 'rosca', tecla: '4', label: 'Concejo', glifo: '⚖' },
  { id: 'gabinete', tecla: '5', label: 'Gabinete', glifo: '♟' },
  { id: 'caja', tecla: '6', label: 'Caja', glifo: '$' },
]

// Boot screen - one-line and bar loaders while the satellite map is prepared.
function Arranque({ progreso }: { progreso: number }) {
  return (
    <div className="arranque">
      <Card title="EPUYENSIM 0.1">
        <p>Municipalidad de Epuyén · entorno de gestión</p>
        <OneLineLoader label="Cargando cifras públicas…" />
        <OneLineLoader label="Conectando base online…" />
        <OneLineLoader label="Montando mapa satélite…" />
        <BarLoader value={progreso} label="Sistema" />
        <p className="muted">Lo que no está en la base se muestra como {SIN_DATO}</p>
      </Card>
    </div>
  )
}

// Main shell - MuniSim layout: HUD on top, map in the middle, dock and claim card below.
export default function App() {
  // Boot and chrome state - loader, open sheet, HUD popover and pause menu.
  const [listo, setListo] = useState(false)
  const [baseLista, setBaseLista] = useState(false)
  const [errorBase, setErrorBase] = useState('')
  const [progreso, setProgreso] = useState(8)
  const [panel, setPanel] = useState<Panel>(null)
  const [hud, setHud] = useState<HudClave>(null)
  const [menu, setMenu] = useState(false)
  // Live notices - recess banner plus session events, each closed with "cerrar".
  const [avisos, setAvisos] = useState<Aviso[]>([
    { id: 'receso', texto: 'Concejo en receso hasta febrero 2027' },
  ])

  // Council sheet state - selected 2026 norm and the seat under inspection.
  const [normaId, setNormaId] = useState(NORMAS_2026[NORMAS_2026.length - 1]?.id ?? '')
  const [bancaId, setBancaId] = useState<string | null>(BANCAS[0]?.id ?? null)

  // Map state - base layer, GIS tool, user marks, polygons and camera focus.
  const [capa, setCapa] = useState<CapaMapa>('hibrido')
  const [herramienta, setHerramienta] = useState<HerramientaMapa>('navegar')
  const [marcasUsuario, setMarcasUsuario] = useState<MarcaUsuario[]>([])
  const [marcaBorrador, setMarcaBorrador] = useState<LatLng | null>(null)
  const [areas, setAreas] = useState<AreaDibujada[]>([])
  const [borrador, setBorrador] = useState<LatLng[]>([])
  const [areaPendiente, setAreaPendiente] = useState(false)
  const [ficha, setFicha] = useState<FichaAbierta>(null)
  const [zonaActiva, setZonaActiva] = useState<string | null>(null)
  const [foco, setFoco] = useState<LatLng | null>(null)
  const [capasAbiertas, setCapasAbiertas] = useState(false)
  // Work layers - Mapa General, empty cabinet layers, and layers added in this session.
  const [capasTrabajo, setCapasTrabajo] = useState<CapaTrabajo[]>(() => capasIniciales(GABINETE))
  const [capaActiva, setCapaActiva] = useState(CAPA_GENERAL)
  const [crearCapaNueva, setCrearCapaNueva] = useState(false)
  const [nombreCapa, setNombreCapa] = useState('')
  const [dialogo, setDialogo] = useState<Dialogo>(null)
  // Manual notices - editable title, description and date, shared from the online database.
  const [manuales, setManuales] = useState<AvisoManual[]>([])
  // Uploaded materials - file or link notes waiting in the Notas queue.
  const [materiales, setMateriales] = useState<MaterialNota[]>([])
  // Period closes - automatic week and year summaries stored in the shared database.
  const [resumenes, setResumenes] = useState<ResumenPeriodo[]>([])
  // Board revision - bumps when the shared database changes so the open sheets reread figures.
  const [revision, setRevision] = useState(0)
  const [avisoIndice, setAvisoIndice] = useState(0)
  const [avisoSel, setAvisoSel] = useState<string | null>(null)
  const [avisosAbiertos, setAvisosAbiertos] = useState(false)

  const norma = NORMAS_2026.find((n) => n.id === normaId) ?? NORMAS_2026[NORMAS_2026.length - 1]
  // Clock state - live date and time for the top header.
  const [ahora, setAhora] = useState(() => new Date())

  // Clock timer - refreshes the header date and hour every second.
  useEffect(() => {
    const id = window.setInterval(() => {
      const siguiente = new Date()
      setAhora(siguiente)
      const dia = hoyIso(siguiente)
      setManuales((lista) => {
        const vivos = lista.filter((aviso) => aviso.fecha >= dia)
        if (vivos.length === lista.length) return lista
        void guardarManualesNube(vivos)
        return vivos
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  // Header clock labels - compact date and 24-hour time from the live clock.
  const fechaHud = `${ahora.getDate()} ${['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][ahora.getMonth()]} ${ahora.getFullYear()}`
  const horaHud = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`
  const hoy = hoyIso(ahora)
  const trimestre = trimestreDeFecha(ahora)
  // Due queue - system deadlines plus manual notices still ahead, ordered by date.
  const cola = useMemo(() => colaAvisos(hoy, manuales), [hoy, manuales])
  const indiceAviso = Math.min(avisoIndice, Math.max(0, cola.length - 1))

  // Automatic close - writes missing week and year summaries when the board is ready or the day changes.
  useEffect(() => {
    if (!baseLista) return
    let vivo = true
    async function cerrar() {
      try {
        const pendientes = cierresPendientes(hoy, new Set(resumenes.map((item) => item.id)), {
          materiales,
          manuales,
          marcas: marcasUsuario,
          areas,
        })
        if (!pendientes.length) return
        await guardarResumenesSiFaltan(pendientes)
        const operativo = await cargarTableroOperativo()
        if (!vivo) return
        setResumenes(operativo.resumenes)
        if (pendientes.some((item) => item.tipo === 'anio')) {
          avisar(`Cierre anual ${pendientes.find((item) => item.tipo === 'anio')?.desde.slice(0, 4)} guardado. El año nuevo queda abierto para eventos.`)
        }
      } catch {
        /* Keep the board open if a close cannot be stored yet. */
      }
    }
    void cerrar()
    return () => {
      vivo = false
    }
  }, [baseLista, hoy, materiales, manuales, marcasUsuario, areas, resumenes])

  // Shared database - loads public figures and live rows, then listens for other sessions.
  useEffect(() => {
    let vivo = true
    async function arrancar() {
      try {
        await cargarTableroPublico()
        let operativo = await cargarTableroOperativo()
        await asegurarCapas(operativo.capas)
        operativo = await cargarTableroOperativo()
        if (!vivo) return
        setMateriales(operativo.materiales)
        setManuales(operativo.manuales)
        setCapasTrabajo(operativo.capas)
        setMarcasUsuario(operativo.marcas)
        setAreas(operativo.areas)
        setResumenes(operativo.resumenes)
        setBaseLista(true)
      } catch (error) {
        if (!vivo) return
        setErrorBase(error instanceof Error ? error.message : 'No se pudo leer la base online.')
      }
    }
    void arrancar()
    const cortar = suscribirTablero(() => {
      void (async () => {
        try {
          await cargarTableroPublico()
          const operativo = await cargarTableroOperativo()
          if (!vivo) return
          setMateriales(operativo.materiales)
          setManuales(operativo.manuales)
          setCapasTrabajo(operativo.capas)
          setMarcasUsuario(operativo.marcas)
          setAreas(operativo.areas)
          setResumenes(operativo.resumenes)
          setRevision((n) => n + 1)
        } catch {
          /* Keep the last good board if a refresh fails. */
        }
      })()
    })
    return () => {
      vivo = false
      cortar()
    }
  }, [])

  // Boot timer - fills the bar loader, then reveals the map shell.
  useEffect(() => {
    const tick = window.setInterval(() => {
      setProgreso((n) => {
        if (n >= 100) {
          window.clearInterval(tick)
          setListo(true)
          return 100
        }
        return n + 12
      })
    }, 140)
    return () => window.clearInterval(tick)
  }, [])

  // Hotkeys - dock sheets except Acciones, notes 7, Escape closes overlays, arrows walk council norms.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPanel(null)
        setHud(null)
        setMenu(false)
        setDialogo(null)
        setAvisosAbiertos(false)
        setFicha(null)
        setMarcaBorrador(null)
        setAreaPendiente(false)
        setBorrador([])
      }
      if (e.key === '7') setPanel((cur) => (cur === 'notas' ? null : 'notas'))
      if (panel === 'rosca' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        const i = NORMAS_2026.findIndex((n) => n.id === normaId)
        const siguiente = NORMAS_2026[i + (e.key === 'ArrowRight' ? 1 : -1)]
        if (siguiente) setNormaId(siguiente.id)
      }
      const found = PANELES.find((p) => p.tecla === e.key)
      if (found && found.id !== 'acciones') setPanel((cur) => (cur === found.id ? null : found.id))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [panel, normaId])

  // Notice helpers - push a live banner and dismiss one by id.
  function avisar(texto: string) {
    setAvisos((lista) => [...lista, { id: `aviso-${Date.now()}-${lista.length}`, texto }])
  }

  function cerrarAviso(id: string) {
    setAvisos((lista) => lista.filter((a) => a.id !== id))
  }

  // Material queue write - newest upload first, stored in the shared database.
  async function agregarMaterial(material: MaterialNota, archivo?: File | null): Promise<boolean> {
    try {
      const guardado = await guardarMaterialNube(material, archivo)
      setMateriales((lista) => [guardado, ...lista.filter((item) => item.id !== guardado.id)])
      return true
    } catch {
      return false
    }
  }

  // Manual queue write - drops dates already passed and stores the rest online.
  function actualizarManuales(lista: AvisoManual[]) {
    const vivos = lista.filter((aviso) => aviso.fecha >= hoyIso(new Date()))
    setManuales(vivos)
    void guardarManualesNube(vivos)
  }

  // Open notice - selects the chip and shows the full panel.
  function abrirAviso(id: string) {
    const i = cola.findIndex((aviso) => aviso.id === id)
    if (i >= 0) setAvisoIndice(i)
    setAvisoSel(id)
    setAvisosAbiertos(true)
  }

  const tablaCopa = useMemo(
    () => [
      ['FECHA', 'NETO', 'FEDERAL', 'PETROLEO'],
      ...COPA_RECIENTE.map((p) => [p.fecha, millones(p.neto), millones(p.federal), millones(p.petroleo)]),
    ],
    [],
  )

  // Map click - opens the mark sheet, or appends the next numbered polygon vertex.
  function clickMapa(punto: LatLng) {
    if (ficha) return
    if (herramienta === 'marcar') {
      setMarcaBorrador(punto)
      setFicha({ tipo: 'marca', id: 'borrador', modo: 'crear' })
    }
    if (herramienta === 'area' && !areaPendiente) {
      setBorrador((b) => [...b, punto])
    }
  }

  // Close draft polygon - needs three points, then opens the area sheet.
  function cerrarArea() {
    if (borrador.length < 3) {
      avisar('Un área necesita al menos 3 puntos')
      return
    }
    setAreaPendiente(true)
    setFicha({ tipo: 'area', id: 'borrador', modo: 'crear' })
  }

  // Discard draft - drops an unfinished mark or polygon and closes its sheet.
  function cerrarFicha() {
    if (ficha?.modo === 'crear' && ficha.tipo === 'marca') setMarcaBorrador(null)
    if (ficha?.modo === 'crear' && ficha.tipo === 'area') {
      setBorrador([])
      setAreaPendiente(false)
    }
    if (ficha?.modo === 'editar') {
      setFicha({ ...ficha, modo: 'ver' })
      return
    }
    setFicha(null)
  }

  // Save feature - writes title, description, catalog and layer onto the mark or polygon.
  function guardarFicha(datos: { titulo: string; descripcion: string; categoria: CategoriaMapa; capaId: string }) {
    if (!ficha) return
    let capaId = datos.capaId
    let capas = capasTrabajo
    if (ficha.tipo === 'area' && ficha.modo === 'crear' && crearCapaNueva) {
      capaId = `capa-${Date.now()}`
      capas = [...capas, { id: capaId, nombre: datos.titulo, visible: true, origen: 'nueva' }]
    }
    capas = capas.map((capa) => (capa.id === capaId ? { ...capa, visible: true } : capa))
    setCapaActiva(capaId)
    setCapasTrabajo(capas)
    void guardarCapasNube(capas)
    const guardado = { ...datos, capaId }
    if (ficha.tipo === 'marca' && ficha.modo === 'crear' && marcaBorrador) {
      const id = `m-${Date.now()}`
      const marca = { id, punto: marcaBorrador, creado: new Date().toISOString(), ...guardado }
      setMarcasUsuario((lista) => [...lista, marca])
      void guardarMarcaNube(marca)
      setMarcaBorrador(null)
      setHerramienta('navegar')
      setFicha({ tipo: 'marca', id, modo: 'ver' })
      return
    }
    if (ficha.tipo === 'area' && ficha.modo === 'crear') {
      const id = `a-${Date.now()}`
      const area = { id, nombre: guardado.titulo, puntos: borrador, creado: new Date().toISOString(), ...guardado }
      setAreas((lista) => [...lista, area])
      void guardarAreaNube(area)
      setBorrador([])
      setAreaPendiente(false)
      setHerramienta('navegar')
      setFicha({ tipo: 'area', id, modo: 'ver' })
      return
    }
    if (ficha.tipo === 'marca') {
      const marca = marcasUsuario.find((item) => item.id === ficha.id)
      if (marca) {
        const siguiente = { ...marca, ...guardado }
        setMarcasUsuario((lista) => lista.map((item) => (item.id === ficha.id ? siguiente : item)))
        void guardarMarcaNube(siguiente)
      }
    }
    if (ficha.tipo === 'area') {
      const area = areas.find((item) => item.id === ficha.id)
      if (area) {
        const siguiente = { ...area, nombre: guardado.titulo, ...guardado }
        setAreas((lista) => lista.map((item) => (item.id === ficha.id ? siguiente : item)))
        void guardarAreaNube(siguiente)
      }
    }
    setFicha({ ...ficha, modo: 'ver' })
  }

  // Delete feature - removes the selected mark or polygon after confirmation.
  function borrarFicha() {
    if (!ficha || ficha.modo === 'crear') return
    if (ficha.tipo === 'marca') {
      setMarcasUsuario((lista) => lista.filter((marca) => marca.id !== ficha.id))
      void borrarMarcaNube(ficha.id)
    }
    if (ficha.tipo === 'area') {
      setAreas((lista) => lista.filter((area) => area.id !== ficha.id))
      void borrarAreaNube(ficha.id)
    }
    setDialogo(null)
    setFicha(null)
  }

  const marcaFicha = ficha?.tipo === 'marca' ? marcasUsuario.find((marca) => marca.id === ficha.id) : undefined
  const areaFicha = ficha?.tipo === 'area' ? areas.find((area) => area.id === ficha.id) : undefined
  const coordsFicha =
    ficha?.tipo === 'marca'
      ? textoCoord(marcaFicha?.punto ?? marcaBorrador ?? { lat: 0, lng: 0 })
      : (ficha?.modo === 'crear' ? borrador : (areaFicha?.puntos ?? []))
          .map((punto, i) => `${i + 1}. ${textoCoord(punto)}`)
          .join('\n')
  // Visible drawings - marks and polygons whose layer is still shown.
  const capasVisibles = new Set(capasTrabajo.filter((capa) => capa.visible).map((capa) => capa.id))
  const marcasVisibles = marcasUsuario.filter((marca) => capasVisibles.has(marca.capaId))
  const areasVisibles = areas.filter((area) => capasVisibles.has(area.capaId))

  // Add layer - uses the typed name, or a numbered name when the field is empty.
  function agregarCapa() {
    const nombre = nombreCapa.trim() || `Capa ${capasTrabajo.length + 1}`
    const id = `capa-${Date.now()}`
    const capas = [...capasTrabajo, { id, nombre, visible: true, origen: 'nueva' as const }]
    setCapasTrabajo(capas)
    void guardarCapasNube(capas)
    setCapaActiva(id)
    setNombreCapa('')
  }

  // Layer split - Mapa General stays first; the rest waits behind the full-list section.
  const capaGeneral = capasTrabajo.find((capa) => capa.id === CAPA_GENERAL)
  const restoCapas = capasTrabajo.filter((capa) => capa.id !== CAPA_GENERAL)

  // Layer row - select the active layer and toggle whether its marks stay on the map.
  function filaCapa(capa: CapaTrabajo) {
    return (
      <div key={capa.id} className="capa-fila">
        <button
          type="button"
          className={`cui-btn ${capaActiva === capa.id ? 'on' : ''}`}
          onClick={() => setCapaActiva(capa.id)}
        >
          {capa.nombre}
        </button>
        <button
          type="button"
          className="cui-btn"
          onClick={() => {
            const capas = capasTrabajo.map((item) => (item.id === capa.id ? { ...item, visible: !item.visible } : item))
            setCapasTrabajo(capas)
            void guardarCapasNube(capas)
          }}
        >
          {capa.visible ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
    )
  }

  if (errorBase) {
    return (
      <div className="arranque">
        <Card title="EPUYENSIM 0.1">
          <p>No se pudo abrir la base online.</p>
          <p className="muted">{errorBase}</p>
        </Card>
      </div>
    )
  }

  if (!listo || !baseLista) return <Arranque progreso={progreso} />

  return (
    <div className="app" data-revision={revision}>
      <MapView
        capa={capa}
        herramienta={herramienta}
        marcasUsuario={marcasVisibles}
        marcaBorrador={marcaBorrador}
        areas={areasVisibles}
        borrador={borrador}
        zonaActiva={zonaActiva}
        foco={foco}
        onZona={(id) => {
          setZonaActiva(id)
          setFoco(zonaPorId(id).centro)
        }}
        onClickMapa={clickMapa}
        onMarca={(id) => setFicha({ tipo: 'marca', id, modo: 'ver' })}
        onArea={(id) => setFicha({ tipo: 'area', id, modo: 'ver' })}
      />

      {/* Top HUD - live date and hour, three metrics and the menu. */}
      <header className="hud">
        <div className="hud-id">
          <div className="hud-reloj">
            <span>
              {fechaHud} · {trimestre}
            </span>
            <b>{horaHud}</b>
          </div>
        </div>

        <div className="hud-metricas">
          <button type="button" className="hud-metrica" onClick={() => setHud(hud === 'conformidad' ? null : 'conformidad')}>
            <span>Conformidad</span>
            <b className="sin-dato">{SIN_DATO}</b>
          </button>
          <button type="button" className="hud-metrica" onClick={() => setHud(hud === 'caja' ? null : 'caja')}>
            <span>Caja · {trimestre}</span>
            <b>{millonesPesos(MUNICIPIO.presupuestoAnual)}</b>
          </button>
          <button type="button" className="hud-metrica" onClick={() => setHud(hud === 'control' ? null : 'control')}>
            <span>Concejo</span>
            <b>7 bancas</b>
          </button>
        </div>

        <button type="button" className="hud-icono" onClick={() => setMenu(true)} aria-label="Menú">
          ☰
        </button>
        <AvisosBar avisos={cola} indice={indiceAviso} hoy={hoy} onIndice={setAvisoIndice} onAbrir={abrirAviso} />
      </header>

      {/* Live notices - same HUD strips, with cerrar aligned to the right. */}
      {avisos.length ? (
        <div className="hud-bajo">
          {avisos.map((aviso) => (
            <div key={aviso.id} className="hud-aviso">
              <span>{aviso.texto}</span>
              <button type="button" onClick={() => cerrarAviso(aviso.id)}>
                cerrar
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {hud === 'conformidad' ? (
        <Popover className="pop-izq">
          <b>Conformidad por zona</b>
          {ZONAS.map((z) => (
            <div key={z.id} className="pop-fila">
              <span>{z.nombre}</span>
              <span>{SIN_DATO}</span>
            </div>
          ))}
          <p className="muted">Hace falta encuesta y registro de reclamos. Ver notas.</p>
        </Popover>
      ) : null}
      {hud === 'caja' ? (
        <Popover className="pop-centro">
          <b>Caja · {trimestre}</b>
          <div className="pop-fila">
            <span>Presupuesto 2027</span>
            <span>{millonesPesos(MUNICIPIO.presupuestoAnual)}</span>
          </div>
          <div className="pop-fila">
            <span>Saldo al día</span>
            <span>{SIN_DATO}</span>
          </div>
          <div className="pop-fila">
            <span>Último pago copa.</span>
            <span>{millones(COPA_RECIENTE[COPA_RECIENTE.length - 1].neto)}</span>
          </div>
          <p className="muted">Por ahora la caja usa el presupuesto aprobado 2027. El efectivo del día sigue sin dato real.</p>
        </Popover>
      ) : null}
      {hud === 'control' ? (
        <Popover className="pop-der">
          <b>Concejo · 7 bancas</b>
          {BLOQUES.map((b) => (
            <div key={b.id} className="pop-fila">
              <span>{b.nombre}</span>
              <span>{b.bancas}</span>
            </div>
          ))}
          <p className="muted">Mayoría absoluta: 4. Desde el 25 nov 2026 las normas suman 6 votos.</p>
        </Popover>
      ) : null}

      {/* Right FABs - notes, layers, GIS tools. */}
      <aside className="fabs">
        <button
          type="button"
          className={`fab fab-notas ${panel === 'notas' ? 'on' : ''}`}
          onClick={() => setPanel(panel === 'notas' ? null : 'notas')}
          title="Notas"
        >
          !
          <em>{FALTANTES.length}</em>
        </button>
        <button type="button" className="fab" onClick={() => setCapasAbiertas((v) => !v)} title="Capas">
          ▤
        </button>
        <button
          type="button"
          className={`fab ${herramienta === 'marcar' ? 'on' : ''}`}
          onClick={() => setHerramienta(herramienta === 'marcar' ? 'navegar' : 'marcar')}
          title="Marcar"
        >
          ▣
        </button>
        <button
          type="button"
          className={`fab ${herramienta === 'area' ? 'on' : ''}`}
          onClick={() => {
            if (herramienta === 'area') {
              setBorrador([])
              setAreaPendiente(false)
              setHerramienta('navegar')
            } else {
              setHerramienta('area')
            }
          }}
          title="Área"
        >
          ⬠
        </button>
        <button type="button" className="fab" onClick={() => setFoco({ lat: -42.2278, lng: -71.3646 })} title="Centrar">
          ⌖
        </button>
      </aside>

      {capasAbiertas ? (
        <Card title="CAPAS" className="panel-capas">
          <TreeView title="Mapa base" defaultOpen>
            <TreeView title="Satélite + rótulos" isFile isLast={false} />
            <div className="capa-ops">
              {(['hibrido', 'satelite', 'osm'] as CapaMapa[]).map((c) => (
                <button key={c} type="button" className={`cui-btn ${capa === c ? 'cui-btn-primary' : ''}`} onClick={() => setCapa(c)}>
                  {c}
                </button>
              ))}
            </div>
            <TreeView title="Zonas · conformidad sin dato real" isFile />
            <TreeView title="Obras · sin punto real en el mapa" isFile isLast />
          </TreeView>
          {/* Layer list - Mapa General stays visible; the full list stays collapsed. */}
          <TreeView title="Lista de capas" defaultOpen isLast>
            <div className="capa-lista">{capaGeneral ? filaCapa(capaGeneral) : null}</div>
            {/* Full list section - click to reveal every other work layer. */}
            <TreeView title="Lista completa" isLast>
              <div className="capa-lista">{restoCapas.map((capa) => filaCapa(capa))}</div>
              <div className="capa-alta">
                <input value={nombreCapa} onChange={(e) => setNombreCapa(e.target.value)} placeholder="Nombre de la capa" />
                <button type="button" className="cui-btn cui-btn-primary" onClick={agregarCapa}>
                  Agregar capa
                </button>
              </div>
            </TreeView>
          </TreeView>
        </Card>
      ) : null}

      {herramienta === 'area' ? (
        <div className="aviso-herramienta">
          Marcá los puntos 1, 2, 3… en el mapa ({borrador.length}).
          <button type="button" className="cui-btn" onClick={cerrarArea}>
            Cerrar área
          </button>
          <button
            type="button"
            className="cui-btn"
            onClick={() => {
              setBorrador([])
              setHerramienta('navegar')
            }}
          >
            Cancelar
          </button>
        </div>
      ) : null}

      {zonaActiva ? (
        <Card title={zonaPorId(zonaActiva).nombre.toUpperCase()} className="panel-zona">
          <div className="pop-fila">
            <span>Conformidad</span>
            <span>{SIN_DATO}</span>
          </div>
          <div className="pop-fila">
            <span>Reclamos</span>
            <span>{SIN_DATO}</span>
          </div>
          <button type="button" className="cui-btn" onClick={() => setZonaActiva(null)}>
            Cerrar
          </button>
        </Card>
      ) : null}

      {/* Claim dock - empty until a real claims register exists. */}
      <div className="reclamo vacio">Reclamos: {SIN_DATO}</div>

      {/* Bottom dock - management sheets except Acciones, then upload beside Caja. */}
      <nav className="dock">
        {PANELES.filter((p) => p.id !== 'acciones').map((p) => (
          <button
            key={p.id}
            type="button"
            className={`dock-btn ${panel === p.id ? 'on' : ''}`}
            onClick={() => setPanel(panel === p.id ? null : p.id)}
          >
            {p.id === 'obras' ? <em>{OBRAS.length}</em> : null}
            <span>
              {p.glifo} {p.label}
            </span>
            <small>{p.tecla}</small>
          </button>
        ))}
        <button
          type="button"
          className={`dock-btn ${panel === 'subir' ? 'on' : ''}`}
          onClick={() => setPanel(panel === 'subir' ? null : 'subir')}
          title="Subir material"
          aria-label="Subir material"
        >
          <span>↑ SUBIR</span>
        </button>
      </nav>

      {panel ? (
        <div className="sheet-scrim" onClick={() => setPanel(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            {panel === 'reclamos' ? (
              <Window title="Reclamos pendientes" onClose={() => setPanel(null)}>
                <p>Bandeja municipal: {SIN_DATO}</p>
                <p className="muted">Cuando exista el registro real, cada reclamo va a esta hoja y al mapa.</p>
              </Window>
            ) : null}

            {panel === 'acciones' ? (
              <Window title="Gobernar" onClose={() => setPanel(null)}>
                <p className="muted">Las acciones de gestión quedan a la vista. El efecto numérico espera datos reales.</p>
                <button type="button" className="lista-item" onClick={() => setPanel('obras')}>
                  <b>Ver obras con convenio</b>
                  <span>
                    {OBRAS.length} publicadas · avance {SIN_DATO}
                  </span>
                </button>
                <button type="button" className="lista-item" onClick={() => avisar(`Operativo de control: ${SIN_DATO}`)}>
                  <b>Operativo de control</b>
                  <span>Partes diarios: {SIN_DATO}</span>
                </button>
                <button
                  type="button"
                  className="lista-item"
                  onClick={() => {
                    setHerramienta('marcar')
                    setPanel(null)
                  }}
                >
                  <b>Marcar un punto en el mapa</b>
                  <span>Deja una marca para inspección o reclamo</span>
                </button>
                <button
                  type="button"
                  className="lista-item"
                  onClick={() => {
                    setHerramienta('area')
                    setPanel(null)
                  }}
                >
                  <b>Delimitar un área</b>
                  <span>Polígono para riesgo, obra o zona de servicio</span>
                </button>
                <button type="button" className="lista-item" onClick={() => setPanel('rosca')}>
                  <b>Ver votos del Concejo</b>
                  <span>Arco de 7 bancas · normas 2026</span>
                </button>
              </Window>
            ) : null}

            {panel === 'obras' ? (
              <Window title="Obras y convenios" onClose={() => setPanel(null)} wide>
                <p className="muted">Montos publicados. Avance físico y punto en el mapa: {SIN_DATO}.</p>
                {OBRAS.map((o) => (
                  <div key={o.id} className="lista-item estatico">
                    <b>{o.nombre}</b>
                    <span>
                      {o.fecha} · {millonesPesos(o.monto)} · {o.financiamiento}
                    </span>
                    <span>
                      Avance: {SIN_DATO}
                      {o.plazoDias ? ` · plazo ${o.plazoDias} días` : ` · plazo ${SIN_DATO}`}
                    </span>
                  </div>
                ))}
              </Window>
            ) : null}

            {panel === 'rosca' ? (
              <Window title="Concejo Deliberante" onClose={() => setPanel(null)} wide>
                <NormaNav normas={NORMAS_2026} normaId={norma?.id ?? ''} onNorma={setNormaId} />
                {norma ? (
                  <>
                    <p className="muted">
                      {norma.tipo} {norma.numero}/{norma.fecha.slice(0, 4)} · {norma.resumen}
                      {norma.monto ? ` · ${millonesPesos(norma.monto)}` : ''}
                    </p>
                    <ResumenVotos norma={norma} />
                    <ConcejoArco norma={norma} bancaId={bancaId} onBanca={setBancaId} />
                  </>
                ) : null}
              </Window>
            ) : null}

            {panel === 'gabinete' ? (
              <Window title="Gabinete" onClose={() => setPanel(null)} wide>
                <p className="muted">Organigrama del Departamento Ejecutivo Municipal, Anexo I, año 2026, con las correcciones cargadas después. Si falta el apellido, se muestra solo el nombre dado.</p>
                {GABINETE.map((g) => (
                  <div key={g.cargo} className="lista-item estatico">
                    <b>
                      {g.cargo}
                      {g.vacante ? ' · VACANTE' : ''}
                    </b>
                    <span>{g.vacante ? 'Vacante' : g.titular}</span>
                  </div>
                ))}
              </Window>
            ) : null}

            {panel === 'caja' ? (
              <Window title={`Caja y presupuesto · ${trimestre}`} onClose={() => setPanel(null)} wide>
                <div className="caja-saldo">{millonesPesos(MUNICIPIO.presupuestoAnual)}</div>
                <p className="muted">Presupuesto aprobado 2027. El saldo de tesorería al día sigue en {SIN_DATO}. Estamos en {trimestre}.</p>
                <CajaHistorial />
                <CierresPeriodo resumenes={resumenes} />
                <div className="pop-fila">
                  <span>Remanente fiscal 2026 T2</span>
                  <span>{millonesPesos(MUNICIPIO.remanenteT2)}</span>
                </div>
                <div className="pop-fila">
                  <span>Último pago de coparticipación</span>
                  <span>{millones(COPA_RECIENTE[COPA_RECIENTE.length - 1].neto)}</span>
                </div>
                <div className="pop-fila">
                  <span>Personal presupuestado 2027</span>
                  <span>{millones(PRESUPUESTO_2027.personal)}</span>
                </div>
                <TreeView title={`Presupuesto 2027 · ${millonesPesos(MUNICIPIO.presupuestoAnual)}`} defaultOpen>
                  <TreeView title="Ingresos corrientes" defaultOpen>
                    <TreeView title={`Propios ${millones(PRESUPUESTO_2027.propios)}`} isFile />
                    <TreeView title={`Coparticipación ${millones(PRESUPUESTO_2027.coparticipacion)}`} isFile />
                    <TreeView title={`Transferencias provinciales ${millones(PRESUPUESTO_2027.transferenciasProvinciales)}`} isFile isLast />
                  </TreeView>
                  <TreeView title="Gastos" defaultOpen>
                    <TreeView title={`Personal ${millones(PRESUPUESTO_2027.personal)}`} isFile />
                    <TreeView title={`Servicios ${millones(PRESUPUESTO_2027.servicios)}`} isFile />
                    <TreeView title={`Trabajos públicos ${millones(PRESUPUESTO_2027.trabajosPublicos)}`} isFile isLast />
                  </TreeView>
                </TreeView>
                <DataTable data={tablaCopa} />
              </Window>
            ) : null}

            {panel === 'subir' ? (
              <Window title="Subir material" onClose={() => setPanel(null)} wide>
                <SubirMaterial onSubir={agregarMaterial} />
              </Window>
            ) : null}

            {panel === 'notas' ? (
              <Window title={`Notas · falta dato real (${FALTANTES.length})`} onClose={() => setPanel(null)} wide>
                {materiales.length ? (
                  <>
                    <b>Material subido</b>
                    {materiales.map((item) => (
                      <div key={item.id} className="lista-item estatico">
                        <b>{item.titulo}</b>
                        <span>{item.descripcion}</span>
                        <span>
                          Motivo: {item.motivo} · {item.confidencialidad} · {item.tipoDocumento}
                        </span>
                        <span>Enviar a: {item.destinatario}</span>
                        <span>{item.origen === 'link' ? item.enlace : item.nombreArchivo}</span>
                        {item.imagen ? <img className="material-imagen" src={item.imagen} alt={item.titulo} /> : null}
                        {item.contenidoTexto ? <span className="material-texto">{item.contenidoTexto}</span> : null}
                      </div>
                    ))}
                  </>
                ) : null}
                <p className="muted">Cada hueco queda escrito como {SIN_DATO} en la pantalla correspondiente.</p>
                {FALTANTES.map((n) => (
                  <div key={n.id} className="lista-item estatico">
                    <b>{n.titulo}</b>
                    <span>{n.detalle}</span>
                  </div>
                ))}
                <p className="muted">
                  Sí hay dato real de censo 2022, presupuesto 2027, coparticipación de diciembre, obras con convenio, organigrama 2026,
                  nombres del Concejo y conteos de voto por bloque.
                </p>
              </Window>
            ) : null}
          </div>
        </div>
      ) : null}

      {menu ? (
        <div className="sheet-scrim" onClick={() => setMenu(false)}>
          <div className="sheet sheet-menu" onClick={(e) => e.stopPropagation()}>
            <Window title="PAUSA · Menú" onClose={() => setMenu(false)}>
              <p>Este tablero muestra cifras públicas. Lo que falta aparece como {SIN_DATO}.</p>
              <div className="pop-fila">
                <span>Municipio</span>
                <span>Epuyén</span>
              </div>
              <div className="pop-fila">
                <span>Población · Censo 2022</span>
                <span>
                  {MUNICIPIO.poblacion} personas · {MUNICIPIO.hogares} hogares
                </span>
              </div>
              <div className="pop-fila">
                <span>Fecha</span>
                <span>
                  {fechaHud} · {trimestre} · {horaHud}
                </span>
              </div>
              <p className="muted">Mapa satélite Esri · calles OSM · notas en el botón !</p>
              <button type="button" className="cui-btn cui-btn-primary" onClick={() => setMenu(false)}>
                Seguir
              </button>
            </Window>
          </div>
        </div>
      ) : null}

      {avisosAbiertos ? (
        <AvisosPanel
          hoy={hoy}
          cola={cola}
          manuales={manuales}
          seleccionado={avisoSel}
          onSeleccionar={(id) => {
            setAvisoSel(id)
            const i = cola.findIndex((aviso) => aviso.id === id)
            if (i >= 0) setAvisoIndice(i)
          }}
          onManuales={actualizarManuales}
          onClose={() => setAvisosAbiertos(false)}
        />
      ) : null}

      {ficha ? (
        <FichaMapa
          key={`${ficha.tipo}-${ficha.id}-${ficha.modo}`}
          modo={ficha.modo}
          tipo={ficha.tipo}
          titulo={ficha.modo === 'crear' ? '' : (marcaFicha?.titulo ?? areaFicha?.titulo ?? '')}
          descripcion={ficha.modo === 'crear' ? '' : (marcaFicha?.descripcion ?? areaFicha?.descripcion ?? '')}
          categoria={ficha.modo === 'crear' ? 'nota' : (marcaFicha?.categoria ?? areaFicha?.categoria ?? 'nota')}
          capaId={ficha.modo === 'crear' ? capaActiva : (marcaFicha?.capaId ?? areaFicha?.capaId ?? capaActiva)}
          capas={capasTrabajo}
          crearCapaNueva={crearCapaNueva}
          coordenadas={coordsFicha}
          onCrearCapaNueva={setCrearCapaNueva}
          onGuardar={guardarFicha}
          onEditar={() => setFicha({ ...ficha, modo: 'editar' })}
          onBorrar={() => setDialogo('borrar-mapa')}
          onCerrar={cerrarFicha}
        />
      ) : null}

      {dialogo === 'borrar-mapa' ? (
        <Dialog
          title="Borrar"
          confirmLabel="Borrar"
          onCancel={() => setDialogo(null)}
          onConfirm={borrarFicha}
        >
          Se saca del mapa esta {ficha?.tipo === 'area' ? 'área' : 'marca'}.
        </Dialog>
      ) : null}

      <div className="credito">Satélite © Esri · OSM © colaboradores · cifras públicas · faltantes en Notas</div>
    </div>
  )
}
