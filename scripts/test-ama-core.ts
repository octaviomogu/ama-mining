import assert from 'node:assert/strict'

import {
  createProject,
  createClassification,
} from '../app/tools/lib/project-engine'

import {
  generateProject,
  isGenerationCurrent,
} from '../app/tools/lib/ama-core'

function fixture() {

  const project = createProject()

  project.metadata.name = 'PVARAS 1'
  project.metadata.concessionType = 'exploration'

  project.classification = {
    ...createClassification(),
    mode: 'exploration',
    stage: 'pedimento',
  }

  project.crs = {
    datum: 'PSAD56',
    zone: '18S',
  }

  project.geometry.perimeter = [
    { name: 'L1', east: 668615, north: 5425400 },
    { name: 'L2', east: 669615, north: 5425400 },
    { name: 'L3', east: 669615, north: 5424400 },
    { name: 'L4', east: 668615, north: 5424400 },
  ]

  return project
}

let passed = 0

function test(
  name: string,
  execute: () => void
) {
  execute()
  passed++
  console.log('PASS:', name)
}

test('Geometry - 100 ha and 4000 m', () => {
  const result = generateProject(fixture())

  assert.equal(result.geometry.hectares, 100)
  assert.equal(result.geometry.perimeter, 4000)
  assert.equal(result.geometry.vertices.length, 4)
})

test('Integrity engine connected', () => {
  const result = generateProject(fixture())

  assert.equal(result.integrity.status, 'ready')

  if (result.integrity.status === 'ready') {
    assert.equal(result.integrity.data.valid, true)
  }
})

test('Regulatory engine connected', () => {
  const result = generateProject(fixture())

  assert.equal(result.regulatory.status, 'ready')
})

test('Geospatial engine connected', () => {
  const result = generateProject(fixture())

  assert.equal(result.map.status, 'ready')

  if (result.map.status === 'ready') {
    assert.equal(result.map.data.perimeter.length, 4)

    for (const point of result.map.data.perimeter) {
      assert.ok(Number.isFinite(point.lat))
      assert.ok(Number.isFinite(point.lng))
    }
  }
})

test('SHP engine - two layers', () => {
  const result = generateProject(fixture())

  assert.equal(result.shapefile.status, 'ready')

  if (result.shapefile.status === 'ready') {
    assert.equal(result.shapefile.data.length, 2)
  }
})

test('Plan engine - 1000 x 1000 meters', () => {
  const result = generateProject(fixture())

  assert.equal(result.plan.status, 'ready')

  if (result.plan.status === 'ready') {
    const bounds = result.plan.data

    assert.equal(
      bounds.maxEast - bounds.minEast,
      1000
    )

    assert.equal(
      bounds.maxNorth - bounds.minNorth,
      1000
    )
  }
})

test('Original project is not modified', () => {
  const project = fixture()
  const original = JSON.stringify(project)

  generateProject(project)

  assert.equal(JSON.stringify(project), original)
})

test('Invalid polygon rejected', () => {
  const project = fixture()

  project.geometry.perimeter = [
    project.geometry.perimeter[0],
    project.geometry.perimeter[2],
    project.geometry.perimeter[1],
    project.geometry.perimeter[3],
  ]

  assert.throws(() => generateProject(project))
})

test('Coordinate modification invalidates generation', () => {
  const project = fixture()
  const result = generateProject(project)

  assert.equal(
    isGenerationCurrent(result, project),
    true
  )

  project.geometry.perimeter[0].east += 100

  assert.equal(
    isGenerationCurrent(result, project),
    false
  )
})

test('CRS modification invalidates generation', () => {
  const project = fixture()
  const result = generateProject(project)

  project.crs.datum = 'WGS84'

  assert.equal(
    isGenerationCurrent(result, project),
    false
  )
})

test('New generation has independent identity', () => {
  const project = fixture()

  const first = generateProject(project)
  const second = generateProject(project)

  assert.notEqual(first.id, second.id)
  assert.equal(first.project.id, second.project.id)
})

test('Unknown classification blocks SHP preparation', () => {
  const project = fixture()

  project.classification = createClassification()
  project.metadata.concessionType = 'unknown'

  const result = generateProject(project)

  assert.equal(result.shapefile.status, 'error')
  assert.equal(result.map.status, 'ready')
})

test('Generated snapshot is independent', () => {
  const project = fixture()
  const result = generateProject(project)

  project.geometry.perimeter[0].east += 100

  assert.equal(
    result.project.geometry.perimeter[0].east,
    668615
  )
})

console.log('')
console.log(`AMA CORE: ${passed}/13 TESTS PASSED`)