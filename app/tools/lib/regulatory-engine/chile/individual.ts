import type {
  UTMPoint,
} from '../../geo-engine/geometry'

import {
  inspectGeometry,
} from './geometry'

import {
  makeCheck,
  NUMERIC_TOLERANCE,
  CHILE_RULESET,
} from './rules'

import type {
  DimensionalRules,
  RegulatoryCheck,
} from './rules'

export function validateIndividual(
  vertices: UTMPoint[],
  rules: DimensionalRules
): RegulatoryCheck[] {

  const g = inspectGeometry(vertices)

  const eps = NUMERIC_TOLERANCE

  const multiple = (value: number) =>
    Math.abs(
      value -
      Math.round(value / rules.module) *
      rules.module
    ) <= eps.meters

  const dimensions =
    g.width >= rules.minSide - eps.meters &&
    g.height >= rules.minSide - eps.meters &&
    g.width <= rules.maxSide + eps.meters &&
    g.height <= rules.maxSide + eps.meters

  const surface =
    g.hectares >=
      rules.minHectares - eps.hectares &&
    g.hectares <=
      rules.maxHectares + eps.hectares

  const ratio =
    g.ratio <= rules.maxRatio + eps.ratio

  const dimensionalStatus = (ok: boolean) =>
    !g.rectangular
      ? 'pending'
      : ok ? 'pass' : 'fail'

  return [

    makeCheck(
      'RECTANGLE',
      'Forma rectangular',
      g.rectangular ? 'pass' : 'fail',
      g.rectangular
        ? 'Geometria rectangular de cuatro esquinas.'
        : 'No corresponde a un rectangulo UTM de cuatro vertices. Revisar geometria y vertices redundantes.',
      CHILE_RULESET.legalReferences.code
    ),

    makeCheck(
      'UTM_ORIENTATION',
      'Orientacion UTM',
      g.orthogonal && g.nonZeroEdges
        ? 'pass' : 'fail',
      'Evaluacion de alineacion norte-sur y este-oeste.',
      CHILE_RULESET.legalReferences.code
    ),

    makeCheck(
      'SIDE_LIMITS',
      'Dimensiones de los lados',
      dimensionalStatus(dimensions),
      `${g.width.toFixed(3)} x ${g.height.toFixed(3)} m. Rango: ${rules.minSide} a ${rules.maxSide} m.`
    ),

    makeCheck(
      'SIDE_MODULE',
      'Modulo dimensional',
      dimensionalStatus(
        multiple(g.width) &&
        multiple(g.height)
      ),
      `Los lados deben ajustarse al modulo de ${rules.module} m.`
    ),

    makeCheck(
      'AREA_LIMITS',
      'Superficie',
      dimensionalStatus(surface),
      `${g.hectares.toFixed(6)} ha. Rango: ${rules.minHectares} a ${rules.maxHectares} ha.`
    ),

    makeCheck(
      'SIDE_RATIO',
      'Proporcion entre lados',
      dimensionalStatus(ratio),
      `Proporcion ${g.ratio.toFixed(4)}:1. Maximo ${rules.maxRatio}:1.`
    ),
  ]
}