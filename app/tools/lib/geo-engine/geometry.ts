export interface UTMPoint {
  name: string
  east: number
  north: number
}

export interface RectangleInput {
  east: number
  north: number
  width: number
  height: number
}

export function distance(a: UTMPoint, b: UTMPoint): number {
  return Math.hypot(b.east - a.east, b.north - a.north)
}

export function azimuth(a: UTMPoint, b: UTMPoint): number {
  if (a.east === b.east && a.north === b.north) {
    throw new Error('El azimut requiere dos puntos distintos.')
  }

  const angle = Math.atan2(
    b.east - a.east,
    b.north - a.north
  )

  return ((angle * 200 / Math.PI) + 400) % 400
}

export function polygonArea(points: UTMPoint[]): number {
  if (points.length < 3) return 0

  const origin = points[0]
  let sum = 0

  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]

    sum +=
      (a.east - origin.east) * (b.north - origin.north) -
      (b.east - origin.east) * (a.north - origin.north)
  }

  return Math.abs(sum) / 2
}

export function polygonPerimeter(points: UTMPoint[]): number {
  return points.reduce((total, point, index) => {
    return total + distance(
      point,
      points[(index + 1) % points.length]
    )
  }, 0)
}

export function createRectangle(input: RectangleInput) {
  const { east, north, width, height } = input

  if (
    ![east, north, width, height].every(Number.isFinite) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new Error('Coordenadas o dimensiones no válidas.')
  }

  const center: UTMPoint = {
    name: 'P.M.',
    east,
    north,
  }

  const vertices: UTMPoint[] = [
    {
      name: 'L1',
      east: east - width / 2,
      north: north + height / 2,
    },
    {
      name: 'L2',
      east: east + width / 2,
      north: north + height / 2,
    },
    {
      name: 'L3',
      east: east + width / 2,
      north: north - height / 2,
    },
    {
      name: 'L4',
      east: east - width / 2,
      north: north - height / 2,
    },
  ]

  const sides = vertices.map((point, index) => {
    const next = vertices[(index + 1) % vertices.length]

    return {
      from: point.name,
      to: next.name,
      distance: distance(point, next),
      azimuth: azimuth(point, next),
    }
  })

  return {
    center,
    vertices,
    sides,
    area: polygonArea(vertices),
    hectares: polygonArea(vertices) / 10000,
    perimeter: polygonPerimeter(vertices),
    connection: {
      distance: distance(center, vertices[0]),
      azimuth: azimuth(center, vertices[0]),
    },
  }
}