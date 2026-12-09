'use client'

import { useMemo, useState } from 'react'
import MiningIntelligence from './MiningIntelligence'
import {
  classifyPoint,
  pointLabels,
  detectMiningMetadata,
} from '../lib/smart-import/mining-intelligence'

import {
  readDocument,
  textToRows,
  detectColumns,
  parseCoordinate,
} from '../lib/smart-import'

import type {
  DocumentTable,
  ImportedVertex,
} from '../lib/smart-import'

import { validatePolygon } from '../lib/geo-engine/validation'
import { analyzePolygon } from '../lib/geo-engine/polygon'
import type { ProjectPoint, MiningProject } from '../lib/project-engine'
import type { ConcessionMode } from '../lib/regulatory-engine'

export type SmartImportData = {
  vertices: ImportedVertex[]
  points: ProjectPoint[]
  datum: MiningProject['crs']['datum']
  zone: MiningProject['crs']['zone']
  name: string
  mode: ConcessionMode
  source: string
  declaredHectares: number | null
}

type Props = {
  onImport: (data: SmartImportData) => boolean
}

type Convention = 'auto' | 'cl' | 'international'

const field =
  'w-full rounded-lg border border-zinc-700 bg-[#080808] px-3 py-3 text-base text-white'

const button =
  'rounded-lg bg-[#D4A017] px-5 py-3 font-bold text-black disabled:opacity-30'

