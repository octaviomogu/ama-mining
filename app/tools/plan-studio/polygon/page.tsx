'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import SmartImport from '../../components/SmartImport'
import LayerManager from '../../components/LayerManager'
import ProjectManager from '../../components/ProjectManager'
import SHPStudio from '../../components/SHPStudio'
import SHPImport from '../../components/SHPImport'
import GeoMap from '../../components/GeoMap'
import ClaimsManager from '../../components/ClaimsManager'
import IrregularClaimsManager from '../../components/IrregularClaimsManager'
import type { ClaimGridResult } from '../../lib/claims-engine'
import RegulatoryPanel from '../../components/RegulatoryPanel'

import type {
  ConcessionMode,
} from '../../lib/regulatory-engine'

import {
  createClassification,
} from '../../lib/project-engine'

import {
  createProject,
} from '../../lib/project-engine'

import type {
  MiningProject,
} from '../../lib/project-engine'

import {
  LAYER_CONFIG,
  LAYER_KINDS,
} from '../../lib/layer-engine'

import type {
  ProjectPoint,
  ProjectPointKind,
} from '../../lib/project-engine'

import {
  analyzePolygon,
  getBounds,
} from '../../lib/geo-engine/polygon'

import {
  validatePolygon,
} from '../../lib/geo-engine/validation'

import type {
  UTMPoint,
} from '../../lib/geo-engine/geometry'

type VertexRow = {
  name: string
  east: string
  north: string
}

const rectangle: VertexRow[] = [
  { name: 'L1', east: '668615', north: '5425400' },
  { name: 'L2', east: '669615', north: '5425400' },
  { name: 'L3', east: '669615', north: '5424400' },
  { name: 'L4', east: '668615', north: '5424400' },
]

const staircase: VertexRow[] = [
  [0, 0],
  [1000, 0],
  [1000, 200],
  [2000, 200],
  [2000, 400],
  [3000, 400],
  [3000, 1400],
  [2000, 1400],
  [2000, 1200],
  [1000, 1200],
  [1000, 1000],
  [0, 1000],
].map(([e, n], i) => ({
  name: `V${i + 1}`,
  east: String(450000 + e),
  north: String(4200000 + n),
}))

const fmt = (v: number, decimals = 2) =>
  v.toLocaleString('es-CL', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })

const inputClass =
  'w-full min-w-0 rounded-lg border border-zinc-700 bg-[#080808] px-3 py-2 text-white outline-none focus:border-[#D4A017]'

const buttonClass =
  'rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:border-[#D4A017] hover:text-[#D4A017] disabled:opacity-40'

