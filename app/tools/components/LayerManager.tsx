'use client'

import { useState, useMemo } from 'react'

import {
  Layers,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
} from 'lucide-react'

import {
  LAYER_CONFIG,
  LAYER_KINDS,
  createLayerPoint,
  updateLayerPoint,
  removeLayerPoint,
  groupLayerPoints,
  findCoincidentPoints,
} from '../lib/layer-engine'

import type {
  PointInput,
} from '../lib/layer-engine'

import type {
  ProjectPoint,
  ProjectPointKind,
} from '../lib/project-engine'

type Props = {
  points: ProjectPoint[]
  onChange: (points: ProjectPoint[]) => void
  visibleKinds: ProjectPointKind[]
  onVisibilityChange: (
    kinds: ProjectPointKind[]
  ) => void
}

const emptyForm: PointInput = {
  name: '',
  east: '',
  north: '',
  kind: 'monument',
  description: '',
}

const field =
  'w-full rounded-lg border border-zinc-700 bg-[#080808] px-3 py-2 text-sm text-white'

export default function LayerManager({
  points,
  onChange,
  visibleKinds,
  onVisibilityChange,
}: Props) {
  const [open, setOpen] = useState(true)

  const [editing, setEditing] =
    useState<string | null>(null)

  const [form, setForm] =
    useState<PointInput>({ ...emptyForm })

  const [error, setError] = useState('')

  const groups = useMemo(
    () => groupLayerPoints(points),
    [points]
  )

  const coincidences = useMemo(
    () => findCoincidentPoints(points),
    [points]
  )

  function resetForm() {
    setEditing(null)
    setForm({ ...emptyForm })
    setError('')
  }

  function savePoint() {
    setError('')

    try {
      if (editing) {
        onChange(
          updateLayerPoint(points, editing, form)
        )
      } else {
        onChange([
          ...points,
          createLayerPoint(form),
        ])
      }

      resetForm()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible guardar el punto.'
      )
    }
  }

  function editPoint(point: ProjectPoint) {
    setEditing(point.id)

    setForm({
      name: point.name,
      east: String(point.east),
      north: String(point.north),
      kind: point.kind,
      description: point.description,
    })

    setError('')
  }

  function toggleLayer(kind: ProjectPointKind) {
    onVisibilityChange(
      visibleKinds.includes(kind)
        ? visibleKinds.filter(item => item !== kind)
        : [...visibleKinds, kind]
    )
  }

  return (
    <section className="my-6 rounded-2xl border border-zinc-800 bg-[#121212] p-5">

      <div className="flex items-center justify-between gap-4">

        <div className="flex items-center gap-4">

          <Layers
            size={30}
            className="text-[#D4A017]"
          />

          <div>
            <p className="text-xs tracking-[3px] text-[#D4A017]">
              AMA / LAYER ENGINE
            </p>

            <h2 className="mt-1 text-xl font-black">
              Layer Manager
            </h2>

            <p className="text-sm text-zinc-400">
              {points.length} puntos especiales
            </p>
          </div>

        </div>

        <button
          type="button"
          className="rounded-lg border border-zinc-700 px-4 py-2 text-sm"
          onClick={() => setOpen(value => !value)}
        >
          {open ? 'Ocultar' : 'Mostrar'}
        </button>

      </div>

      {open && (
        <div className="mt-6 grid gap-6 xl:grid-cols-2">

          <div className="space-y-4">

            <h3 className="font-bold text-[#D4A017]">
              Capas tecnicas
            </h3>

            {groups.map(group => (
              <div
                key={group.kind}
                className="rounded-xl border border-zinc-800 bg-[#0C0C0C] p-4"
              >

                <div className="flex items-center gap-3">

                  <button
                    type="button"
                    title="Cambiar visibilidad"
                    onClick={() =>
                      toggleLayer(group.kind)
                    }
                  >
                    {visibleKinds.includes(group.kind)
                      ? <Eye size={18} />
                      : <EyeOff size={18} />
                    }
                  </button>

                  <span
                    className="h-3 w-3 rounded-full"
                    style={{
                      backgroundColor: group.color,
                    }}
                  />

                  <span className="flex-1 text-sm">
                    {group.label}
                  </span>

                  <span className="font-bold text-[#D4A017]">
                    {group.points.length}
                  </span>

                </div>

                {group.points.map(point => (
                  <div
                    key={point.id}
                    className="mt-3 flex items-center gap-2 border-t border-zinc-800 pt-3"
                  >

                    <div className="min-w-0 flex-1">

                      <p className="truncate text-sm font-bold">
                        {point.name}
                      </p>

                      <p className="text-xs text-zinc-400">
                        E: {point.east} / N: {point.north}
                      </p>

                    </div>

                    <button
                      type="button"
                      title="Editar punto"
                      className="p-2 text-zinc-400 hover:text-[#D4A017]"
                      onClick={() => editPoint(point)}
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      title="Eliminar punto"
                      className="p-2 text-red-400"
                      onClick={() => {
                        if (!window.confirm(
                          `Eliminar ${point.name}?`
                        )) return

                        onChange(
                          removeLayerPoint(
                            points,
                            point.id
                          )
                        )

                        if (editing === point.id) {
                          resetForm()
                        }
                      }}
                    >
                      <Trash2 size={16} />
                    </button>

                  </div>
                ))}

              </div>
            ))}

          </div>

          <div className="space-y-4 rounded-xl border border-zinc-800 bg-[#0C0C0C] p-5">

            <h3 className="font-bold text-[#D4A017]">
              {editing
                ? 'Editar punto especial'
                : 'Agregar punto especial'}
            </h3>

            <label className="block text-sm">
              Identificacion

              <input
                className={field}
                value={form.name}
                placeholder="H.M. 1"
                onChange={e =>
                  setForm({
                    ...form,
                    name: e.target.value,
                  })
                }
              />
            </label>

            <label className="block text-sm">
              Tipo de punto

              <select
                className={field}
                value={form.kind}
                onChange={e =>
                  setForm({
                    ...form,
                    kind: e.target.value as ProjectPointKind,
                  })
                }
              >
                {LAYER_KINDS.map(kind => (
                  <option key={kind} value={kind}>
                    {LAYER_CONFIG[kind].label}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">

              <label className="text-sm">
                Este UTM

                <input
                  className={field}
                  type="number"
                  step="any"
                  value={form.east}
                  onChange={e =>
                    setForm({
                      ...form,
                      east: e.target.value,
                    })
                  }
                />
              </label>

              <label className="text-sm">
                Norte UTM

                <input
                  className={field}
                  type="number"
                  step="any"
                  value={form.north}
                  onChange={e =>
                    setForm({
                      ...form,
                      north: e.target.value,
                    })
                  }
                />
              </label>

            </div>

            <label className="block text-sm">
              Descripcion tecnica

              <textarea
                className={`${field} min-h-24`}
                value={form.description}
                onChange={e =>
                  setForm({
                    ...form,
                    description: e.target.value,
                  })
                }
              />
            </label>

            {error && (
              <p className="text-sm text-red-400">
                {error}
              </p>
            )}

            <div className="flex gap-3">

              <button
                type="button"
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#D4A017] px-4 py-3 font-bold text-black"
                onClick={savePoint}
              >
                <Plus size={18} />

                {editing
                  ? 'Guardar cambios'
                  : 'Agregar punto'}
              </button>

              {editing && (
                <button
                  type="button"
                  className="rounded-lg border border-zinc-700 px-4"
                  onClick={resetForm}
                >
                  Cancelar
                </button>
              )}

            </div>

            {coincidences.length > 0 && (
              <div className="rounded-lg border border-amber-800 p-3 text-sm text-amber-300">

                <p className="font-bold">
                  Coincidencias geometricas
                </p>

                {coincidences.map((item, i) => (
                  <p key={i}>
                    {item.first} / {item.second}
                  </p>
                ))}

                <p className="mt-2 text-xs">
                  Revisar si la coincidencia es intencional.
                </p>

              </div>
            )}

            <p className="text-xs text-zinc-500">
              Los puntos deben utilizar el mismo datum
              y huso UTM del proyecto.
              No se transforman coordenadas.
            </p>

          </div>

        </div>
      )}

    </section>
  )
}