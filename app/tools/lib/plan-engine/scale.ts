import type {
  UTMPoint,
} from '../geo-engine/geometry'

export type PaperFormat =
  'A4' | 'A3' | 'A2' | 'A1' | 'A0'

export type Orientation =
  'landscape' | 'portrait'

export type PlanBounds = {
  minEast: number
  maxEast: number
  minNorth: number
  maxNorth: number
}

export type PlanFrame = {
  x: number
  y: number
  width: number
  height: number
}

export const PAPER_FORMATS = {
  A4: [210, 297],
  A3: [297, 420],
  A2: [420, 594],
  A1: [594, 841],
  A0: [841, 1189],
} as const

export const STANDARD_SCALES = [
  100,
  200,
  250,
  500,
  1000,
  1250,
  2000,
  2500,
  5000,
  10000,
  20000,
  25000,
  50000,
  100000,
  200000,
  250000,
  500000,
  1000000,
]

export function getPaper(
  format: PaperFormat,
  orientation: Orientation
) {

  const [short, long] =
    PAPER_FORMATS[format]

  return orientation === 'landscape'
    ? { width: long, height: short }
    : { width: short, height: long }
}

export function getPlanBounds(
  points: UTMPoint[]
): PlanBounds {

  if (!points.length) {
    throw new Error(
      'No existen coordenadas para dibujar.'
    )
  }

  let minEast = Infinity
  let maxEast = -Infinity
  let minNorth = Infinity
  let maxNorth = -Infinity

  for (const point of points) {

    if (
      !Number.isFinite(point.east) ||
      !Number.isFinite(point.north)
    ) {
      throw new Error(
        'Coordenada no valida.'
      )
    }

    minEast = Math.min(minEast, point.east)
    maxEast = Math.max(maxEast, point.east)

    minNorth = Math.min(minNorth, point.north)
    maxNorth = Math.max(maxNorth, point.north)
  }

  return {
    minEast,
    maxEast,
    minNorth,
    maxNorth,
  }
}

export function requiredScale(
  bounds: PlanBounds,
  frame: PlanFrame,
  padding = 12
) {

  const width = frame.width - padding * 2
  const height = frame.height - padding * 2

  if (width <= 0 || height <= 0) {
    throw new Error(
      'Marco de dibujo insuficiente.'
    )
  }

  return Math.max(
    (bounds.maxEast - bounds.minEast)
      * 1000 / width,

    (bounds.maxNorth - bounds.minNorth)
      * 1000 / height,

    1
  )
}

export function chooseScale(
  bounds: PlanBounds,
  frame: PlanFrame,
  padding = 12
) {

  const minimum = requiredScale(
    bounds,
    frame,
    padding
  )

  const scale = STANDARD_SCALES.find(
    value => value >= minimum
  )

  if (!scale) {
    throw new Error(
      'La geometria excede las escalas disponibles.'
    )
  }

  return scale
}

export function createPlanProjection(
  bounds: PlanBounds,
  frame: PlanFrame,
  scale: number
) {

  if (
    !Number.isFinite(scale) ||
    scale <= 0
  ) {
    throw new Error('Escala invalida.')
  }

  const factor = 1000 / scale

  const centerEast =
    (bounds.minEast + bounds.maxEast) / 2

  const centerNorth =
    (bounds.minNorth + bounds.maxNorth) / 2

  const centerX =
    frame.x + frame.width / 2

  const centerY =
    frame.y + frame.height / 2

  function project(
    east: number,
    north: number
  ) {

    return {
      x: centerX +
        (east - centerEast) * factor,

      y: centerY -
        (north - centerNorth) * factor,
    }
  }

  function unproject(
    x: number,
    y: number
  ) {

    return {
      east: centerEast +
        (x - centerX) / factor,

      north: centerNorth -
        (y - centerY) / factor,
    }
  }

  return {
    scale,
    factor,
    project,
    unproject,
    metersToMillimeters:
      (meters: number) => meters * factor,
  }
}

export function chooseGridInterval(
  scale: number
) {

  const target = scale * 25 / 1000

  const magnitude =
    Math.pow(
      10,
      Math.floor(Math.log10(target))
    )

  return (
    [1, 2, 2.5, 5, 10]
      .map(value => value * magnitude)
      .find(value => value >= target)
    ?? magnitude * 10
  )
}

export function gridValues(
  minimum: number,
  maximum: number,
  interval: number
): number[] {

  if (
    !Number.isFinite(minimum) ||
    !Number.isFinite(maximum) ||
    !Number.isFinite(interval) ||
    interval <= 0 ||
    maximum < minimum
  ) {
    throw new Error(
      'Intervalo de grilla invalido.'
    )
  }

  const first =
    Math.ceil(minimum / interval)

  const last =
    Math.floor(maximum / interval)

  if (last - first > 500) {
    throw new Error(
      'Exceso de lineas de grilla.'
    )
  }

  const values: number[] = []

  for (let i = first; i <= last; i++) {
    values.push(i * interval)
  }

  return values
}