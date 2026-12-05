import type {
  UTMPoint,
} from '../geo-engine/geometry'

export type GridCell = {
  column: number
  row: number
}

type GridPoint = {
  x: number
  y: number
}

type Edge = {
  from: GridPoint
  to: GridPoint
}

export type GridTopology = {
  boundary: GridPoint[]
  cells: number
  horizontalEdges: number
  verticalEdges: number
}

function pointKey(point: GridPoint): string {
  return `${point.x},${point.y}`
}

function cellKey(cell: GridCell): string {
  return `${cell.column},${cell.row}`
}

function edgeKey(
  from: GridPoint,
  to: GridPoint
): string {
  return `${pointKey(from)}>${pointKey(to)}`
}

export function analyzeGridTopology(
  cells: GridCell[]
): GridTopology {

  if (cells.length === 0) {
    throw new Error(
      'Seleccione al menos una pertenencia.'
    )
  }

  if (cells.length > 1000) {
    throw new Error(
      'Limite operativo: 1000 pertenencias.'
    )
  }

  const occupied = new Set<string>()

  for (const cell of cells) {

    if (
      !Number.isSafeInteger(cell.column) ||
      !Number.isSafeInteger(cell.row) ||
      cell.column < 0 ||
      cell.row < 0 ||
      cell.column > 999 ||
      cell.row > 999
    ) {
      throw new Error(
        'Posicion de celda incorrecta.'
      )
    }

    const key = cellKey(cell)

    if (occupied.has(key)) {
      throw new Error(
        'Existen pertenencias duplicadas.'
      )
    }

    occupied.add(key)
  }

  // Verificar continuidad mediante lados compartidos.

  const visited = new Set<string>()
  const queue: GridCell[] = [cells[0]]

  visited.add(cellKey(cells[0]))

  for (let i = 0; i < queue.length; i++) {

    const cell = queue[i]

    const neighbours: GridCell[] = [
      {
        column: cell.column - 1,
        row: cell.row,
      },
      {
        column: cell.column + 1,
        row: cell.row,
      },
      {
        column: cell.column,
        row: cell.row - 1,
      },
      {
        column: cell.column,
        row: cell.row + 1,
      },
    ]

    for (const neighbour of neighbours) {

      const key = cellKey(neighbour)

      if (
        occupied.has(key) &&
        !visited.has(key)
      ) {
        visited.add(key)
        queue.push(neighbour)
      }
    }
  }

  if (visited.size !== cells.length) {
    throw new Error(
      'El grupo contiene bloques desconectados.'
    )
  }

  // Cancelar aristas interiores compartidas.

  const edges = new Map<string, Edge>()

  function addEdge(
    from: GridPoint,
    to: GridPoint
  ) {

    const reverse = edgeKey(to, from)

    if (edges.has(reverse)) {
      edges.delete(reverse)
      return
    }

    edges.set(
      edgeKey(from, to),
      { from, to }
    )
  }

  for (const cell of cells) {

    const x = cell.column
    const y = cell.row

    const nw = { x, y }
    const ne = { x: x + 1, y }
    const se = { x: x + 1, y: y + 1 }
    const sw = { x, y: y + 1 }

    addEdge(nw, ne)
    addEdge(ne, se)
    addEdge(se, sw)
    addEdge(sw, nw)
  }

  const outgoing = new Map<string, Edge>()
  const incoming = new Set<string>()

  let horizontalEdges = 0
  let verticalEdges = 0

  for (const edge of edges.values()) {

    const from = pointKey(edge.from)
    const to = pointKey(edge.to)

    if (
      outgoing.has(from) ||
      incoming.has(to)
    ) {
      throw new Error(
        'Contorno ambiguo: contacto por vertices.'
      )
    }

    outgoing.set(from, edge)
    incoming.add(to)

    if (edge.from.y === edge.to.y) {
      horizontalEdges++
    } else {
      verticalEdges++
    }
  }

  // Comenzar por el vertice mas septentrional
  // y luego por el mas occidental.

  const first = [...edges.values()]
    .map(edge => edge.from)
    .sort((a, b) =>
      a.y - b.y || a.x - b.x
    )[0]

  const start = pointKey(first)

  const boundary: GridPoint[] = []
  const traversed = new Set<string>()

  let current = first

  while (true) {

    const key = pointKey(current)

    if (traversed.has(key)) {
      throw new Error(
        'El contorno contiene un ciclo incorrecto.'
      )
    }

    traversed.add(key)
    boundary.push(current)

    const edge = outgoing.get(key)

    if (!edge) {
      throw new Error(
        'El contorno no esta cerrado.'
      )
    }

    current = edge.to

    if (pointKey(current) === start) {
      break
    }
  }

  if (traversed.size !== edges.size) {
    throw new Error(
      'El grupo contiene huecos interiores.'
    )
  }

  // Eliminar vertices intermedios colineales.

  const simplified = boundary.filter(
    (point, index) => {

      const previous = boundary[
        (index - 1 + boundary.length) %
        boundary.length
      ]

      const next = boundary[
        (index + 1) % boundary.length
      ]

      const cross =
        (point.x - previous.x) *
        (next.y - point.y) -
        (point.y - previous.y) *
        (next.x - point.x)

      return cross !== 0
    }
  )

  return {
    boundary: simplified,
    cells: cells.length,
    horizontalEdges,
    verticalEdges,
  }
}

export function gridBoundaryToUTM(
  topology: GridTopology,
  originEast: number,
  originNorth: number,
  width: number,
  height: number
): UTMPoint[] {

  if (
    ![
      originEast,
      originNorth,
      width,
      height,
    ].every(Number.isFinite) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new Error(
      'Origen o dimensiones incorrectas.'
    )
  }

  return topology.boundary.map(
    (point, index) => {

      const east =
        originEast + point.x * width

      const north =
        originNorth - point.y * height

      if (
        !Number.isFinite(east) ||
        !Number.isFinite(north) ||
        east < 100000 ||
        east > 900000 ||
        north < 0 ||
        north > 10000000
      ) {
        throw new Error(
          'El contorno excede el rango UTM operativo.'
        )
      }

      return {
        name: `L${index + 1}`,
        east,
        north,
      }
    }
  )
}