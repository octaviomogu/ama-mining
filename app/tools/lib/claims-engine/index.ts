import type {
  UTMPoint,
} from '../geo-engine/geometry'

import type {
  MiningProject,
} from '../project-engine'

export type Claim =
  MiningProject['geometry']['claims'][number]

export type ClaimGridOptions = {
  name: string
  originEast: number
  originNorth: number
  width: number
  height: number
  columns: number
  rows: number
  startNumber: number
}

export type ClaimGridResult = {
  claims: Claim[]
  perimeter: UTMPoint[]
  count: number
  individualHectares: number
  totalHectares: number
}

function rectangle(
  east: number,
  north: number,
  width: number,
  height: number
): UTMPoint[] {
  return [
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
  ]
}

export function generateClaimGrid(
  options: ClaimGridOptions
): ClaimGridResult {

  const {
    name,
    originEast,
    originNorth,
    width,
    height,
    columns,
    rows,
    startNumber,
  } = options

  if (!name.trim()) {
    throw new Error(
      'Debe indicar el nombre del grupo.'
    )
  }

  const values = [
    originEast,
    originNorth,
    width,
    height,
    columns,
    rows,
    startNumber,
  ]

  if (!values.every(Number.isFinite)) {
    throw new Error(
      'Existen valores numericos incorrectos.'
    )
  }

  if (width <= 0 || height <= 0) {
    throw new Error(
      'Las dimensiones deben ser positivas.'
    )
  }

  if (
    !Number.isSafeInteger(columns) ||
    !Number.isSafeInteger(rows) ||
    columns < 1 ||
    rows < 1
  ) {
    throw new Error(
      'Filas y columnas deben ser enteros positivos.'
    )
  }

  const count = columns * rows

  if (count > 1000) {
    throw new Error(
      'Limite operativo: 1000 pertenencias.'
    )
  }

  if (
    !Number.isSafeInteger(startNumber) ||
    startNumber < 1 ||
    !Number.isSafeInteger(startNumber + count - 1)
  ) {
    throw new Error(
      'Numeracion inicial incorrecta.'
    )
  }

  const totalWidth = columns * width
  const totalHeight = rows * height

  const minEast = originEast
  const maxEast = originEast + totalWidth
  const minNorth = originNorth - totalHeight
  const maxNorth = originNorth

  if (
    minEast < 100000 ||
    maxEast > 900000 ||
    minNorth < 0 ||
    maxNorth > 10000000
  ) {
    throw new Error(
      'La geometria excede el rango UTM operativo.'
    )
  }

  const claims: Claim[] = []

  for (let column = 0; column < columns; column++) {

    for (let row = 0; row < rows; row++) {

      const number =
        startNumber + column * rows + row

      const east =
        originEast + column * width

      const north =
        originNorth - row * height

      claims.push({
        id: crypto.randomUUID(),

        name: `${name.trim()} ${number}`,

        vertices: rectangle(
          east,
          north,
          width,
          height
        ),
      })
    }
  }

  const individualHectares =
    width * height / 10000

  return {
    claims,

    perimeter: rectangle(
      originEast,
      originNorth,
      totalWidth,
      totalHeight
    ),

    count,

    individualHectares,

    totalHectares:
      individualHectares * count,
  }
}