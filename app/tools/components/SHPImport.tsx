'use client'

import { useState } from 'react'

import {
  FileArchive,
  Upload,
  Layers,
  CheckCircle,
} from 'lucide-react'

import {
  readSHPZip,
} from '../lib/shp-import/zip-reader'

import type {
  ImportedLayer,
} from '../lib/shp-import/zip-reader'

import {
  perimeterCandidates,
  rebuildProject,
} from '../lib/shp-import/project-rebuilder'

import type {
  RebuildResult,
} from '../lib/shp-import/project-rebuilder'

import type {
  MiningProject,
} from '../lib/project-engine'

type Props = {
  onImport: (project: MiningProject) => void
}

export default function SHPImport({
  onImport,
}: Props) {

  const [open, setOpen] =
    useState(false)

  const [busy, setBusy] =
    useState(false)

  const [error, setError] =
    useState('')

  const [filename, setFilename] =
    useState('')

  const [name, setName] =
    useState('')

  const [layers, setLayers] =
    useState<ImportedLayer[]>([])

  const [perimeter, setPerimeter] =
    useState('')

  const [datum, setDatum] =
    useState('')

  const [zone, setZone] =
    useState('')

  const [confirmed, setConfirmed] =
    useState(false)

  const [preview, setPreview] =
    useState<RebuildResult | null>(null)

  function invalidate() {
    setPreview(null)
    setConfirmed(false)
    setError('')
  }

  async function loadFile(file: File) {

    setBusy(true)
    setLayers([])
    setPerimeter('')
    setDatum('')
    setZone('')
    invalidate()

    try {

      const imported =
        await readSHPZip(file)

      setFilename(file.name)

      setName(
        file.name
          .replace(/\.zip$/i, '')
          .replace(/_SHP$/i, '')
          .replace(/_/g, ' ')
      )

      setLayers(imported)

      const candidates =
        perimeterCandidates(imported)

      const preferred =
        candidates.find(layer =>
          /perimetro|perimeter/i.test(
            layer.name
          )
        ) ||
        (
          candidates.length === 1
            ? candidates[0]
            : undefined
        )

      if (preferred) {

        setPerimeter(preferred.path)

        if (preferred.detectedCRS) {
          setDatum(
            preferred.detectedCRS.crs.datum
          )

          setZone(
            preferred.detectedCRS.crs.zone
          )
        }
      }

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible leer el ZIP.'
      )

    } finally {
      setBusy(false)
    }
  }

  function prepare() {

    setError('')
    setPreview(null)
    setConfirmed(false)

    try {

      if (
        !['PSAD56', 'WGS84', 'SAD69']
          .includes(datum) ||
        !['18S', '19S'].includes(zone)
      ) {
        throw new Error(
          'Confirme datum y huso.'
        )
      }

      const result = rebuildProject(
        layers,
        perimeter,
        name,
        {
          datum:
            datum as MiningProject['crs']['datum'],
          zone:
            zone as MiningProject['crs']['zone'],
        },
        filename
      )

      setPreview(result)

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'Error de reconstruccion.'
      )
    }
  }

  function apply() {

    if (!preview || !confirmed) return

    if (
      !window.confirm(
        'El proyecto importado reemplazara el proyecto activo. Guarde previamente sus cambios.'
      )
    ) {
      return
    }

    onImport(preview.project)

    setOpen(false)
    setPreview(null)
    setConfirmed(false)
  }

  const inputClass =
    'w-full rounded-lg border border-zinc-700 bg-black p-3 text-white'

  const candidates =
    perimeterCandidates(layers)

  return (
    <section className="my-6 rounded-2xl border border-[#D4A017]/40 bg-[#121212] p-5">

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div className="flex items-center gap-4">

          <FileArchive
            size={36}
            className="text-[#D4A017]"
          />

          <div>
            <p className="text-xs tracking-[3px] text-[#D4A017]">
              AMA / GEOSPATIAL DATA RECOVERY
            </p>

            <h2 className="mt-2 text-2xl font-black">
              AMA SHP Import
            </h2>

            <p className="text-sm text-zinc-400">
              Recuperacion de proyectos Shapefile.
            </p>
          </div>

        </div>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="rounded-lg bg-[#D4A017] px-5 py-3 font-bold text-black"
        >
          {open ? 'Cerrar' : 'Importar SHP'}
        </button>

      </div>

      {open && (
        <div className="mt-6 space-y-5">

          <label className="flex cursor-pointer flex-col items-center gap-3 rounded-xl border border-dashed border-[#D4A017]/50 p-6">

            <Upload
              size={30}
              className="text-[#D4A017]"
            />

            <span className="font-bold">
              {busy
                ? 'Analizando archivo...'
                : 'Seleccionar paquete ZIP'}
            </span>

            <span className="text-xs text-zinc-400">
              SHP / SHX / DBF / PRJ / CPG
            </span>

            <input
              type="file"
              accept=".zip"
              disabled={busy}
              className="hidden"
              onChange={event => {

                const file =
                  event.target.files?.[0]

                event.target.value = ''

                if (file) void loadFile(file)
              }}
            />

          </label>

          {layers.length > 0 && (
            <>

              <p className="font-bold text-[#D4A017]">
                {filename}
              </p>

              <div className="grid gap-3 md:grid-cols-2">

                {layers.map(layer => (
                  <div
                    key={layer.path}
                    className="rounded-xl border border-zinc-800 bg-black p-4"
                  >

                    <div className="flex items-center gap-3">

                      <Layers
                        size={20}
                        className="text-[#D4A017]"
                      />

                      <strong>
                        {layer.name}
                      </strong>

                    </div>

                    <p className="mt-2 text-xs text-zinc-400">
                      {layer.geometry.shapeType === 5
                        ? 'POLYGON'
                        : 'POINT'}
                      {' / '}
                      {layer.geometry.features.length}
                      {' registros'}
                    </p>

                    <p className="mt-2 text-xs text-zinc-400">
                      {layer.detectedCRS
                        ? `EPSG:${layer.detectedCRS.epsg}`
                        : 'CRS no identificado'}
                    </p>

                    <p className="mt-2 text-xs text-zinc-400">
                      DBF: {layer.attributes
                        ? 'Leido'
                        : 'Ausente'}
                      {' / SHX: '}
                      {layer.shxValidated
                        ? 'Validado'
                        : 'No validado'}
                    </p>

                    {layer.warnings.map(
                      (warning, index) => (
                        <p
                          key={index}
                          className="mt-2 text-xs text-amber-300"
                        >
                          {warning}
                        </p>
                      )
                    )}

                  </div>
                ))}

              </div>

              <div className="grid gap-4 md:grid-cols-2">

                <label className="space-y-2">
                  <span className="text-sm font-bold">
                    Nombre del proyecto
                  </span>

                  <input
                    value={name}
                    className={inputClass}
                    onChange={event => {
                      setName(event.target.value)
                      invalidate()
                    }}
                  />
                </label>

                <label className="space-y-2">
                  <span className="text-sm font-bold">
                    Capa de perimetro
                  </span>

                  <select
                    value={perimeter}
                    className={inputClass}
                    onChange={event => {

                      const path =
                        event.target.value

                      setPerimeter(path)

                      const selected =
                        layers.find(
                          layer => layer.path === path
                        )

                      setDatum(
                        selected?.detectedCRS?.crs.datum
                          || ''
                      )

                      setZone(
                        selected?.detectedCRS?.crs.zone
                          || ''
                      )

                      invalidate()
                    }}
                  >

                    <option value="">
                      Seleccionar
                    </option>

                    {candidates.map(layer => (
                      <option
                        key={layer.path}
                        value={layer.path}
                      >
                        {layer.path}
                      </option>
                    ))}

                  </select>
                </label>

                <label className="space-y-2">

                  <span className="text-sm font-bold">
                    Datum original
                  </span>

                  <select
                    value={datum}
                    className={inputClass}
                    onChange={event => {
                      setDatum(event.target.value)
                      invalidate()
                    }}
                  >
                    <option value="">
                      Seleccionar
                    </option>
                    <option>PSAD56</option>
                    <option>WGS84</option>
                    <option>SAD69</option>
                  </select>

                </label>

                <label className="space-y-2">

                  <span className="text-sm font-bold">
                    Huso original
                  </span>

                  <select
                    value={zone}
                    className={inputClass}
                    onChange={event => {
                      setZone(event.target.value)
                      invalidate()
                    }}
                  >
                    <option value="">
                      Seleccionar
                    </option>
                    <option>18S</option>
                    <option>19S</option>
                  </select>

                </label>

              </div>

              <button
                type="button"
                onClick={prepare}
                disabled={
                  busy ||
                  !perimeter ||
                  !datum ||
                  !zone ||
                  !name.trim()
                }
                className="w-full rounded-lg border border-[#D4A017] p-3 font-bold text-[#D4A017] disabled:opacity-30"
              >
                Analizar y reconstruir
              </button>

            </>
          )}

          {preview && (
            <div className="space-y-4 rounded-xl border border-[#D4A017]/40 bg-black p-5">

              <div className="flex items-center gap-3">

                <CheckCircle
                  className="text-green-400"
                />

                <h3 className="font-bold">
                  Proyecto reconstruido
                </h3>

              </div>

              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">

                {[
                  [
                    'Superficie',
                    `${preview.hectares.toFixed(4)} ha`,
                  ],
                  [
                    'Perimetro',
                    `${preview.perimeter.toFixed(3)} m`,
                  ],
                  [
                    'Vertices',
                    preview.vertices,
                  ],
                  [
                    'Puntos especiales',
                    preview.specialPoints,
                  ],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-xs text-zinc-400">
                      {label}
                    </p>
                    <p className="mt-2 text-xl font-bold text-[#D4A017]">
                      {value}
                    </p>
                  </div>
                ))}

              </div>

              <div className="max-h-64 overflow-auto">

                <table className="w-full text-left text-sm">

                  <thead>
                    <tr className="text-zinc-400">
                      <th>Vertice</th>
                      <th>Este</th>
                      <th>Norte</th>
                    </tr>
                  </thead>

                  <tbody>

                    {preview.project.geometry.perimeter.map(
                      (point, index) => (
                        <tr
                          key={index}
                          className="border-t border-zinc-800"
                        >
                          <td className="py-2">
                            {point.name}
                          </td>
                          <td>{point.east}</td>
                          <td>{point.north}</td>
                        </tr>
                      )
                    )}

                  </tbody>

                </table>

              </div>

              {preview.warnings.map(
                (warning, index) => (
                  <p
                    key={index}
                    className="text-xs text-amber-300"
                  >
                    {warning}
                  </p>
                )
              )}

              <label className="flex items-start gap-3 text-sm text-zinc-300">

                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={event =>
                    setConfirmed(
                      event.target.checked
                    )
                  }
                />

                Confirmo el sistema de referencia,
                el perimetro seleccionado y las
                advertencias de importacion.

              </label>

              <button
                type="button"
                disabled={!confirmed}
                onClick={apply}
                className="w-full rounded-lg bg-[#D4A017] p-4 font-bold text-black disabled:opacity-30"
              >
                Abrir en Polygon Studio
              </button>

            </div>
          )}

          {error && (
            <p className="rounded-lg border border-red-900 p-4 text-sm text-red-300">
              {error}
            </p>
          )}

        </div>
      )}

    </section>
  )
}