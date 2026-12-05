import type {
  UTMPoint,
} from '../../geo-engine/geometry'

import {
  validateIndividual,
} from './individual'

import {
  EXPLORATION_RULES,
} from './rules'

export function validateExploration(
  vertices: UTMPoint[]
) {

  return validateIndividual(
    vertices,
    EXPLORATION_RULES
  )
}