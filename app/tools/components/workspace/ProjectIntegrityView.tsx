'use client'

import type {
  GeneratedProject,
} from '../../lib/ama-core'

type Props = {
  generated: GeneratedProject | null
  current: boolean
}

export default function ProjectIntegrityView({
  generated,
  current,
}: Props) {

  if (!generated || !current) {
    return (
      <section className="rounded-xl border border-zinc-800 bg-[#121212] p-6">
        <h2 className="text-xl font-bold">
          Project Integrity
        </h2>
        <p className="mt-3 text-sm text-amber-400">
          Genere o actualice el proyecto integral
          para visualizar los resultados vigentes.
        </p>
      </section>
    )
  }

  const integrity = generated.integrity

  if (integrity.status === 'error') {
    return (
      <div className="rounded-xl border border-red-900 p-5 text-red-400">
        {integrity.error}
      </div>
    )
  }

  const report = integrity.data
  const metrics = report.metrics

  const hasClaims =
    generated.project.geometry.claims.length > 0

  const items = [
    ['Superficie exterior', metrics.perimeterHectares],
    ['Suma de pertenencias', metrics.claimsHectares],
    ['Union geometrica', metrics.unionHectares],
    ['Superposiciones internas', metrics.overlapHectares],
    ['Superficie fuera del perimetro', metrics.outsideHectares],
    ['Superficie sin cobertura', metrics.uncoveredHectares],
  ] as const

  return (
    <section className="rounded-xl border border-zinc-800 bg-[#121212] p-6">

      <p className="text-xs tracking-[3px] text-[#D4A017]">
        AMA INTEGRITY ENGINE
      </p>

      <h2 className="mt-2 text-xl font-bold">
        Integridad del proyecto
      </h2>

      <p className={
        'mt-4 font-semibold ' +
        (report.valid
          ? 'text-green-400'
          : 'text-red-400')
      }>
        {report.valid
          ? 'Controles de integridad superados'
          : 'Se detectaron inconsistencias'}
      </p>

      {report.valid && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">

          {items.map(([label, value], index) => (
            <div
              key={label}
              className="rounded-xl border border-zinc-800 bg-black p-4"
            >
              <p className="text-xs text-zinc-400">
                {label}
              </p>

              <p className="mt-2 text-xl font-bold text-[#D4A017]">
                {!hasClaims && index > 0
                  ? 'No aplica'
                  : value.toLocaleString('es-CL', {
                      maximumFractionDigits: 8,
                    }) + ' ha'}
              </p>
            </div>
          ))}

        </div>
      )}

      {report.issues.length > 0 && (
        <div className="mt-5 space-y-3">

          {report.issues.map((issue, index) => (
            <div
              key={`${issue.code}-${index}`}
              className="rounded-lg border border-red-900 bg-red-950/20 p-3"
            >
              <p className="text-xs font-bold text-red-400">
                {issue.code}
              </p>
              <p className="mt-1 text-sm text-zinc-300">
                {issue.message}
              </p>
            </div>
          ))}

        </div>
      )}

      <p className="mt-5 text-xs text-zinc-500">
        Control interno de geometria.
        No acredita ausencia de superposiciones
        con concesiones de terceros ni certificacion oficial.
      </p>

    </section>
  )
}