import polygonClipping from 'polygon-clipping'

import type {
  MiningProject,
} from '../project-engine'

import type {
  UTMPoint,
} from '../geo-engine/geometry'

import {
  validatePolygon,
} from '../geo-engine/validation'

type Ring = [number, number][]
type Polygon = Ring[]
type MultiPolygon = Polygon[]

export type IntegrityIssue = {
  code: string
  message: string
}

export type IntegrityReport = {
  valid: boolean
  issues: IntegrityIssue[]
  metrics: {
    perimeterHectares: number
    claimsHectares: number
    unionHectares: number
    overlapHectares: number
    outsideHectares: number
    uncoveredHectares: number
  }
}

const AREA_TOLERANCE = 0.01

function toPolygon(
  points: UTMPoint[],
  origin: UTMPoint
): Polygon {

  const ring: Ring = points.map(point => [
    point.east - origin.east,
    point.north - origin.north,
  ])

  const first = ring[0]
  const last = ring[ring.length - 1]

  if (
    first[0] !== last[0] ||
    first[1] !== last[1]
  ) {
    ring.push([...first])
  }

  return [ring]
}

function ringArea(ring: Ring): number {

  let area = 0

  for (let i = 0; i < ring.length - 1; i++) {

    const a = ring[i]
    const b = ring[i + 1]

    area +=
      a[0] * b[1] -
      b[0] * a[1]
  }

  return Math.abs(area) / 2
}

function multiArea(
  geometry: MultiPolygon
): number {

  return geometry.reduce(
    (total, polygon) => {

      if (!polygon.length) return total

      const exterior = ringArea(polygon[0])

      const holes = polygon
        .slice(1)
        .reduce(
          (sum, ring) => sum + ringArea(ring),
          0
        )

      return total + exterior - holes

    },
    0
  )
}

export function inspectProjectIntegrity(
  project: MiningProject
): IntegrityReport {

  const issues: IntegrityIssue[] = []

  const metrics = {
    perimeterHectares: 0,
    claimsHectares: 0,
    unionHectares: 0,
    overlapHectares: 0,
    outsideHectares: 0,
    uncoveredHectares: 0,
  }

  function issue(
    code: string,
    message: string
  ) {
    issues.push({ code, message })
  }

  function finish(): IntegrityReport {
    return {
      valid: issues.length === 0,
      issues,
      metrics,
    }
  }

  const perimeter =
    project.geometry.perimeter

  const claims =
    project.geometry.claims

  const mode =
    project.classification?.mode

  if (
    !['PSAD56', 'WGS84', 'SAD69']
      .includes(project.crs.datum) ||
    !['18S', '19S']
      .includes(project.crs.zone)
  ) {
    issue(
      'INVALID_CRS',
      'Sistema de referencia incompatible.'
    )
  }

  if (
    !validatePolygon(perimeter).valid
  ) {

    issue(
      'INVALID_PERIMETER',
      'El perimetro exterior no es valido.'
    )

    return finish()
  }

  if (
    claims.length > 0 &&
    (
      mode === 'exploration' ||
      project.metadata.concessionType === 'exploration'
    )
  ) {
    issue(
      'CLASSIFICATION_CONFLICT',
      'Un proyecto de exploracion contiene pertenencias.'
    )
  }

  if (
    mode === 'exploitation-single' &&
    claims.length > 1
  ) {
    issue(
      'SINGLE_CLAIM_CONFLICT',
      'Una pertenencia individual contiene varias pertenencias.'
    )
  }

  if (claims.length > 1000) {

    issue(
      'CLAIM_LIMIT',
      'Se excede el limite operativo de 1000 pertenencias.'
    )

    return finish()
  }

  const ids = new Set<string>()
  const names = new Set<string>()

  for (const claim of claims) {

    if (!claim.id || ids.has(claim.id)) {

      issue(
        'DUPLICATE_ID',
        `Identificador incorrecto o duplicado: ${claim.name}`
      )
    }

    ids.add(claim.id)

    const name =
      claim.name.trim().toUpperCase()

    if (!name || names.has(name)) {

      issue(
        'DUPLICATE_NAME',
        `Nombre incorrecto o duplicado: ${claim.name}`
      )
    }

    names.add(name)

    if (
      !validatePolygon(claim.vertices).valid
    ) {

      issue(
        'INVALID_CLAIM',
        `Geometria incorrecta: ${claim.name}`
      )
    }
  }

  if (issues.length > 0) {
    return finish()
  }

  try {

    const origin = perimeter[0]

    const exterior =
      toPolygon(perimeter, origin)

    const exteriorArea =
      multiArea([exterior])

    metrics.perimeterHectares =
      exteriorArea / 10000

    if (claims.length === 0) {
      return finish()
    }

    const polygons = claims.map(
      claim => toPolygon(
        claim.vertices,
        origin
      )
    )

    const claimsArea = polygons.reduce(
      (sum, polygon) =>
        sum + multiArea([polygon]),
      0
    )

    const union = polygonClipping.union(
      polygons[0],
      ...polygons.slice(1)
    )

    const unionArea = multiArea(union)

    const outside = polygonClipping.difference(
      union,
      exterior
    )

    const uncovered = polygonClipping.difference(
      exterior,
      union
    )

    const overlapArea =
      Math.max(0, claimsArea - unionArea)

    const outsideArea =
      multiArea(outside)

    const uncoveredArea =
      multiArea(uncovered)

    metrics.claimsHectares =
      claimsArea / 10000

    metrics.unionHectares =
      unionArea / 10000

    metrics.overlapHectares =
      overlapArea / 10000

    metrics.outsideHectares =
      outsideArea / 10000

    metrics.uncoveredHectares =
      uncoveredArea / 10000

    if (overlapArea > AREA_TOLERANCE) {

      issue(
        'CLAIMS_OVERLAP',
        'Existen superposiciones interiores entre pertenencias.'
      )
    }

    if (outsideArea > AREA_TOLERANCE) {

      issue(
        'CLAIMS_OUTSIDE',
        'Existen pertenencias fuera del perimetro exterior.'
      )
    }

    if (uncoveredArea > AREA_TOLERANCE) {

      issue(
        'INCOMPLETE_COVERAGE',
        'Las pertenencias no cubren completamente el perimetro.'
      )
    }

    if (
      Math.abs(exteriorArea - claimsArea) >
      AREA_TOLERANCE
    ) {

      issue(
        'AREA_MISMATCH',
        'La superficie exterior no coincide con la suma de pertenencias.'
      )
    }

  } catch (error) {

    issue(
      'GEOMETRY_OPERATION_ERROR',
      error instanceof Error
        ? error.message
        : 'No fue posible verificar la geometria.'
    )
  }

  return finish()
}