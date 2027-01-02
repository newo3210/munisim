import { useEffect, useMemo } from 'react'
import { CircleMarker, MapContainer, Marker, Polygon, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import {
  CENTRO_MAPA,
  MARCAS,
  SIN_DATO,
  ZONAS,
  type AreaDibujada,
  type LatLng,
  type MarcaUsuario,
} from '../data/estado'

export type CapaMapa = 'satelite' | 'osm' | 'hibrido'

export type HerramientaMapa = 'navegar' | 'marcar' | 'area'

// Map view props - drawn areas, GIS tool and camera focus. Claims and works stay off the map until they have real points.
type MapViewProps = {
  capa: CapaMapa
  herramienta: HerramientaMapa
  marcasUsuario: MarcaUsuario[]
  marcaBorrador: LatLng | null
  areas: AreaDibujada[]
  borrador: LatLng[]
  zonaActiva: string | null
  foco: LatLng | null
  onZona: (id: string) => void
  onClickMapa: (punto: LatLng) => void
  onMarca: (id: string) => void
  onArea: (id: string) => void
}

// Tile URLs - Esri satellite, OSM streets, and Esri labels for the hybrid view.
const TILES = {
  satelite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attr: 'Tiles © Esri, Maxar, Earthstar Geographics',
  },
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attr: '© OpenStreetMap',
  },
  labels: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    attr: 'Labels © Esri',
  },
}

// Div icon factory - CUI glyphs instead of default Leaflet pins.
function glifo(texto: string, clase: string) {
  return L.divIcon({
    className: `mapa-glifo ${clase}`,
    html: `<span>${texto}</span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  })
}

// Click catcher - forwards map clicks to mark or polygon tools.
function ClickCatcher({ onClickMapa }: { onClickMapa: (punto: LatLng) => void }) {
  useMapEvents({
    click(e) {
      onClickMapa({ lat: e.latlng.lat, lng: e.latlng.lng })
    },
  })
  return null
}

// Camera helper - pans when the parent asks to focus a claim or zone.
function FocoCamara({ foco }: { foco: LatLng | null }) {
  const map = useMap()
  useEffect(() => {
    if (!foco) return
    map.flyTo([foco.lat, foco.lng], Math.max(map.getZoom(), 15), { duration: 0.6 })
  }, [foco, map])
  return null
}

// Crosshair cursor - MapContainer keeps its first className, so the area tool toggles it on the live map.
function CursorMira({ activo }: { activo: boolean }) {
  const map = useMap()
  useEffect(() => {
    const el = map.getContainer()
    el.classList.toggle('cursor-mira', activo)
    return () => el.classList.remove('cursor-mira')
  }, [activo, map])
  return null
}

// Resize helper - Leaflet needs invalidateSize after the boot screen leaves.
function InvalidarTamano() {
  const map = useMap()
  useEffect(() => {
    const id = window.setTimeout(() => map.invalidateSize(), 80)
    return () => window.clearTimeout(id)
  }, [map])
  return null
}

// Epuyén map - satellite or OSM base with place labels, user marks and draft geometry.
export function MapView({
  capa,
  herramienta,
  marcasUsuario,
  marcaBorrador,
  areas,
  borrador,
  zonaActiva,
  foco,
  onZona,
  onClickMapa,
  onMarca,
  onArea,
}: MapViewProps) {
  const iconos = useMemo(
    () => ({
      sede: glifo('▣', 'glifo-sede'),
      servicio: glifo('✚', 'glifo-servicio'),
      turismo: glifo('△', 'glifo-turismo'),
    }),
    [],
  )
  // Vertex numbers - draft polygon points shown as 1, 2, 3.
  const vertices = useMemo(() => borrador.map((_, i) => glifo(String(i + 1), 'glifo-vertice')), [borrador])

  return (
    <MapContainer
      className={`mapa-lienzo ${herramienta === 'area' ? 'cursor-mira' : ''}`.trim()}
      center={[CENTRO_MAPA.lat, CENTRO_MAPA.lng]}
      zoom={14}
      minZoom={11}
      maxZoom={18}
      zoomControl={false}
      attributionControl
    >
      {capa !== 'osm' ? <TileLayer url={TILES.satelite.url} attribution={TILES.satelite.attr} /> : null}
      {capa === 'osm' ? <TileLayer url={TILES.osm.url} attribution={TILES.osm.attr} /> : null}
      {capa === 'hibrido' ? <TileLayer url={TILES.labels.url} attribution={TILES.labels.attr} /> : null}

      <InvalidarTamano />
      <CursorMira activo={herramienta === 'area'} />
      <FocoCamara foco={foco} />
      {herramienta !== 'navegar' ? <ClickCatcher onClickMapa={onClickMapa} /> : null}

      {ZONAS.map((zona) => (
        <CircleMarker
          key={zona.id}
          center={[zona.centro.lat, zona.centro.lng]}
          radius={zonaActiva === zona.id ? 16 : 12}
          pathOptions={{
            color: '#7CFF6B',
            fillColor: '#7CFF6B',
            fillOpacity: 0.18,
            weight: 2,
          }}
          eventHandlers={{ click: () => onZona(zona.id) }}
        >
          <Tooltip direction="top" offset={[0, -8]} opacity={0.95}>
            {zona.nombre} · conformidad {SIN_DATO}
          </Tooltip>
        </CircleMarker>
      ))}

      {MARCAS.map((marca) => (
        <Marker key={marca.id} position={[marca.punto.lat, marca.punto.lng]} icon={iconos[marca.tipo]}>
          <Tooltip direction="top">{marca.nombre}</Tooltip>
        </Marker>
      ))}

      {marcasUsuario.map((marca) => (
        <Marker
          key={marca.id}
          position={[marca.punto.lat, marca.punto.lng]}
          icon={iconos.sede}
          eventHandlers={{
            click: (e) => {
              L.DomEvent.stopPropagation(e.originalEvent)
              if (herramienta === 'navegar') onMarca(marca.id)
            },
          }}
        >
          <Tooltip direction="top">{marca.titulo}</Tooltip>
        </Marker>
      ))}

      {marcaBorrador ? (
        <Marker position={[marcaBorrador.lat, marcaBorrador.lng]} icon={iconos.sede}>
          <Tooltip direction="top">Marca nueva</Tooltip>
        </Marker>
      ) : null}

      {areas.map((area) => (
        <Polygon
          key={area.id}
          positions={area.puntos.map((p) => [p.lat, p.lng])}
          pathOptions={{ color: '#f5c542', weight: 2, fillOpacity: 0.18 }}
          eventHandlers={{
            click: (e) => {
              L.DomEvent.stopPropagation(e.originalEvent)
              if (herramienta === 'navegar') onArea(area.id)
            },
          }}
        >
          <Tooltip>{area.titulo}</Tooltip>
        </Polygon>
      ))}

      {borrador.map((punto, i) => (
        <Marker key={`v-${i}`} position={[punto.lat, punto.lng]} icon={vertices[i]} interactive={false} />
      ))}

      {borrador.length > 1 ? (
        <Polygon
          positions={borrador.map((p) => [p.lat, p.lng])}
          pathOptions={{ color: '#f5c542', dashArray: '4 4', weight: 2, fillOpacity: 0.08 }}
          interactive={false}
        />
      ) : null}
    </MapContainer>
  )
}
