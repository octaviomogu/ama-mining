import assert from 'node:assert/strict'

import {
  analyzeGridTopology,
  gridBoundaryToUTM,
} from '../app/tools/lib/topology-engine/index.ts'

let passed = 0
let failed = 0

function test(name, callback) {
  try {
    callback()
    passed++
    console.log(`PASS | ${name}`)
  } catch (error) {
    failed++
    console.error(`FAIL | ${name}`)
    console.error(error.message)
  }
}

function cells(pairs) {
  return pairs.map(([column, row]) => ({
    column,
    row,
  }))
}

function area(points) {
  const origin = points[0]

  let sum = 0

  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]

    sum +=
      (a.east - origin.east) *
      (b.north - origin.north) -
      (b.east - origin.east) *
      (a.north - origin.north)
  }

  return Math.abs(sum) / 2
}

function perimeter(points) {
  return points.reduce((sum, a, i) => {
    const b = points[(i + 1) % points.length]

    return sum + Math.hypot(
      b.east - a.east,
      b.north - a.north
    )
  }, 0)
}

function verify(
  input,
  expectedVertices,
  expectedArea,
  expectedPerimeter
) {

  const original = JSON.stringify(input)

  const topology = analyzeGridTopology(input)

  const points = gridBoundaryToUTM(
    topology,
    450000,
    4200000,
    500,
    200
  )

  assert.equal(
    points.length,
    expectedVertices
  )

  assert.equal(
    area(points) / 10000,
    expectedArea
  )

  assert.equal(
    perimeter(points),
    expectedPerimeter
  )

  assert.equal(
    perimeter(points),
    topology.horizontalEdges * 500 +
    topology.verticalEdges * 200
  )

  assert.equal(
    topology.cells,
    input.length
  )

  assert.equal(
    JSON.stringify(input),
    original
  )
}

test('01 - Pertenencia individual', () => {

  verify(
    cells([[0, 0]]),
    4,
    10,
    1400
  )

})

test('02 - Grupo rectangular 20 pertenencias', () => {

  const input = []

  for (let column = 0; column < 4; column++) {
    for (let row = 0; row < 5; row++) {
      input.push({ column, row })
    }
  }

  verify(input, 4, 200, 6000)

})

test('03 - Grupo escalonado', () => {

  verify(
    cells([
      [0, 1], [0, 2],
      [1, 1], [1, 2],
      [2, 0], [2, 1],
      [3, 0], [3, 1],
    ]),
    8,
    80,
    5200
  )

})

test('04 - Grupo en L', () => {

  verify(
    cells([
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 2],
      [2, 2],
    ]),
    6,
    50,
    4200
  )

})

test('05 - Bloques desconectados', () => {

  assert.throws(
    () => analyzeGridTopology(
      cells([
        [0, 0],
        [0, 1],
        [3, 0],
        [3, 1],
      ])
    ),
    /desconectados/
  )

})

test('06 - Contacto diagonal', () => {

  assert.throws(
    () => analyzeGridTopology(
      cells([
        [0, 0],
        [1, 1],
      ])
    ),
    /desconectados/
  )

})

test('07 - Hueco interior', () => {

  assert.throws(
    () => analyzeGridTopology(
      cells([
        [0, 0], [1, 0], [2, 0],
        [0, 1],         [2, 1],
        [0, 2], [1, 2], [2, 2],
      ])
    ),
    /huecos/
  )

})

test('08 - Pertenencias duplicadas', () => {

  assert.throws(
    () => analyzeGridTopology(
      cells([
        [0, 0],
        [0, 0],
      ])
    ),
    /duplicadas/
  )

})

test('09 - Grupo vacio', () => {

  assert.throws(
    () => analyzeGridTopology([]),
    /al menos/
  )

})

test('10 - Coordenadas fuera del rango UTM', () => {

  const topology = analyzeGridTopology(
    cells([[0, 0]])
  )

  assert.throws(
    () => gridBoundaryToUTM(
      topology,
      899900,
      4200000,
      500,
      200
    ),
    /rango UTM/
  )

})

console.log('')
console.log('==============================')
console.log('AMA TOPOLOGY ENGINE - QA')
console.log('==============================')
console.log(`Correctas: ${passed}`)
console.log(`Fallidas:  ${failed}`)
console.log(`Total:     ${passed + failed}`)
console.log('==============================')

if (failed > 0) {
  process.exitCode = 1
}