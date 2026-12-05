import {
  analyzeGridTopology,
  gridBoundaryToUTM,
} from '../topology-engine'

import type {
  GridCell,
} from '../topology-engine'

import type {
  Claim,
  ClaimGridResult,
} from './index'

export type IrregularGridOptions = {
  name: string
  originEast: number
  originNorth: number
  width: number
  height: number
  startNumber: number
  cells: GridCell[]
}

export function generateIrregularGrid(
  options: IrregularGridOptions
): ClaimGridResult {

  const {
    name,
    originEast,
    originNorth,
    width,
    height,
    startNumber,
    cells,
  } = options

  if (!name.trim()) {
    throw new Error(
      'Debe indicar el nombre del grupo.'
    )
  }

  if (
    !Number.isSafeInteger(startNumber) ||
    startNumber < 1 ||
    !Number.isSafeInteger(
      startNumber + cells.length - 1
    )
  ) {
    throw new Error(
      'Numeracion inicial incorrecta.'
    )
  }

  const topology =
    analyzeGridTopology(cells)

  const perimeter = gridBoundaryToUTM(
    topology,
    originEast,
    originNorth,
    width,
    height
  )

  const ordered = [...cells].sort(
    (a, b) =>
      a.column - b.column ||
      a.row - b.row
  )

  const claims: Claim[] = ordered.map(
    (cell, index) => {

      const east =
        originEast + cell.column * width

      const north =
        originNorth - cell.row * height

      return {
        id: crypto.randomUUID(),

        name:
          `${name.trim()} ${startNumber + index}`,

        vertices: [
          {
            name: 'L1',
            east,
            north,
          },
          {
            name: 'L2',
            east: east + width,
            north,
          },
          {
            name: 'L3',
            east: east + width,
            north: north - height,
          },
          {
            name: 'L4',
            east,
            north: north - height,
          },
        ],
      }
    }
  )

  const individualHectares =
    width * height / 10000

  if (
    !Number.isFinite(individualHectares) ||
    individualHectares <= 0
  ) {
    throw new Error(
      'Superficie individual incorrecta.'
    )
  }

  return {
    claims,
    perimeter,
    count: claims.length,
    individualHectares,
    totalHectares:
      individualHectares * claims.length,
  }
}