import type {
  UTMPoint,
} from '../../geo-engine/geometry'

import {
  NUMERIC_TOLERANCE,
} from './rules'

const EPS = NUMERIC_TOLERANCE.meters

export function inspectGeometry(
  input: UTMPoint[]
) {

  const vertices = input.map(
    point => ({ ...point })
  )

  if (vertices.length > 1) {

    const first = vertices[0]
    const last = vertices[vertices.length - 1]

    if (
      first.east === last.east &&
      first.north === last.north
    ) {
      vertices.pop()
    }
  }

  if (
    vertices.length < 3 ||
    vertices.some(point =>
      !Number.isFinite(point.east) ||
      !Number.isFinite(point.north)
    )
  ) {
    throw new Error('Geometria insuficiente o invalida.')
  }

  let minEast = Infinity
  let maxEast = -Infinity
  let minNorth = Infinity
  let maxNorth = -Infinity

  for (const point of vertices) {

    minEast = Math.min(minEast, point.east)
    maxEast = Math.max(maxEast, point.east)

    minNorth = Math.min(minNorth, point.north)
    maxNorth = Math.max(maxNorth, point.north)
  }

  const width = maxEast - minEast
  const height = maxNorth - minNorth

  const origin = vertices[0]

  let doubleArea = 0
  let perimeter = 0
  let orthogonal = true
  let nonZeroEdges = true

  const sides: number[] = []

  for (let i = 0; i < vertices.length; i++) {

    const a = vertices[i]

    const b =
      vertices[(i + 1) % vertices.length]

    const dx = b.east - a.east
    const dy = b.north - a.north

    const length = Math.hypot(dx, dy)

    sides.push(length)

    perimeter += length

    if (length <= EPS) {
      nonZeroEdges = false
    }

    if (
      Math.abs(dx) > EPS &&
      Math.abs(dy) > EPS
    ) {
      orthogonal = false
    }

    doubleArea +=
      (a.east - origin.east) *
      (b.north - origin.north) -
      (b.east - origin.east) *
      (a.north - origin.north)
  }

  const area = Math.abs(doubleArea) / 2

  const corners = [
    [minEast, minNorth],
    [minEast, maxNorth],
    [maxEast, maxNorth],
    [maxEast, minNorth],
  ]

  const allCornersPresent =
    corners.every(([east, north]) =>
      vertices.some(point =>
        Math.abs(point.east - east) <= EPS &&
        Math.abs(point.north - north) <= EPS
      )
    )

  const areaTolerance =
    EPS * (width + height)

  const rectangular =
    vertices.length === 4 &&
    orthogonal &&
    nonZeroEdges &&
    allCornersPresent &&
    width > EPS &&
    height > EPS &&
    Math.abs(area - width * height)
      <= areaTolerance

  return {
    vertices,
    width,
    height,
    area,
    hectares: area / 10000,
    perimeter,
    sides,
    orthogonal,
    nonZeroEdges,
    rectangular,
    ratio:
      Math.min(width, height) > 0
        ? Math.max(width, height) /
          Math.min(width, height)
        : Infinity,
  }
}