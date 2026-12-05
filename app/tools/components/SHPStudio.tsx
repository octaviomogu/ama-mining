'use client'

import { useState } from 'react'

import {
  Globe,
  Download,
  Layers,
  FileArchive,
} from 'lucide-react'

import type {
  MiningProject,
} from '../lib/project-engine'

import {
  buildExportLayers,
} from '../lib/shp-engine/layers'

import type {
  ExportLayer,
} from '../lib/shp-engine/layers'

import {
  getCRSDefinition,
} from '../lib/shp-engine/crs'

import {
  exportProjectSHP,
} from '../lib/shp-engine/writer'

type Props = {
  canExport: boolean
  getProject: () => MiningProject
}

export default function SHPStudio({
  canExport,
  getProject,
}: Props) {

  const [project, setProject] =
    useState<MiningProject | null>(null)

  const [layers, setLayers] =
    useState<ExportLayer[]>([])

  const [selected, setSelected] =
    useState<string[]>([])

  const [busy, setBusy] = useState(false)

  const [error, setError] = useState('')

  const [message, setMessage] = useState('')

  const selectedLayers = layers.filter(
    layer => selected.includes(layer.id)
  )

  const featureCount = selectedLayers.reduce(
    (sum, layer) => sum + layer.count,
    0
  )

  function prepareExport() {
    setError('')
    setMessage('')
    setProject(null)
    setLayers([])
    setSelected([])

    try {
      const current = getProject()

      const available =
        buildExportLayers(current)

      setProject(current)
      setLayers(available)

      setSelected(
        available.map(layer => layer.id)
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible preparar el proyecto.'
      )
    }
  }

  async function downloadZIP() {
    if (!project || !selected.length) return

    setBusy(true)
    setError('')
    setMessage('')

    try {
      const current = getProject()

      const fingerprint = (
        item: MiningProject
      ) => JSON.stringify({
        metadata: item.metadata,
        crs: item.crs,
        geometry: item.geometry,
      })

      if (
        fingerprint(current) !==
        fingerprint(project)
      ) {
        throw new Error(
          'El proyecto cambio. Vuelva a preparar las capas.'
        )
      }

      const result = await exportProjectSHP(
        current,
        selected
      )

      setMessage(
        `${result.filename} preparado. ` +
        `${result.layers} capas, ` +
        `${result.features} elementos, ` +
        `${result.files} archivos. ` +
        `EPSG:${result.epsg}.`
      )

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Error al generar el ZIP.'
      )
    } finally {
      setBusy(false)
    }
  }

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
              AMA / GEOSPATIAL EXPORT ENGINE
            </p>

            <h2 className="mt-2 text-2xl font-black">
              SHP Studio
            </h2>

            <p className="mt-1 text-sm text-zinc-400">
              Exportacion ESRI Shapefile por capas.
            </p>

          </div>

        </div>

        <button
          type="button"
          disabled={!canExport || busy}
          onClick={prepareExport}
          className="rounded-lg border border-[#D4A017] px-5 py-3 font-bold text-[#D4A017] disabled:opacity-30"
        >
          Preparar capas SHP
        </button>

      </div>

      {project && (
        <div className="mt-6 space-y-5">

          <div className="grid gap-3 sm:grid-cols-3">

            <div className="rounded-xl bg-[#080808] p-4">
              <p className="text-xs text-zinc-400">
                Proyecto
              </p>
              <p className="mt-2 font-bold">
                {project.metadata.name}
              </p>
            </div>

            <div className="rounded-xl bg-[#080808] p-4">
              <p className="text-xs text-zinc-400">
                Sistema de referencia
              </p>
              <p className="mt-2 font-bold text-[#D4A017]">
                {project.crs.datum} / {project.crs.zone}
              </p>
              <p className="text-xs text-zinc-400">
                EPSG:{getCRSDefinition(project.crs).epsg}
              </p>
            </div>

            <div className="rounded-xl bg-[#080808] p-4">
              <p className="text-xs text-zinc-400">
                Capas disponibles
              </p>
              <p className="mt-2 text-2xl font-bold text-[#D4A017]">
                {layers.length}
              </p>
            </div>

          </div>

          <div className="flex items-center justify-between">

            <h3 className="font-bold">
              Seleccionar capas
            </h3>

            <button
              type="button"
              disabled={busy}
              className="text-sm text-[#D4A017]"
              onClick={() =>
                setSelected(
                  selected.length === layers.length
                    ? []
                    : layers.map(layer => layer.id)
                )
              }
            >
              {selected.length === layers.length
                ? 'Deseleccionar todas'
                : 'Seleccionar todas'}
            </button>

          </div>

          <div className="space-y-2">

            {layers.map(layer => (
              <label
                key={layer.id}
                className="flex cursor-pointer items-center gap-4 rounded-xl border border-zinc-800 bg-[#0C0C0C] p-4"
              >

                <input
                  type="checkbox"
                  disabled={busy}
                  checked={selected.includes(layer.id)}
                  onChange={event =>
                    setSelected(old =>
                      event.target.checked
                        ? [...old, layer.id]
                        : old.filter(
                            id => id !== layer.id
                          )
                    )
                  }
                />

                <Layers
                  size={20}
                  className="text-[#D4A017]"
                />

                <div className="flex-1">

                  <p className="font-bold">
                    {layer.name.replaceAll('_', ' ')}
                  </p>

                  <p className="text-xs text-zinc-400">
                    {layer.type} / {layer.count} elementos
                  </p>

                </div>

                <span className="text-xs text-zinc-400">
                  5 archivos
                </span>

              </label>
            ))}

          </div>

          <div className="grid grid-cols-3 gap-3">

            {[
              ['Capas', selectedLayers.length],
              ['Elementos', featureCount],
              ['Archivos', selectedLayers.length
                ? selectedLayers.length * 5 + 1
                : 0],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl bg-[#080808] p-4"
              >
                <p className="text-xs text-zinc-400">
                  {label}
                </p>
                <p className="mt-2 text-2xl font-bold text-[#D4A017]">
                  {value}
                </p>
              </div>
            ))}

          </div>

          <div className="flex items-center gap-3 rounded-xl border border-zinc-800 p-4">

            <FileArchive
              size={28}
              className="text-[#D4A017]"
            />

            <div>
              <p className="font-bold">
                Paquete ESRI Shapefile
              </p>

              <p className="text-xs text-zinc-400">
                SHP / SHX / DBF / PRJ / CPG + manifest
              </p>
            </div>

          </div>

          <button
            type="button"
            disabled={
              busy ||
              !canExport ||
              !selected.length
            }
            onClick={() => void downloadZIP()}
            className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#D4A017] p-4 font-black text-black disabled:opacity-30"
          >
            <Download size={20} />

            {busy
              ? 'Generando archivos...'
              : 'Descargar paquete SHP'}
          </button>

        </div>
      )}

      {error && (
        <p className="mt-4 rounded-lg border border-red-900 p-4 text-sm text-red-300">
          {error}
        </p>
      )}

      {message && (
        <p className="mt-4 rounded-lg border border-green-900 p-4 text-sm text-green-300">
          {message}
        </p>
      )}

      <p className="mt-5 text-xs text-zinc-500">
        Procesamiento local. No transforma coordenadas.
        Exportacion experimental sujeta a revision profesional.
      </p>

    </section>
  )
}