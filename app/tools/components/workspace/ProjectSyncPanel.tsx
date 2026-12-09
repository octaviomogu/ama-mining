'use client'

import type {
  GeneratedProject,
} from '../../lib/ama-core'

type Props = {
  generated: GeneratedProject | null
  current: boolean
  canGenerate: boolean
  error: string
  onGenerate: () => void
}

export default function ProjectSyncPanel({
  generated,
  current,
  canGenerate,
  error,
  onGenerate,
}: Props) {

  const engines = [
    {
      name: 'Geometry Engine',
      description: 'Superficie, vertices y distancias',
      status: generated ? 'ready' : 'pending',
    },
    {
      name: 'Integrity Engine',
      description: 'Control geometrico y topologico',
      status: !generated
        ? 'pending'
        : generated.integrity.status === 'error'
          ? 'error'
          : generated.integrity.data.valid
            ? 'ready'
            : 'warning',
    },
    {
      name: 'Regulatory Engine',
      description: 'Evaluacion normativa preliminar',
      status: !generated
        ? 'pending'
        : generated.regulatory.status === 'error'
          ? 'error'
          : generated.regulatory.data.status === 'pass'
            ? 'ready'
            : 'warning',
    },
    {
      name: 'Geospatial Engine',
      description: 'Transformacion y geolocalizacion',
      status: generated?.map.status ?? 'pending',
    },
    {
      name: 'SHP Engine',
      description: 'Preparacion de capas vectoriales',
      status: generated?.shapefile.status ?? 'pending',
    },
    {
      name: 'Plan Engine',
      description: 'Limites geometricos del plano',
      status: generated?.plan.status ?? 'pending',
    },
  ]

  return (
    <section className="mb-6 rounded-2xl border border-[#D4A017]/30 bg-[#111111] p-5">

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <p className="text-[10px] font-bold tracking-[3px] text-[#D4A017]">
            AMA CORE / PROJECT SYNC
          </p>

          <h2 className="mt-2 text-xl font-bold text-white">
            Generacion integral del proyecto
          </h2>

          <p className="mt-1 text-sm text-zinc-400">
            Una sola entrada de coordenadas.
            Todos los motores conectados.
          </p>

        </div>

        <button
          type="button"
          disabled={!canGenerate}
          onClick={onGenerate}
          className="rounded-xl bg-[#D4A017] px-6 py-4 text-sm font-bold text-black transition hover:bg-yellow-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {generated
            ? 'ACTUALIZAR PROYECTO INTEGRAL'
            : 'GENERAR PROYECTO INTEGRAL'}
        </button>

      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">

        {engines.map(engine => {

          const status =
            generated && !current
              ? 'stale'
              : engine.status

          const label =
            status === 'ready'
              ? 'Procesado'
              : status === 'error'
                ? 'Error'
                : status === 'warning'
                  ? 'Requiere revision'
                  : status === 'stale'
                    ? 'Desactualizado'
                    : 'En espera'

          const color =
            status === 'ready'
              ? 'text-green-400'
              : status === 'error'
                ? 'text-red-400'
                : status === 'warning' || status === 'stale'
                  ? 'text-amber-400'
                  : 'text-zinc-500'

          return (
            <div
              key={engine.name}
              className="rounded-xl border border-zinc-800 bg-black p-3"
            >
              <div className="flex items-center justify-between gap-2">

                <p className="text-sm font-semibold text-white">
                  {engine.name}
                </p>

                <span className={'text-xs ' + color}>
                  {label}
                </span>

              </div>

              <p className="mt-2 text-xs text-zinc-500">
                {engine.description}
              </p>

            </div>
          )
        })}

      </div>

      {generated && !current && (
        <p className="mt-4 rounded-lg border border-amber-900 bg-amber-950/30 p-3 text-sm text-amber-400">
          El proyecto ha cambiado.
          Actualice la generacion integral.
        </p>
      )}

      {generated && current && (
        <p className="mt-4 text-xs text-zinc-400">
          Revision procesada: {generated.id.slice(0, 8)}
          {' | '}
          {new Date(generated.generatedAt).toLocaleString('es-CL')}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-red-900 bg-red-950/30 p-3 text-sm text-red-400">
          {error}
        </p>
      )}

      <p className="mt-4 text-[11px] text-zinc-500">
        Evaluacion tecnica preliminar.
        La generacion no constituye certificacion oficial.
      </p>

    </section>
  )
}