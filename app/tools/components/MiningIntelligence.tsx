'use client'

import { useMemo } from 'react'

import {
  classifyPoint,
  detectMiningMetadata,
  pointLabels,
} from '../lib/smart-import/mining-intelligence'

import type {
  MiningPointType,
} from '../lib/smart-import/mining-intelligence'

import type {
  DocumentTable,
} from '../lib/smart-import'

type Props = {
  tables: DocumentTable[]
  points: { name: string }[]
  onUseMetadata: (
    datum: string | null,
    zone: string | null
  ) => void
}

export default function MiningIntelligence({
  tables,
  points,
  onUseMetadata,
}: Props) {
  const metadata = useMemo(
    () => detectMiningMetadata(tables),
    [tables]
  )

  const counts = useMemo(() => {
    const result: Record<MiningPointType, number> = {
      vertex: 0,
      midpoint: 0,
      interest: 0,
      monument: 0,
      auxiliary: 0,
      reference: 0,
      unknown: 0,
    }

    for (const point of points) {
      result[classifyPoint(point.name)]++
    }

    return result
  }, [points])

  const specialPoints =
    counts.midpoint +
    counts.interest +
    counts.monument +
    counts.auxiliary +
    counts.reference

  return (
    <section className="rounded-2xl border border-[#D4A017]/40 bg-[#0C0C0C] p-5 space-y-5">

      <div>
        <p className="text-xs tracking-[3px] text-[#D4A017]">
          AMA / MINING INTELLIGENCE
        </p>

        <h3 className="mt-2 text-xl font-black">
          Reconocimiento documental
        </h3>

        <p className="mt-2 text-sm text-zinc-400">
          Antecedentes sugeridos a partir del documento.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">

        {[
          ['Datum', metadata.datum ?? 'No detectado'],
          ['Huso UTM', metadata.zone ?? 'No detectado'],
          [
            'Superficie declarada',
            metadata.declaredHectares !== null
              ? `${metadata.declaredHectares} ha`
              : 'No detectada'
          ],
          [
            'Tipo de concesion',
            metadata.concessionType ?? 'No detectado'
          ],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-zinc-800 bg-[#161616] p-4"
          >
            <p className="text-xs text-zinc-400">
              {label}
            </p>

            <p className="mt-2 font-bold text-[#D4A017]">
              {value}
            </p>
          </div>
        ))}

      </div>

      {(metadata.datum || metadata.zone) && (
        <button
          type="button"
          onClick={() =>
            onUseMetadata(metadata.datum, metadata.zone)
          }
          className="rounded-lg border border-[#D4A017] px-4 py-2 text-sm text-[#D4A017]"
        >
          Utilizar referencia sugerida
        </button>
      )}

      <div>
        <h4 className="mb-3 font-bold">
          Clasificacion preliminar de puntos
        </h4>

        <div className="grid sm:grid-cols-2 gap-2">

          {(Object.keys(counts) as MiningPointType[])
            .filter(type => counts[type] > 0)
            .map(type => (
              <div
                key={type}
                className="flex justify-between rounded-lg bg-[#161616] px-4 py-3"
              >
                <span className="text-sm text-zinc-300">
                  {pointLabels[type]}
                </span>

                <span className="font-bold text-[#D4A017]">
                  {counts[type]}
                </span>
              </div>
            ))}

        </div>
      </div>

      {specialPoints > 0 && (
        <div className="rounded-lg border border-amber-800 bg-amber-950/20 p-4 text-sm text-amber-300">
          Se identificaron posibles puntos especiales.
          No deben incorporarse automaticamente al perimetro.
          Revisa la seleccion de filas.
        </div>
      )}

      {metadata.warnings.map(warning => (
        <p
          key={warning}
          className="text-sm text-amber-300"
        >
          {warning}
        </p>
      ))}

      <p className="text-xs text-zinc-500">
        Reconocimiento basado en reglas.
        No certifica el datum, la cabida ni el tipo de punto.
      </p>

    </section>
  )
}