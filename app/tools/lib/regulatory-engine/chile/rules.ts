export type ConcessionMode =
  | 'exploration'
  | 'exploitation-single'
  | 'exploitation-group'
  | 'unknown'

export type RegulatoryStatus =
  | 'pass'
  | 'fail'
  | 'pending'

export type RegulatoryCheck = {
  code: string
  title: string
  status: RegulatoryStatus
  message: string
  legalReference: string
}

export type DimensionalRules = {
  minHectares: number
  maxHectares: number
  minSide: number
  maxSide: number
  module: number
  maxRatio: number
}

export const CHILE_RULESET = {
  jurisdiction: 'CL',
  version: 'CL-DIMENSIONAL-2026.12',
  reviewedAt: '2026-12-04',
  legalReferences: {
    code: 'Codigo de Mineria, articulo 28',
    regulation: 'Reglamento del Codigo de Mineria, articulo 8',
  },
} as const

export const EXPLORATION_RULES: DimensionalRules = {
  minHectares: 100,
  maxHectares: 5000,
  minSide: 1000,
  maxSide: 15000,
  module: 1000,
  maxRatio: 15,
}

export const EXPLOITATION_RULES: DimensionalRules = {
  minHectares: 1,
  maxHectares: 10,
  minSide: 100,
  maxSide: 1000,
  module: 100,
  maxRatio: 10,
}

// Computational tolerances only.
// They are not statutory tolerances.

export const NUMERIC_TOLERANCE = {
  meters: 0.001,
  hectares: 0.00000001,
  ratio: 0.00000001,
} as const

export function makeCheck(
  code: string,
  title: string,
  status: RegulatoryStatus,
  message: string,
  legalReference: string =
    CHILE_RULESET.legalReferences.regulation
): RegulatoryCheck {

  return {
    code,
    title,
    status,
    message,
    legalReference,
  }
}