export default function PolygonStudio() {
  const [name, setName] = useState('PVARAS 1')
  const [rows, setRows] = useState<VertexRow[]>(rectangle)
  const [datum, setDatum] = useState('PSAD56')
  const [zone, setZone] = useState('18S')

  const [specialPoints, setSpecialPoints] =
    useState<ProjectPoint[]>([])

  const [visibleKinds, setVisibleKinds] =
    useState<ProjectPointKind[]>([...LAYER_KINDS])

  const [layerRevision, setLayerRevision] = useState(0)

  const [project, setProject] =
    useState<MiningProject | null>(null)

  const [concessionMode, setConcessionMode] =
    useState<ConcessionMode>('exploration')

  function clearLayers() {
    setConcessionMode('unknown')
    setProject(null)
    setSpecialPoints([])
    setVisibleKinds([...LAYER_KINDS])
    setLayerRevision(value => value + 1)
  }

  function confirmReplacement() {
    return window.confirm(
      'Se reemplazara el perimetro y se eliminaran los puntos especiales actuales. Continuar?'
    )
  }

  const points = useMemo<UTMPoint[]>(() =>
    rows.map((row, i) => ({
      name: row.name || `V${i + 1}`,
      east: row.east.trim() ? Number(row.east) : NaN,
      north: row.north.trim() ? Number(row.north) : NaN,
    })),
  [rows])

  const validation = useMemo(
    () => validatePolygon(points),
    [points]
  )

  const result = useMemo(() => {
    if (!validation.valid) return null

    try {
      return analyzePolygon(points)
    } catch {
      return null
    }
  }, [points, validation.valid])

  const drawable = points.filter(p =>
    Number.isFinite(p.east) &&
    Number.isFinite(p.north)
  )

  const visibleSpecialPoints = specialPoints.filter(
    point =>
      visibleKinds.includes(point.kind) &&
      Number.isFinite(point.east) &&
      Number.isFinite(point.north)
  )

  const drawingPoints = [
    ...drawable,
    ...visibleSpecialPoints,
  ]

  const bounds = drawingPoints.length
    ? getBounds(drawingPoints)
    : null

  const scale = bounds
    ? Math.min(
        620 / Math.max(bounds.width, 1),
        340 / Math.max(bounds.height, 1)
      )
    : 1

  const px = (east: number) =>
    400 + (
      east - (
        (bounds?.minEast ?? 0) +
        (bounds?.maxEast ?? 0)
      ) / 2
    ) * scale

  const py = (north: number) =>
    240 - (
      north - (
        (bounds?.minNorth ?? 0) +
        (bounds?.maxNorth ?? 0)
      ) / 2
    ) * scale

  function update(
    index: number,
    field: keyof VertexRow,
    value: string
  ) {
    setRows(old => old.map((row, i) =>
      i === index ? { ...row, [field]: value } : row
    ))
  }

  function addVertex() {
    setRows(old => [
      ...old,
      {
        name: `V${old.length + 1}`,
        east: '',
        north: '',
      },
    ])
  }

  function moveVertex(index: number, delta: number) {
    setRows(old => {
      const next = [...old]
      const target = index + delta

      if (target < 0 || target >= next.length) {
        return old
      }

      const temp = next[index]
      next[index] = next[target]
      next[target] = temp

      return next
    })
  }

  function loadRectangle() {
    if (!confirmReplacement()) return
    clearLayers()
    setConcessionMode('exploration')
    setName('PVARAS 1')
    setRows(rectangle.map(p => ({ ...p })))
    setDatum('PSAD56')
    setZone('18S')
  }

  function loadStaircase() {
    if (!confirmReplacement()) return
    clearLayers()
    setConcessionMode('exploitation-group')
    setName('SERRUCHO - EJEMPLO SINTETICO')
    setRows(staircase.map(p => ({ ...p })))
    setDatum('PSAD56')
    setZone('19S')
  }

  function newProject() {
    clearLayers()

    setProject(createProject())
    setName('Nuevo proyecto')
    setDatum('PSAD56')
    setZone('18S')

    setRows([
      { name: 'V1', east: '', north: '' },
      { name: 'V2', east: '', north: '' },
      { name: 'V3', east: '', north: '' },
    ])
  }

  function openProject(loaded: MiningProject) {
    clearLayers()

    setProject(loaded)

    setConcessionMode(
      loaded.classification?.mode ??
      (
        loaded.metadata.concessionType === 'exploration'
          ? 'exploration'
          : loaded.metadata.concessionType === 'exploitation' &&
            loaded.geometry.claims.length > 1
            ? 'exploitation-group'
            : 'unknown'
      )
    )

    setName(loaded.metadata.name)
    setDatum(loaded.crs.datum)
    setZone(loaded.crs.zone)

    setRows(
      loaded.geometry.perimeter.map(point => ({
        name: point.name,
        east: String(point.east),
        north: String(point.north),
      }))
    )

    setSpecialPoints(
      loaded.geometry.points.map(point => ({
        ...point,
      }))
    )
  }

  function applyClaimGrid(grid: ClaimGridResult) {

    if (
      !['PSAD56', 'WGS84', 'SAD69'].includes(datum) ||
      !['18S', '19S'].includes(zone)
    ) {
      window.alert('Sistema de referencia incompatible.')
      return
    }

    if (grid.claims.length === 0) {
      window.alert('No existen pertenencias generadas.')
      return
    }

    const groupName =
      grid.claims[0].name.replace(/\s+\d+$/, '').trim()

    const accepted = window.confirm(
      `Se creara un NUEVO proyecto de explotacion.\n\n` +
      `Grupo: ${groupName}\n` +
      `Pertenencias: ${grid.count}\n` +
      `Superficie: ${grid.totalHectares} ha\n` +
      `Datum: ${datum}\n` +
      `Huso: ${zone}\n\n` +
      `Confirme que las coordenadas corresponden a este CRS.\n` +
      `El proyecto actual y sus capas seran reemplazados.\n` +
      `Guarde previamente cualquier trabajo existente.\n\n` +
      `Continuar?`
    )

    if (!accepted) return

    const base = createProject()

    const generated: MiningProject = {
      ...base,

      updatedAt: new Date().toISOString(),

      metadata: {
        ...base.metadata,
        name: groupName,
        concessionType: 'exploitation',
        declaredHectares: grid.totalHectares,
      },

      crs: {
        datum: datum as MiningProject['crs']['datum'],
        zone: zone as MiningProject['crs']['zone'],
      },

      geometry: {
        perimeter: grid.perimeter,
        points: [],
        claims: grid.claims,
      },

      notes:
        'Grupo generado mediante AMA Claims Engine. ' +
        'Geometria preliminar pendiente de revision tecnica y juridica.',
    }

    openProject(generated)

    setConcessionMode(
      grid.count === 1
        ? 'exploitation-single'
        : 'exploitation-group'
    )
  }

  function buildProject(): MiningProject {
    if (!result) {
      throw new Error(
        'El perimetro requiere correccion.'
      )
    }

    if (!name.trim()) {
      throw new Error(
        'Debe indicar un nombre de proyecto.'
      )
    }

    const base = project ?? createProject()

    if (
      !['PSAD56', 'WGS84', 'SAD69'].includes(datum) ||
      !['18S', '19S'].includes(zone)
    ) {
      throw new Error(
        'Sistema de referencia incompatible.'
      )
    }

    if (
      project &&
      (
        project.crs.datum !== datum ||
        project.crs.zone !== zone
      ) &&
      (
        specialPoints.length > 0 ||
        project.geometry.claims.length > 0
      )
    ) {
      throw new Error(
        'No se puede modificar el CRS de capas existentes sin transformar sus coordenadas.'
      )
    }

    return {
      ...base,

      updatedAt: new Date().toISOString(),

      classification: {
        ...(
          base.classification?.mode === concessionMode
            ? base.classification
            : createClassification()
        ),
        mode: concessionMode,
      },

      metadata: {
        ...base.metadata,
        name: name.trim(),

        concessionType:
          concessionMode === 'exploration'
            ? 'exploration'
            : concessionMode === 'unknown'
              ? base.metadata.concessionType
              : 'exploitation',
      },

      crs: {
        datum: datum as MiningProject['crs']['datum'],
        zone: zone as MiningProject['crs']['zone'],
      },

      geometry: {
        ...base.geometry,

        perimeter: result.vertices.map(point => ({
          ...point,
        })),

        points: specialPoints.map(point => ({
          ...point,
        })),
      },
    }
  }

  function exportCSV() {
    if (!result) return

    const quote = (value: string) =>
      '"' + value.replace(/"/g, '""') + '"'

    const lines = [
      'VERTICE;ESTE;NORTE;DATUM;HUSO',
      ...result.vertices.map(p => [
        quote(p.name),
        p.east,
        p.north,
        datum,
        zone,
      ].join(';')),
    ]

    const blob = new Blob(
      ['\uFEFF' + lines.join('\r\n')],
      { type: 'text/csv;charset=utf-8' }
    )

    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download =
      (name.replace(/[^a-zA-Z0-9_-]+/g, '_') ||
      'poligono') + '.csv'

    a.click()

    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <main className="min-h-screen bg-[#080808] text-white">
      <div className="max-w-[1600px] mx-auto p-5 md:p-8">

        <Link
          href="/tools/plan-studio"
          className="text-sm text-[#D4A017]"
        >
          Volver a Plan Studio
        </Link>

        <p className="mt-8 text-xs tracking-[4px] text-[#D4A017]">
          PROJECT ATLAS / POLYGON ENGINE
        </p>

        <h1 className="mt-3 text-4xl md:text-5xl font-black">
          Polygon <span className="text-[#D4A017]">Studio.</span>
        </h1>

        <p className="mt-3 text-zinc-400">
          Editor de perímetros mineros y geometrías escalonadas.
        </p>

        <div className="flex flex-wrap gap-3 my-6">
          <button className={buttonClass} onClick={loadRectangle}>
            Ejemplo PVARAS 1
          </button>

          <button className={buttonClass} onClick={loadStaircase}>
            Ejemplo serrucho
          </button>

          <button
            className={buttonClass}
            onClick={() => {
              if (!confirmReplacement()) return
              clearLayers()
              setName('Nuevo proyecto')
              setRows([
                { name: 'V1', east: '', north: '' },
                { name: 'V2', east: '', north: '' },
                { name: 'V3', east: '', north: '' },
              ])
            }}
          >
            Nuevo polígono
          </button>

          <button
            className={buttonClass}
            disabled={!result}
            onClick={exportCSV}
          >
            Exportar CSV
          </button>
        </div>

        <ProjectManager
          name={name}
          canSave={Boolean(result) && Boolean(name.trim())}
          onNew={newProject}
          onOpen={openProject}
          onSave={buildProject}
          onSaved={setProject}
        />

        <SHPImport onImport={openProject} />

        <SmartImport
          onImport={(vertices, importedDatum, importedZone) => {
            if (specialPoints.length > 0) {
              if (!window.confirm(
                'La importacion eliminara los puntos especiales actuales. Continuar?'
              )) return
            }

            clearLayers()
            setRows(vertices)
            setDatum(importedDatum)
            setZone(importedZone)
            setName('Proyecto importado')
          }}
        />

        <LayerManager
          key={layerRevision}
          points={specialPoints}
          onChange={setSpecialPoints}
          visibleKinds={visibleKinds}
          onVisibilityChange={setVisibleKinds}
        />

        <ClaimsManager
          onApply={applyClaimGrid}
        />

        <IrregularClaimsManager
          onApply={applyClaimGrid}
        />

        <RegulatoryPanel
          vertices={result?.vertices ?? points}
          claims={project?.geometry.claims ?? []}
          mode={concessionMode}
          onModeChange={setConcessionMode}
        />

        <GeoMap
          canDisplay={Boolean(result) && Boolean(name.trim())}
          getProject={buildProject}
        />

        <SHPStudio
          canExport={Boolean(result) && Boolean(name.trim())}
          getProject={buildProject}
        />

        <div className="grid xl:grid-cols-[480px_minmax(0,1fr)] gap-6">

          <aside className="rounded-2xl border border-zinc-800 bg-[#121212] p-5">

            <label className="block text-sm text-zinc-400 mb-2">
              Nombre del proyecto
            </label>

            <input
              className={inputClass}
              value={name}
              onChange={e => setName(e.target.value)}
            />

            <div className="grid grid-cols-2 gap-3 mt-4">
              <label className="text-sm text-zinc-400">
                Datum
                <select
                  className={inputClass}
                  value={datum}
                  onChange={e => {
                    if (!window.confirm(
                      'Cambiar el datum solo modifica su identificacion. No transforma las coordenadas. Continuar?'
                    )) return
                    if (
                      specialPoints.length > 0 ||
                      (project?.geometry.claims.length ?? 0) > 0
                    ) {
                      window.alert(
                        'No se puede cambiar el datum mientras existan capas especiales o pertenencias.'
                      )
                      return
                    }

                    setDatum(e.target.value)
                  }}
                >
                  <option>PSAD56</option>
                  <option>WGS84</option>
                  <option>SAD69</option>
                </select>
              </label>

              <label className="text-sm text-zinc-400">
                Huso
                <select
                  className={inputClass}
                  value={zone}
                  onChange={e => {
                    if (!window.confirm(
                      'Cambiar el huso solo modifica su identificacion. No transforma las coordenadas. Continuar?'
                    )) return
                    if (
                      specialPoints.length > 0 ||
                      (project?.geometry.claims.length ?? 0) > 0
                    ) {
                      window.alert(
                        'No se puede cambiar el huso mientras existan capas especiales o pertenencias.'
                      )
                      return
                    }

                    setZone(e.target.value)
                  }}
                >
                  <option>18S</option>
                  <option>19S</option>
                </select>
              </label>
            </div>

            <h2 className="text-[#D4A017] font-bold mt-8 mb-4">
              Vértices perimetrales
            </h2>

            <p className="text-xs text-zinc-400 mb-4">
              Ingresa los vértices en orden perimetral.
              El cierre se realiza automáticamente.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="text-zinc-400">
                  <tr>
                    <th className="text-left pb-3">Punto</th>
                    <th className="text-left pb-3">Este</th>
                    <th className="text-left pb-3">Norte</th>
                    <th className="pb-3">Orden</th>
                  </tr>
                </thead>

                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i}>
                      <td className="p-1 w-[65px]">
                        <input
                          className={inputClass}
                          value={row.name}
                          onChange={e => update(i, 'name', e.target.value)}
                        />
                      </td>

                      <td className="p-1">
                        <input
                          className={inputClass}
                          type="number"
                          step="any"
                          value={row.east}
                          onChange={e => update(i, 'east', e.target.value)}
                        />
                      </td>

                      <td className="p-1">
                        <input
                          className={inputClass}
                          type="number"
                          step="any"
                          value={row.north}
                          onChange={e => update(i, 'north', e.target.value)}
                        />
                      </td>

                      <td className="p-1">
                        <div className="flex gap-2">
                          <button
                            title="Subir vertice"
                            disabled={i === 0}
                            onClick={() => moveVertex(i, -1)}
                            className="text-zinc-400 disabled:opacity-30"
                          >
                            ↑
                          </button>

                          <button
                            title="Bajar vertice"
                            disabled={i === rows.length - 1}
                            onClick={() => moveVertex(i, 1)}
                            className="text-zinc-400 disabled:opacity-30"
                          >
                            ↓
                          </button>

                          <button
                            title="Eliminar vertice"
                            onClick={() => setRows(old =>
                              old.filter((_, j) => i !== j)
                            )}
                            className="text-red-400"
                          >
                            ×
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              onClick={addVertex}
              className="mt-5 w-full rounded-lg border border-[#D4A017] p-3 text-[#D4A017]"
            >
              + Añadir vértice
            </button>

            <p className="mt-5 text-xs text-zinc-500">
              Datum y huso identifican el sistema ingresado.
              No transforman las coordenadas.
            </p>

          </aside>

          <section className="min-w-0 space-y-5">

            <div className="rounded-2xl border border-zinc-800 bg-[#0B111A] overflow-hidden">

              <div className="p-4 flex flex-wrap justify-between gap-3 border-b border-slate-700">
                <span className="font-bold">{name}</span>

                <span className="text-xs text-zinc-400">
                  {datum} / UTM {zone}
                </span>
              </div>

              <svg
                viewBox="0 0 800 480"
                className="w-full h-auto"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <pattern
                    id="polygon-grid"
                    width="25"
                    height="25"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M25 0H0V25"
                      fill="none"
                      stroke="#253747"
                      strokeWidth=".6"
                    />
                  </pattern>
                </defs>

                <rect
                  width="800"
                  height="480"
                  fill="url(#polygon-grid)"
                />

                {drawable.length >= 3 && (
                  <polygon
                    points={drawable.map(p =>
                      `${px(p.east)},${py(p.north)}`
                    ).join(' ')}
                    fill={validation.valid ? '#D4A017' : '#EF4444'}
                    fillOpacity=".10"
                    stroke={validation.valid ? '#D4A017' : '#EF4444'}
                    strokeWidth="2"
                  />
                )}

                {visibleSpecialPoints.map(point => (
                  <g key={point.id}>

                    <title>
                      {point.name} / {LAYER_CONFIG[point.kind].label}
                      {' - E: '}{point.east}
                      {' / N: '}{point.north}
                    </title>

                    <circle
                      cx={px(point.east)}
                      cy={py(point.north)}
                      r="6"
                      fill={LAYER_CONFIG[point.kind].color}
                      stroke="#080808"
                      strokeWidth="1.5"
                    />

                    <text
                      x={px(point.east) + 10}
                      y={py(point.north) - 10}
                      fill={LAYER_CONFIG[point.kind].color}
                      fontSize="12"
                    >
                      {point.name}
                    </text>

                  </g>
                ))}

                {drawable.map((p, i) => (
                  <g key={i}>
                    <circle
                      cx={px(p.east)}
                      cy={py(p.north)}
                      r="4"
                      fill="#D4A017"
                    />

                    <text
                      x={px(p.east) + 9}
                      y={py(p.north) - 9}
                      fill="white"
                      fontSize="13"
                    >
                      {p.name}
                    </text>
                  </g>
                ))}

                <path
                  d="M755 70V25L745 42M755 25L765 42"
                  fill="none"
                  stroke="white"
                  strokeWidth="1.5"
                />

                <text
                  x="755"
                  y="17"
                  textAnchor="middle"
                  fill="white"
                  fontSize="12"
                >
                  N UTM
                </text>

                <text
                  x="400"
                  y="460"
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize="11"
                >
                  Vista esquemática - Sin escala oficial
                </text>
              </svg>

            </div>

            <div className={
              validation.valid
                ? 'rounded-xl border border-green-900 bg-green-950/20 p-4'
                : 'rounded-xl border border-red-900 bg-red-950/20 p-4'
            }>
              <h2 className="font-bold">
                {validation.valid
                  ? 'Validación geométrica preliminar correcta'
                  : 'Geometría requiere corrección'}
              </h2>

              {validation.errors.map(error => (
                <p key={error} className="text-sm text-red-300 mt-2">
                  {error}
                </p>
              ))}

              {validation.warnings.map(warning => (
                <p key={warning} className="text-sm text-amber-300 mt-2">
                  {warning}
                </p>
              ))}
            </div>

            {result && (
              <>
                <div className="grid sm:grid-cols-3 gap-3">
                  {[
                    ['Superficie', fmt(result.hectares) + ' ha'],
                    ['Perímetro', fmt(result.perimeter) + ' m'],
                    ['Vértices', String(result.vertices.length)],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-zinc-800 bg-[#121212] p-5"
                    >
                      <p className="text-xs text-zinc-400">{label}</p>

                      <p className="text-2xl font-bold text-[#D4A017] mt-2">
                        {value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-zinc-800 bg-[#121212] p-5 overflow-x-auto">

                  <h2 className="font-bold mb-5">
                    Cuadro de distancias y azimuts
                  </h2>

                  <table className="w-full text-sm">
                    <thead className="text-zinc-400">
                      <tr>
                        <th className="text-left pb-3">Tramo</th>
                        <th className="text-right pb-3">Distancia</th>
                        <th className="text-right pb-3">Azimut UTM</th>
                      </tr>
                    </thead>

                    <tbody>
                      {result.sides.map((side, i) => (
                        <tr key={i} className="border-t border-zinc-800">
                          <td className="py-3">
                            {side.from} - {side.to}
                          </td>

                          <td className="text-right">
                            {fmt(side.distance)} m
                          </td>

                          <td className="text-right">
                            {fmt(side.azimuth, 4)} g
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            <p className="text-xs text-zinc-500">
              Herramienta experimental. Validación geométrica plana.
              No constituye certificación de cabida, cumplimiento
              normativo ni aceptación por SERNAGEOMIN.
            </p>

          </section>
        </div>
      </div>
    </main>
  )
}