import type {
  UTMPoint,
} from '../geo-engine/geometry'

import {
  validatePolygon,
} from '../geo-engine/validation'

import {
  validateExploration,
} from './chile/exploration'

import {
  validateExploitation,
} from './chile/exploitation'

import {
  validateGroup,
} from './chile/group-validation'

import {
  inspectGeometry,
} from './chile/geometry'

import {
  CHILE_RULESET,
  makeCheck,
} from './chile/rules'

import type {
  ConcessionMode,
  RegulatoryCheck,
} from './chile/rules'

import type {
  ClaimGeometry,
} from './chile/group-validation'

export type RegulatoryReport = {
  jurisdiction: string
  ruleset: string
  mode: ConcessionMode
  status:
    | 'pass'
    | 'fail'
    | 'pending'
  checks: RegulatoryCheck[]
  summary: {
    passed: number
    failed: number
    pending: number
  }
  hectares: number | null
  perimeter: number | null
}

export function evaluateConcession(
  mode: ConcessionMode,
  vertices: UTMPoint[],
  claims: ClaimGeometry[] = []
): RegulatoryReport {

  const checks: RegulatoryCheck[] = []

  let hectares: number | null = null
  let perimeter: number | null = null

  try {

    const validation =
      validatePolygon(vertices)

    if (!validation.valid) {

      checks.push(
        makeCheck(
          'GEOMETRY',
          'Integridad geometrica',
          'fail',
          validation.errors.join(' | '),
          'Control tecnico AMA'
        )
      )

    } else {

      const g = inspectGeometry(vertices)

      hectares = g.hectares
      perimeter = g.perimeter

      checks.push(
        makeCheck(
          'GEOMETRY',
          'Integridad geometrica',
          'pass',
          'Poligono geometricamente valido.',
          'Control tecnico AMA'
        )
      )

      if (mode === 'exploration') {

        checks.push(
          ...validateExploration(vertices)
        )

      } else if (
        mode === 'exploitation-single'
      ) {

        checks.push(
          ...validateExploitation(vertices)
        )

      } else if (
        mode === 'exploitation-group'
      ) {

        for (const claim of claims) {

          const result =
            validatePolygon(claim.vertices)

          if (!result.valid) {

            checks.push(
              makeCheck(
                `${claim.id}:GEOMETRY`,
                `${claim.name}: integridad geometrica`,
                'fail',
                result.errors.join(' | '),
                'Control tecnico AMA'
              )
            )
          }
        }

        checks.push(
          ...validateGroup(vertices, claims)
        )

      } else {

        checks.push(
          makeCheck(
            'CLASSIFICATION',
            'Tipo de concesion',
            'pending',
            'Seleccione el tipo de concesion para aplicar las reglas correspondientes.',
            'Control tecnico AMA'
          )
        )
      }
    }

  } catch (error) {

    checks.push(
      makeCheck(
        'EVALUATION_ERROR',
        'Evaluacion incompleta',
        'pending',
        error instanceof Error
          ? error.message
          : 'No fue posible completar la evaluacion.',
        'Control tecnico AMA'
      )
    )
  }

  const summary = {
    passed: checks.filter(
      check => check.status === 'pass'
    ).length,

    failed: checks.filter(
      check => check.status === 'fail'
    ).length,

    pending: checks.filter(
      check => check.status === 'pending'
    ).length,
  }

  return {
    jurisdiction: CHILE_RULESET.jurisdiction,
    ruleset: CHILE_RULESET.version,
    mode,

    status:
      summary.failed > 0
        ? 'fail'
        : summary.pending > 0
          ? 'pending'
          : 'pass',

    checks,
    summary,
    hectares,
    perimeter,
  }
}

export type {
  ConcessionMode,
  RegulatoryCheck,
}