export default function SmartImport({ onImport }: Props) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [source, setSource] = useState('')
  const [projectName, setProjectName] = useState('')
  const [mode, setMode] = useState<ConcessionMode>('unknown')
  const [tables, setTables] = useState<DocumentTable[]>([])
  const [selected, setSelected] = useState(0)
  const [paste, setPaste] = useState('')

  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(0)

  const [east, setEast] = useState(1)
  const [north, setNorth] = useState(2)
  const [name, setName] = useState(0)

  const [datum, setDatum] = useState('')
  const [zone, setZone] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [excludedRows, setExcludedRows] = useState<number[]>([])

  const [convention, setConvention] =
    useState<Convention>('auto')

  const rows = tables[selected]?.rows ?? []

  const columns = rows.reduce(
    (max, row) => Math.max(max, row.length),
    0
  )

  function selectTable(
    collection: DocumentTable[],
    index: number
  ) {
    const table = collection[index]
    if (!table) return

    const detected = detectColumns(table.rows)

    setSelected(index)
    setExcludedRows([])
    setStart(detected.start)
    setEnd(table.rows.length)
    setEast(detected.east)
    setNorth(detected.north)
    setName(detected.name)
    setConfirmed(false)
  }

  function loadTables(collection: DocumentTable[]) {
    if (!collection.length) {
      throw new Error('No se encontraron datos.')
    }

    setTables(collection)
    const metadata = detectMiningMetadata(collection)
    setDatum(metadata.datum ?? '')
    setZone(metadata.zone ?? '')
    setMode(metadata.concessionType === 'Exploracion' ? 'exploration' : 'unknown')
    setConvention('auto')

    selectTable(collection, 0)
  }

  async function loadFile(file: File) {
    if (busy) return

    setBusy(true)
    setError('')
    setTables([])
    setConfirmed(false)
    setSource(file.name)
    setProjectName(file.name.replace(/\.[^.]+$/, ''))

    try {
      loadTables(await readDocument(file))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible leer el documento.'
      )
    } finally {
      setBusy(false)
    }
  }

  const preview = useMemo(() => {
    return rows.slice(start, end).map((row, i) => {
      const e = parseCoordinate(
        row[east] ?? '',
        convention
      )

      const n = parseCoordinate(
        row[north] ?? '',
        convention
      )

      return {
        sourceRow: start + i + 1,

        name:
          name >= 0
            ? row[name]?.trim() || `V${i + 1}`
            : `V${i + 1}`,

        east: Number.isFinite(e) ? String(e) : '',
        north: Number.isFinite(n) ? String(n) : '',

        valid:
          Number.isFinite(e) &&
          Number.isFinite(n) &&
          e >= 100000 &&
          e <= 900000 &&
          n >= 0 &&
          n <= 10000000,
      }
    })
  }, [rows, start, end, east, north, name, convention])

  const selectedPoints = preview.filter(
    p => !excludedRows.includes(p.sourceRow)
  )

  const validCount = selectedPoints.filter(p => p.valid).length

  const vertices = selectedPoints.filter(p => ['vertex', 'unknown'].includes(classifyPoint(p.name)))
  const special = selectedPoints.filter(p => !['vertex', 'unknown'].includes(classifyPoint(p.name)))
  const geometry = vertices.map(p => ({ name: p.name, east: Number(p.east), north: Number(p.north) }))
  const validation = validatePolygon(geometry)
  const metrics = validation.valid && vertices.every(p => p.valid) ? analyzePolygon(geometry) : null
  const metadata = detectMiningMetadata(tables)
  const missing = [
    !projectName.trim() && 'Indique el nombre del proyecto.',
    mode === 'unknown' && 'Seleccione el tipo de concesión.',
    (!datum || !zone) && 'Seleccione datum y huso.',
    !metrics && 'Revise los vértices perimetrales en ajustes avanzados.',
    validCount !== selectedPoints.length && 'Hay filas seleccionadas con coordenadas inválidas.',
    !confirmed && 'Confirme los datos antes de generar.',
  ].filter(Boolean)

  const canImport =
    !busy &&
    confirmed &&
    Boolean(datum) &&
    Boolean(zone) &&
    east !== north &&
    name !== east &&
    name !== north &&
    start >= 0 &&
    end <= rows.length &&
    end > start &&
    vertices.length >= 3 &&
    Boolean(metrics) && Boolean(projectName.trim()) && mode !== 'unknown' &&
    validCount === selectedPoints.length

  function applyImport() {
    if (!canImport) return

    const accepted = onImport({
      vertices: vertices.map(({ name, east, north }) => ({ name, east, north })),
      points: special.map(p => ({
        id: crypto.randomUUID(), name: p.name, east: Number(p.east), north: Number(p.north),
        kind: classifyPoint(p.name) as ProjectPoint['kind'], description: 'Importado desde ' + source,
      })),
      datum: datum as MiningProject['crs']['datum'],
      zone: zone as MiningProject['crs']['zone'],
      name: projectName.trim(), mode, source, declaredHectares: metadata.declaredHectares,
    })
    if (!accepted) return

    setConfirmed(false)
    setOpen(false)
  }

  return (
    <section className="my-6 rounded-2xl border border-[#D4A017]/40 bg-[#121212] p-5">

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <p className="text-xs tracking-[3px] text-[#D4A017]">
            AMA / DOCUMENT ENGINE
          </p>

          <h2 className="mt-2 text-2xl font-black">
            Smart Import
          </h2>

          <p className="mt-2 text-sm text-zinc-400">
            Importa coordenadas desde documentos técnicos.
          </p>
        </div>

        <button
          className={button}
          onClick={() => setOpen(v => !v)}
        >
          {open ? 'Cerrar importador' : 'Importar coordenadas'}
        </button>

      </div>

      {open && (
        <div className="mt-6 space-y-5">

          <label
            className="block cursor-pointer rounded-xl border border-dashed border-zinc-600 p-8 text-center hover:border-[#D4A017]"
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault()

              const file = e.dataTransfer.files[0]

              if (file && !busy) {
                void loadFile(file)
              }
            }}
          >
            <span className="block text-xl font-bold text-[#D4A017]">
              Arrastra tu documento aquí
            </span>

            <span className="mt-2 block text-sm text-zinc-400">
              CSV / XLSX / XLS / DOCX / PDF / TXT
            </span>

            <input
              type="file"
              accept=".csv,.xlsx,.xls,.docx,.pdf,.txt"
              className="mt-5 max-w-full text-sm"
              disabled={busy}
              onChange={e => {
                const file = e.target.files?.[0]

                if (file) void loadFile(file)

                e.target.value = ''
              }}
            />
          </label>

          <details className="rounded-xl border border-zinc-700 p-4">
            <summary className="cursor-pointer text-[#D4A017]">
              Pegar coordenadas directamente
            </summary>

            <textarea
              className={`${field} mt-4 min-h-32`}
              value={paste}
              onChange={e => setPaste(e.target.value)}
              placeholder={'VERTICE;ESTE;NORTE\nL1;668615;5425400'}
            />

            <button
              className={`${button} mt-3`}
              disabled={busy || !paste.trim()}
              onClick={() => {
                setError('')
                setSource('Texto pegado')
                setProjectName('')

                loadTables([{
                  name: 'Texto pegado',
                  rows: textToRows(paste),
                }])
              }}
            >
              Analizar texto
            </button>
          </details>

          {busy && (
            <p className="animate-pulse text-[#D4A017]">
              Procesando documento...
            </p>
          )}

          {error && (
            <p className="rounded-lg border border-red-800 p-4 text-red-300">
              {error}
            </p>
          )}

          {tables.length > 0 && (
            <div className="space-y-5">

              <p className="text-sm text-zinc-400">
                Documento: {source}
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <label>Nombre del proyecto<input className={field} value={projectName} onChange={e => { setProjectName(e.target.value); setConfirmed(false) }} /></label>
                <label>Tipo de concesión<select className={field} value={mode} onChange={e => { setMode(e.target.value as ConcessionMode); setConfirmed(false) }}>
                  <option value="unknown">Seleccione el tipo</option><option value="exploration">Exploración</option><option value="exploitation-single">Explotación individual</option><option value="exploitation-group">Grupo de explotación</option>
                </select></label>
              </div>
              <div className="rounded-xl border border-zinc-700 p-4 text-base">
                <p>{vertices.length} vértices perimetrales · {special.length} puntos especiales</p>
                {metrics && <p className="mt-2 text-[#D4A017]">{metrics.hectares.toLocaleString('es-CL')} ha · {metrics.perimeter.toLocaleString('es-CL')} m de perímetro</p>}
                {metadata.warnings.map(w => <p key={w} className="mt-2 text-amber-300">{w}</p>)}
                {mode === 'exploitation-group' && <p className="mt-2 text-amber-300">Las pertenencias interiores deben completarse antes de exportar Shapefiles.</p>}
              </div>
              <details className="rounded-xl border border-zinc-700 p-4 space-y-4">
              <summary className="cursor-pointer text-lg text-[#D4A017]">Ajustes avanzados de lectura</summary>
              <label className="block text-sm">
                Hoja, tabla o página

                <select
                  className={field}
                  value={selected}
                  onChange={e =>
                    selectTable(tables, Number(e.target.value))
                  }
                >
                  {tables.map((table, i) => (
                    <option key={i} value={i}>
                      {table.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="max-h-60 overflow-auto rounded-xl border border-zinc-700">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-[#222222]">
                    <tr>
                      <th className="p-2">Fila</th>

                      {Array.from({ length: columns }, (_, i) => (
                        <th key={i} className="p-2">
                          Col. {i + 1}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {rows.map((row, i) => (
                      <tr key={i} className="border-t border-zinc-800">
                        <td className="p-2 text-[#D4A017]">
                          {i + 1}
                        </td>

                        {Array.from({ length: columns }, (_, j) => (
                          <td key={j} className="whitespace-nowrap p-2">
                            {row[j] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <MiningIntelligence
  tables={tables}
  points={preview.filter(point => point.valid)}
  onUseMetadata={(suggestedDatum, suggestedZone) => {
    if (suggestedDatum) setDatum(suggestedDatum)
    if (suggestedZone) setZone(suggestedZone)
    setConfirmed(false)
  }}
/>

<h3 className="font-bold text-[#D4A017]">
  Configurar coordenadas
</h3>

              <div className="grid gap-3 sm:grid-cols-3">

                {[
                  { label: 'Vertice', value: name, setter: setName },
                  { label: 'Este UTM', value: east, setter: setEast },
                  { label: 'Norte UTM', value: north, setter: setNorth },
                ].map((item, i) => (
                  <label key={item.label} className="text-sm">
                    {item.label}

                    <select
                      className={field}
                      value={item.value}
                      onChange={e => {
                        item.setter(Number(e.target.value))
                        setConfirmed(false)
                      }}
                    >
                      {i === 0 && (
                        <option value={-1}>
                          Numeracion automatica
                        </option>
                      )}

                      {Array.from({ length: columns }, (_, j) => (
                        <option key={j} value={j}>
                          Columna {j + 1}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}

                <label className="text-sm">
                  Primera fila

                  <input
                    className={field}
                    type="number"
                    min={1}
                    max={rows.length}
                    value={start + 1}
                    onChange={e => {
                      setStart(Math.max(0, Number(e.target.value) - 1))
                      setConfirmed(false)
                    }}
                  />
                </label>

                <label className="text-sm">
                  Ultima fila

                  <input
                    className={field}
                    type="number"
                    min={1}
                    max={rows.length}
                    value={end}
                    onChange={e => {
                      setEnd(Number(e.target.value))
                      setConfirmed(false)
                    }}
                  />
                </label>

                <label className="text-sm">
                  Formato numerico

                  <select
                    className={field}
                    value={convention}
                    onChange={e => {
                      setConvention(e.target.value as Convention)
                      setConfirmed(false)
                    }}
                  >
                    <option value="auto">Automatico</option>
                    <option value="cl">Chileno</option>
                    <option value="international">Internacional</option>
                  </select>
                </label>

              </div>

              </details>
              <div className="grid gap-3 sm:grid-cols-2">

                <label className="text-sm">
                  Datum de origen

                  <select
                    className={field}
                    value={datum}
                    onChange={e => {
                      setDatum(e.target.value)
                      setConfirmed(false)
                    }}
                  >
                    <option value="">Seleccionar datum</option>
                    <option>PSAD56</option>
                    <option>WGS84</option>
                    <option>SAD69</option>
                  </select>
                </label>

                <label className="text-sm">
                  Huso UTM confirmado

                  <select
                    className={field}
                    value={zone}
                    onChange={e => {
                      setZone(e.target.value)
                      setConfirmed(false)
                    }}
                  >
                    <option value="">Seleccionar huso</option>
                    <option>18S</option>
                    <option>19S</option>
                  </select>
                </label>

              </div>

              <h3 className="font-bold text-[#D4A017]">
                Coordenadas reconocidas
              </h3>

              <div className="max-h-80 overflow-auto rounded-xl border border-zinc-700">

                <table className="w-full text-base">

                  <thead className="sticky top-0 bg-[#222222]">
                    <tr>
                      {['Incluir', 'Fila', 'Vertice', 'Este', 'Norte', 'Tipo', 'Estado'].map(label => (
                        <th key={label} className="p-2">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {preview.map((p, i) => (
                      <tr key={i} className="border-t border-zinc-800">
                        <td className="p-2 text-center">
  <input
    type="checkbox"
    checked={!excludedRows.includes(p.sourceRow)}
    onChange={e => {
      setExcludedRows(old =>
        e.target.checked
          ? old.filter(row => row !== p.sourceRow)
          : [...old, p.sourceRow]
      )
      setConfirmed(false)
    }}
  />
</td>

<td className="p-2">{p.sourceRow}</td>
                        <td className="p-2">{p.name}</td>
                        <td className="p-2">{p.east || '-'}</td>
                        <td className="p-2">{p.north || '-'}</td>

<td className="p-2 text-[#D4A017]">
  {pointLabels[classifyPoint(p.name)]}
</td>

                        <td className={
                          p.valid
                            ? 'p-2 text-green-400'
                            : 'p-2 text-red-400'
                        }>
                          {p.valid ? 'OK' : 'Revisar'}
                        </td>
                      </tr>
                    ))}
                  </tbody>

                </table>

              </div>

              <p className="text-sm text-zinc-400">
                {validCount} de {selectedPoints.length} filas seleccionadas validas.
              </p>

              <label className="flex items-start gap-3 text-sm text-zinc-300">

                <input
                  type="checkbox"
                  className="mt-1"
                  checked={confirmed}
                  onChange={e => setConfirmed(e.target.checked)}
                />

                Confirmo el orden de los vértices, la clasificación de los puntos y el datum y huso de todas las coordenadas seleccionadas.

              </label>

              {missing.length > 0 && <div className="text-amber-300 text-base">{missing.map(message => <p key={String(message)}>{message}</p>)}</div>}
              <button
                className={`${button} w-full`}
                disabled={!canImport}
                onClick={applyImport}
              >
                Confirmar y generar proyecto
              </button>

              <p className="text-xs text-zinc-500">
                Procesamiento local. No transforma coordenadas.
                Requiere revision profesional de los datos.
              </p>

            </div>
          )}

        </div>
      )}

    </section>
  )
}
