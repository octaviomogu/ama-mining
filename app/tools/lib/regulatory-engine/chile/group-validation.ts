import type {
  UTMPoint,
} from '../../geo-engine/geometry'

import {
  inspectGeometry,
} from './geometry'

import {
  validateExploitation,
} from './exploitation'

import {
  makeCheck,
} from './rules'

import type {
  RegulatoryCheck,
} from './rules'

export type ClaimGeometry = {
  id: string
  name: string
  vertices: UTMPoint[]
}

export function validateGroup(
  perimeter: UTMPoint[],
  claims: ClaimGeometry[]
): RegulatoryCheck[] {

  const g = inspectGeometry(perimeter)

  const checks: RegulatoryCheck[] = [

    makeCheck(
      'GROUP_ORIENTATION',
      'Orientacion del perimetro exterior',
      g.orthogonal && g.nonZeroEdges
        ? 'pass' : 'fail',
      'Revision preliminar de alineacion UTM del grupo.'
    ),

    makeCheck(
      'GROUP_CLAIMS',
      'Division interior',
      claims.length > 0 ? 'pass' : 'pending',
      claims.length > 0
        ? `${claims.length} pertenencias disponibles para revision.`
        : 'No se dispone de las geometrias individuales.',
      'Control tecnico AMA'
    ),
  ]

  for (const claim of claims) {

    const individual =
      validateExploitation(claim.vertices)

    for (const check of individual) {

      checks.push({
        ...check,
        code: `${claim.id}:${check.code}`,
        title: `${claim.name}: ${check.title}`,
      })
    }
  }

  checks.push(
    makeCheck(
      'GROUP_OVERLAP',
      'Superposiciones internas',
      'pending',
      'Requiere comprobacion topologica entre pertenencias.',
      'Control tecnico AMA'
    ),

    makeCheck(
      'GROUP_COVERAGE',
      'Correspondencia con el perimetro',
      'pending',
      'Requiere verificar la union geometrica de todas las pertenencias.',
      'Control tecnico AMA'
    )
  )

  return checks
}