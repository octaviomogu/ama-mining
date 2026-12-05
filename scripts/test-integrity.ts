import assert from 'node:assert/strict'

import {
  createProject,
} from '../app/tools/lib/project-engine'

import {
  generateClaimGrid,
} from '../app/tools/lib/claims-engine'

import {
  generateIrregularGrid,
} from '../app/tools/lib/claims-engine/irregular'

import {
  inspectProjectIntegrity,
} from '../app/tools/lib/integrity-engine'

import type {
  MiningProject,
} from '../app/tools/lib/project-engine'

let passed = 0
let failed = 0

function test(
  name: string,
  callback: () => void
) {

  try {

    callback()
    passed++

    console.log(`PASS | ${name}`)

  } catch (error) {

    failed++

    console.error(`FAIL | ${name}`)

    console.error(
      error instanceof Error
        ? error.message
        : error
    )
  }
}

function fixture(): MiningProject {

  const project = createProject()

  const grid = generateClaimGrid({
    name: 'GRUPO QA',
    originEast: 450000,
    originNorth: 4200000,
    width: 500,
    height: 200,
    columns: 4,
    rows: 5,
    startNumber: 1,
  })

  project.metadata.name = 'GRUPO QA'

  project.metadata.concessionType =
    'exploitation'

  project.metadata.declaredHectares =
    grid.totalHectares

  project.crs = {
    datum: 'PSAD56',
    zone: '19S',
  }

  project.classification = {
    mode: 'exploitation-group',
    stage: 'unknown',
    jurisdiction: 'CL',
    constitutionDate: null,
    rulesetVersion: null,
  }

  project.geometry = {
    perimeter: grid.perimeter,
    points: [],
    claims: grid.claims,
  }

  return project
}

function inspect(project: MiningProject) {

  const original = JSON.stringify(project)

  const report =
    inspectProjectIntegrity(project)

  assert.equal(
    JSON.stringify(project),
    original,
    'El motor modifico el proyecto original.'
  )

  return report
}

function near(
  actual: number,
  expected: number
) {

  assert.ok(
    Math.abs(actual - expected) < 0.00000001,
    `Esperado ${expected}; obtenido ${actual}`
  )
}

function expectIssue(
  project: MiningProject,
  code: string
) {

  const report = inspect(project)

  assert.equal(report.valid, false)

  assert.ok(
    report.issues.some(
      issue => issue.code === code
    ),
    `No se detecto ${code}: ` +
    JSON.stringify(report.issues)
  )

  return report
}

test('01 - Grupo rectangular correcto', () => {

  const report = inspect(fixture())

  assert.equal(report.valid, true)

  near(report.metrics.perimeterHectares, 200)
  near(report.metrics.claimsHectares, 200)
  near(report.metrics.unionHectares, 200)
  near(report.metrics.overlapHectares, 0)
  near(report.metrics.outsideHectares, 0)
  near(report.metrics.uncoveredHectares, 0)

})

test('02 - Grupo escalonado correcto', () => {

  const project = fixture()

  const cells = []

  for (let column = 0; column < 4; column++) {

    for (let row = 0; row < 7; row++) {

      cells.push({
        column,
        row: row + 3 - column,
      })
    }
  }

  const grid = generateIrregularGrid({
    name: 'ESCALONADO QA',
    originEast: 450000,
    originNorth: 4200000,
    width: 500,
    height: 200,
    startNumber: 1,
    cells,
  })

  project.geometry.perimeter =
    grid.perimeter

  project.geometry.claims =
    grid.claims

  project.metadata.declaredHectares =
    grid.totalHectares

  assert.equal(grid.count, 28)
  assert.equal(grid.perimeter.length, 16)

  const report = inspect(project)

  assert.equal(report.valid, true)

  near(report.metrics.perimeterHectares, 280)
  near(report.metrics.claimsHectares, 280)
  near(report.metrics.unionHectares, 280)
  near(report.metrics.overlapHectares, 0)
  near(report.metrics.outsideHectares, 0)
  near(report.metrics.uncoveredHectares, 0)

})

