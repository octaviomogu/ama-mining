'use client'

import {
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  Globe,
  MapPin,
  RefreshCw,
} from 'lucide-react'

import type {
  MiningProject,
} from '../lib/project-engine'

import {
  projectToMap,
  fromGeographic,
} from '../lib/map-engine/projection'

import type {
  MapOperation,
} from '../lib/map-engine/projection'

import {
  LAYER_CONFIG,
} from '../lib/layer-engine'

import 'leaflet/dist/leaflet.css'
import { installCadastreOverlay } from './geo/ProjectCadastreOverlay'
import { installTerrain } from './geo/ProjectTerrain'

import type { GeneratedProject } from '../lib/ama-core'

type Props = {
  canDisplay: boolean
  getProject: () => MiningProject
  generated?: GeneratedProject | null
  current?: boolean
}

export default function GeoMap({
  canDisplay,
  getProject,
  generated,
  current = false,
}: Props) {

  const terrainRef = useRef<HTMLDivElement>(null)

  const containerRef =
    useRef<HTMLDivElement>(null)

  const [manualProject, setProject] =
    useState<MiningProject | null>(null)

  const synchronized = generated !== undefined

  const project = synchronized
    ? current && generated?.map.status === 'ready'
      ? generated.project
      : null
    : manualProject

  const [manualOperation, setOperation] =
    useState<MapOperation>('standard')

  const operation = synchronized
    ? generated?.mapOperation ?? 'standard'
    : manualOperation

  const [error, setError] =
    useState('')

  const [status, setStatus] =
    useState('')

  function loadProject() {
    setError('')

    try {
      setProject(getProject())
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible cargar el proyecto.'
      )
    }
  }

  useEffect(() => {

    if (!project || !containerRef.current) {
      return
    }

    const element = containerRef.current

    let disposed = false

    let cleanup: (() => void) | undefined

    async function initialize() {

      try {
        setError('')
        setStatus('Cargando cartografia...')

        const L = await import('leaflet')

        if (disposed) return

        const data =
          synchronized && generated?.map.status === 'ready'
            ? generated.map.data
            : projectToMap(project!, operation)

        const map = L.map(element, {
          zoomControl: true,
          preferCanvas: true,
          maxZoom: 19,
        })

        cleanup = () => map.remove()

        map.setView([-35, -71], 5)

        const osm = L.tileLayer(
          'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          {
            maxZoom: 19,
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          }
        ).addTo(map)

        // AMA GEOMAP 0.2

        const satellite = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          {
            maxZoom: 19,
            attribution:
              'Tiles &copy; Esri, Maxar, Earthstar Geographics and the GIS User Community',
          }
        )

        satellite.on('tileerror', () => {
          if (!disposed) {
            setStatus(
              'Imagen satelital no disponible. Puede volver a OpenStreetMap.'
            )
          }
        })

        const perimeterLayer =
          L.layerGroup().addTo(map)

        const vertexLayer =
          L.layerGroup().addTo(map)

        const pointsLayer =
          L.layerGroup().addTo(map)

        const claimsLayer =
          L.layerGroup().addTo(map)

        const coordinates =
          data.perimeter.map(
            p => L.latLng(p.lat, p.lng)
          )

        function popup(
          point: {
            name: string
            east: number
            north: number
            lat: number
            lng: number
          }
        ) {
          const root =
            document.createElement('div')

          const title =
            document.createElement('strong')

          title.textContent = point.name

          root.appendChild(title)

          const lines = [
            `Este: ${point.east.toFixed(3)} m`,
            `Norte: ${point.north.toFixed(3)} m`,
            `Latitud: ${point.lat.toFixed(8)}`,
            `Longitud: ${point.lng.toFixed(8)}`,
            `${project!.crs.datum} / ${project!.crs.zone}`,
          ]

          for (const line of lines) {
            const row =
              document.createElement('div')

            row.textContent = line

            root.appendChild(row)
          }

          return root
        }

        const polygon = L.polygon(
          coordinates,
          {
            color: '#D4A017',
            weight: 3,
            fillColor: '#D4A017',
            fillOpacity: 0.18,
          }
        ).addTo(perimeterLayer)

        const projectLabel =
          document.createElement('strong')

        projectLabel.textContent =
          project!.metadata.name

        polygon.bindTooltip(projectLabel, {
          permanent: true,
          direction: 'center',
          className: 'ama-project-label',
        })

        for (const point of data.perimeter) {

          const label =
            document.createElement('span')

          label.textContent = point.name

          L.circleMarker(
            [point.lat, point.lng],
            {
              radius: 5,
              color: '#614800',
              weight: 2,
              fillColor: '#D4A017',
              fillOpacity: 1,
            }
          )
            .bindTooltip(label, {
              permanent: true,
              direction: 'top',
              offset: [0, -5],
            })
            .bindPopup(popup(point))
            .addTo(vertexLayer)
        }

        for (const point of data.points) {

          const color =
            LAYER_CONFIG[point.kind]?.color
              || '#94A3B8'

          const label =
            document.createElement('span')

          label.textContent = point.name

          L.circleMarker(
            [point.lat, point.lng],
            {
              radius: 7,
              color: '#222222',
              weight: 2,
              fillColor: color,
              fillOpacity: 1,
            }
          )
            .bindTooltip(label, {
              direction: 'top',
            })
            .bindPopup(popup(point))
            .addTo(pointsLayer)
        }

        for (const claim of data.claims) {

          const label =
            document.createElement('span')

          label.textContent = claim.name

          L.polygon(
            claim.vertices.map(
              p => L.latLng(p.lat, p.lng)
            ),
            {
              color: '#2563EB',
              weight: 1.5,
              fillOpacity: 0.05,
            }
          )
            .bindTooltip(label)
            .addTo(claimsLayer)
        }

        L.control.layers(
          {
            OpenStreetMap: osm,
            'Satelite - Esri': satellite,
          },
          {
            Perimetro: perimeterLayer,
            Vertices: vertexLayer,
            'Puntos especiales': pointsLayer,
            Pertenencias: claimsLayer,
          },
          {
            position: 'topright',
            collapsed: false,
          }
        ).addTo(map)

        L.control.scale({
          imperial: false,
          metric: true,
          position: 'bottomleft',
        }).addTo(map)

        const disposeCadastre = installCadastreOverlay(L, map, project!, operation, coordinates)
        cleanup = () => { disposeCadastre(); map.remove() }
        const disposeTerrain = terrainRef.current ? installTerrain(terrainRef.current, data, L, map) : () => {}
        cleanup = () => { disposeTerrain(); disposeCadastre(); map.remove() }

        const bounds =
          L.latLngBounds(coordinates)

        if (bounds.isValid()) {
          map.fitBounds(bounds, {
            padding: [45, 45],
            maxZoom: 17,
          })
        }

        const MapToolbar = L.Control.extend({

          onAdd() {

            const toolbar = L.DomUtil.create(
              'div',
              'leaflet-bar'
            )

            L.DomEvent.disableClickPropagation(
              toolbar
            )

            L.DomEvent.disableScrollPropagation(
              toolbar
            )

            function addButton(
              label: string,
              symbol: string,
              action: () => void
            ) {

              const button =
                document.createElement('button')

              button.type = 'button'
              button.title = label

              button.setAttribute(
                'aria-label',
                label
              )

              button.textContent = symbol

              button.style.cssText =
                'display:block;' +
                'width:34px;height:34px;' +
                'background:white;color:#222;' +
                'font-size:20px;' +
                'cursor:pointer;' +
                'border-bottom:1px solid #ddd;'

              button.addEventListener(
                'click',
                action
              )

              toolbar.appendChild(button)

              return button
            }

            addButton(
              'Centrar concesion',
              '\u2316',
              () => {
                if (bounds.isValid()) {
                  map.fitBounds(bounds, {
                    padding: [45, 45],
                    maxZoom: 17,
                  })
                }
              }
            )

            addButton(
              'Pantalla completa',
              '\u26F6',
              () => {

                const toggle = async () => {

                  try {

                    if (
                      document.fullscreenElement
                        === element
                    ) {
                      await document.exitFullscreen()
                    } else {
                      await element.requestFullscreen()
                    }

                    map.invalidateSize()

                  } catch {
                    setStatus(
                      'Pantalla completa no disponible.'
                    )
                  }
                }

                void toggle()
              }
            )

            return toolbar
          },
        })

        new MapToolbar({
          position: 'topleft',
        }).addTo(map)

        // CONSULTA DE COORDENADAS

        map.on('click', event => {

          const geographic = {
            lat: event.latlng.lat,
            lng: event.latlng.lng,
          }

          const content =
            document.createElement('div')

          const heading =
            document.createElement('strong')

          heading.textContent =
            'AMA - Consulta de coordenadas'

          content.appendChild(heading)

          const lines = [
            `Latitud: ${geographic.lat.toFixed(8)}`,
            `Longitud: ${geographic.lng.toFixed(8)}`,
          ]

          try {

            const utm = fromGeographic(
              geographic,
              project!.crs,
              operation
            )

            lines.push(
              `Este UTM: ${utm.east.toFixed(3)} m`,
              `Norte UTM: ${utm.north.toFixed(3)} m`,
              `Datum: ${project!.crs.datum}`,
              `Huso: ${project!.crs.zone}`,
              'Coordenadas referenciales'
            )

          } catch {

            lines.push(
              'Fuera del rango UTM del proyecto.'
            )
          }

          for (const line of lines) {

            const row =
              document.createElement('div')

            row.textContent = line

            content.appendChild(row)
          }

          L.popup()
            .setLatLng(event.latlng)
            .setContent(content)
            .openOn(map)
        })

        let needsFit = true

        const observer =
          new ResizeObserver(() => {
            if (
              element.clientWidth > 0 &&
              element.clientHeight > 0
            ) {
              map.invalidateSize()
              if (bounds.isValid() && needsFit) {
                map.fitBounds(bounds, {
                  padding: [45, 45],
                  maxZoom: 17,
                })
                needsFit = false
              }
            } else {
              needsFit = true
            }
          })

        observer.observe(element)

        cleanup = () => {
          observer.disconnect()
          disposeTerrain()
          disposeCadastre()
          map.remove()
        }

        setStatus(data.projection.label)

      } catch (err) {

        cleanup?.()
        cleanup = undefined

        if (!disposed) {
          setError(
            err instanceof Error
              ? err.message
              : 'Error al inicializar el mapa.'
          )

          setStatus('')
        }
      }
    }

    void initialize()

    return () => {
      disposed = true
      cleanup?.()
    }

  }, [project, operation, generated, synchronized])

  return (
    <section className="my-6 rounded-2xl border border-[#D4A017]/40 bg-[#121212] p-5">

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div className="flex items-center gap-4">

          <Globe
            size={36}
            className="text-[#D4A017]"
          />

          <div>
            <p className="text-xs tracking-[3px] text-[#D4A017]">
              AMA / GEOSPATIAL INTELLIGENCE 0.8.3
            </p>

            <h2 className="mt-2 text-2xl font-black">
              AMA GeoMap
            </h2>

            <p className="text-sm text-zinc-400">
              Visualizacion geografica de concesiones mineras.
            </p>
          </div>

        </div>

        {!synchronized && (
        <button
          type="button"
          disabled={!canDisplay}
          onClick={loadProject}
          className="flex items-center gap-2 rounded-lg bg-[#D4A017] px-5 py-3 font-bold text-black disabled:opacity-30"
        >
          {project
            ? <RefreshCw size={18}/>
            : <MapPin size={18}/>}

          {project
            ? 'Actualizar mapa'
            : 'Geolocalizar proyecto'}
        </button>
        )}

      </div>

      {synchronized && (
        <div className="mt-4 rounded-lg border border-zinc-800 bg-black p-3 text-sm">
          {!generated || !current
            ? 'Genere o actualice el proyecto integral.'
            : generated.map.status === 'error'
              ? generated.map.error
              : 'Mapa sincronizado con AMA Core / ' +
                generated.id.slice(0, 8)}
        </div>
      )}

      {project && (
        <div className="mt-5 space-y-4">

          <div className="grid gap-3 sm:grid-cols-3">

            <div className="rounded-xl bg-black p-4">
              <p className="text-xs text-zinc-400">
                Proyecto
              </p>

              <p className="mt-2 font-bold">
                {project.metadata.name}
              </p>
            </div>

            <div className="rounded-xl bg-black p-4">
              <p className="text-xs text-zinc-400">
                Sistema original
              </p>

              <p className="mt-2 font-bold text-[#D4A017]">
                {project.crs.datum} / {project.crs.zone}
              </p>
            </div>

            <div className="rounded-xl bg-black p-4">
              <p className="text-xs text-zinc-400">
                Vertices
              </p>

              <p className="mt-2 text-xl font-bold">
                {project.geometry.perimeter.length}
              </p>
            </div>

          </div>

          {project.crs.datum === 'PSAD56' && (
            <div className="rounded-xl border border-zinc-800 p-4">

              <label className="block text-sm font-bold">
                Operacion geodesica
              </label>

              <select
                disabled={synchronized}
                value={operation}
                onChange={event =>
                  setOperation(
                    event.target.value as MapOperation
                  )
                }
                className="mt-2 w-full rounded-lg border border-zinc-700 bg-black p-3 text-white"
              >
                <option value="standard">
                  PSAD56 - Transformacion general
                </option>

                <option value="psad56-south">
                  PSAD56 - Regional sur de Chile
                </option>
              </select>

              <p className="mt-2 text-xs text-amber-300">
                Verificar la operacion y su ambito
                geografico antes de utilizarla
                profesionalmente.
              </p>

            </div>
          )}

          <div
            ref={containerRef}
            className="relative z-0 h-[540px] w-full overflow-hidden rounded-xl bg-zinc-900 fullscreen:h-screen fullscreen:rounded-none"
          />

          <div ref={terrainRef} />

          <p className="text-xs text-zinc-400">
            {status}
          </p>

        </div>
      )}

      {error && (
        <p className="mt-4 rounded-lg border border-red-900 p-4 text-sm text-red-300">
          {error}
        </p>
      )}

      <p className="mt-4 text-xs text-zinc-500">
        Cartografia referencial. Las coordenadas
        originales permanecen intactas.
        Actualice el mapa despues de editar el proyecto.
      </p>

    </section>
  )
}