test('03 - Superposicion interior', () => {

  const project = fixture()

  const claim = structuredClone(
    project.geometry.claims[0]
  )

  claim.id = crypto.randomUUID()
  claim.name = 'PERTENENCIA SUPERPUESTA'

  project.geometry.claims.push(claim)

  const report = expectIssue(
    project,
    'CLAIMS_OVERLAP'
  )

  near(report.metrics.overlapHectares, 10)

})

test('04 - Pertenencia fuera del perimetro', () => {

  const project = fixture()

  const claim = structuredClone(
    project.geometry.claims[0]
  )

  claim.id = crypto.randomUUID()
  claim.name = 'PERTENENCIA EXTERIOR'

  claim.vertices = claim.vertices.map(
    point => ({
      ...point,
      east: point.east + 2000,
    })
  )

  project.geometry.claims.push(claim)

  const report = expectIssue(
    project,
    'CLAIMS_OUTSIDE'
  )

  near(report.metrics.outsideHectares, 10)

})

test('05 - Cobertura incompleta', () => {

  const project = fixture()

  project.geometry.claims.pop()

  const report = expectIssue(
    project,
    'INCOMPLETE_COVERAGE'
  )

  near(report.metrics.uncoveredHectares, 10)

})

test('06 - Identificadores duplicados', () => {

  const project = fixture()

  project.geometry.claims[1].id =
    project.geometry.claims[0].id

  expectIssue(project, 'DUPLICATE_ID')

})

test('07 - Nombres duplicados', () => {

  const project = fixture()

  project.geometry.claims[1].name =
    project.geometry.claims[0].name

  expectIssue(project, 'DUPLICATE_NAME')

})

test('08 - Exploracion con pertenencias', () => {

  const project = fixture()

  project.metadata.concessionType =
    'exploration'

  project.classification!.mode =
    'exploration'

  expectIssue(
    project,
    'CLASSIFICATION_CONFLICT'
  )

})

test('09 - Perimetro exterior modificado', () => {

  const project = fixture()

  project.geometry.perimeter[1].east += 100

  project.geometry.perimeter[2].east += 100

  const report = expectIssue(
    project,
    'INCOMPLETE_COVERAGE'
  )

  near(report.metrics.uncoveredHectares, 10)

})

test('10 - Areas iguales con errores topologicos', () => {

  const project = fixture()

  project.geometry.claims[1].vertices =
    structuredClone(
      project.geometry.claims[0].vertices
    )

  const report = expectIssue(
    project,
    'CLAIMS_OVERLAP'
  )

  assert.ok(
    report.issues.some(
      issue =>
        issue.code === 'INCOMPLETE_COVERAGE'
    )
  )

  near(report.metrics.perimeterHectares, 200)
  near(report.metrics.claimsHectares, 200)
  near(report.metrics.overlapHectares, 10)
  near(report.metrics.uncoveredHectares, 10)

})

test('11 - Pertenencia autointersectada', () => {

  const project = fixture()

  const vertices =
    project.geometry.claims[0].vertices

  project.geometry.claims[0].vertices = [
    vertices[0],
    vertices[2],
    vertices[1],
    vertices[3],
  ]

  expectIssue(project, 'INVALID_CLAIM')

})

test('12 - Exploracion sin pertenencias', () => {

  const project = fixture()

  project.geometry.claims = []

  project.metadata.concessionType =
    'exploration'

  project.classification!.mode =
    'exploration'

  const report = inspect(project)

  assert.equal(report.valid, true)

})

console.log('')
console.log('================================')
console.log('AMA PROJECT INTEGRITY ENGINE QA')
console.log('================================')
console.log(`Correctas: ${passed}`)
console.log(`Fallidas:  ${failed}`)
console.log(`Total:     ${passed + failed}`)
console.log('================================')

if (failed > 0) {
  process.exitCode = 1
}