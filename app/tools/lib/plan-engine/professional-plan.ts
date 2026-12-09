import { prepareExploration, createExplorationPDF } from './exploration-plan'
import type { GeneratedProject } from '../ama-core'
import type { UTMPoint } from '../geo-engine/geometry'

import {
  getPaper,
  getPlanBounds,
  chooseScale,
  requiredScale,
  createPlanProjection,
  chooseGridInterval,
  gridValues,
  STANDARD_SCALES,
} from './scale'

import type {
  PaperFormat,
  Orientation,
} from './scale'

export type PlanOptions = {
  format: PaperFormat
  orientation: Orientation
  scale: number | 'auto'
  owner: string
  expert: string
  location: string
  legal?: { name: string; region: string; province: string; commune: string; place: string; date: string; registration: string; court: string; role: string; linked: string; confirmed: boolean }
}

export function preparePlan(
  generated: GeneratedProject,
  options: PlanOptions
) {
  const project = generated.project
  if (options.legal) return prepareExploration(generated, options)

  const points = [
    ...project.geometry.perimeter,
    ...project.geometry.points,
    ...project.geometry.claims.flatMap(c => c.vertices),
  ]

  const bounds = getPlanBounds(points)

  const paper = getPaper(
    options.format,
    options.orientation
  )

  const frame = {
    x: 10,
    y: 24,
    width: paper.width - 20,
    height: paper.height - 88,
  }

  const minimum = requiredScale(bounds, frame, 15)

  const scale = options.scale === 'auto'
    ? chooseScale(bounds, frame, 15)
    : options.scale

  if (!STANDARD_SCALES.includes(scale)) {
    throw new Error('Escala no disponible.')
  }

  if (scale < minimum) {
    throw new Error(
      'La geometria no cabe en el papel a esta escala.'
    )
  }

  const projection = createPlanProjection(
    bounds,
    frame,
    scale
  )

  return {
    project,
    paper,
    frame,
    bounds,
    scale,
    projection,
    interval: chooseGridInterval(scale),
  }
}

export async function createProfessionalPDF(
  generated: GeneratedProject,
  options: PlanOptions
) {
  if (options.legal) return createExplorationPDF(generated, options)
  const { jsPDF } = await import('jspdf')

  const plan = preparePlan(generated, options)

  const {
    project,
    paper,
    frame,
    scale,
    projection,
    interval,
  } = plan

  const doc = new jsPDF({
    orientation: options.orientation,
    unit: 'mm',
    format: [paper.width, paper.height],
    precision: 10,
    compress: true,
  })

  const fmt = (n: number, decimals = 2) =>
    n.toLocaleString('es-CL', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })

  const text = (
    value: string,
    x: number,
    y: number,
    size = 8,
    maxWidth?: number
  ) => {
    doc.setFontSize(size)
    doc.text(
      String(value).replace(/[\r\n]/g, ' '),
      x,
      y,
      maxWidth ? { maxWidth } : {}
    )
  }

  const point = (v: UTMPoint) =>
    projection.project(v.east, v.north)

  function polygon(vertices: UTMPoint[]) {
    if (vertices.length < 3) return

    const pts = vertices.map(point)

    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]
      const b = pts[(i + 1) % pts.length]

      doc.line(a.x, a.y, b.x, b.y)
    }
  }

  doc.setProperties({
    title: project.metadata.name,
    subject: 'Plano minero preliminar',
    author: 'AMA Mining Studio',
    creator: 'AMA Professional Plan Studio',
  })

  // Marco exterior.

  doc.setDrawColor(30)
  doc.setLineWidth(0.35)

  doc.rect(
    5, 5,
    paper.width - 10,
    paper.height - 10
  )

  doc.setFont('helvetica', 'bold')
  text('AMA MINING / PROFESSIONAL PLAN STUDIO', 10, 12, 12)

  doc.setFont('helvetica', 'normal')
  text('PLANO MINERO PRELIMINAR', 10, 18, 8)

  doc.rect(
    frame.x,
    frame.y,
    frame.width,
    frame.height
  )

  // Cuadricula UTM.

  const topLeft = projection.unproject(
    frame.x,
    frame.y
  )

  const bottomRight = projection.unproject(
    frame.x + frame.width,
    frame.y + frame.height
  )

  doc.setDrawColor(185)
  doc.setTextColor(100)
  doc.setLineWidth(0.1)

  gridValues(
    topLeft.east,
    bottomRight.east,
    interval
  ).forEach(east => {
    const x = projection.project(east, 0).x

    doc.line(
      x, frame.y,
      x, frame.y + frame.height
    )

    text(String(east), x + 0.8, frame.y + 3, 6)
  })

  gridValues(
    bottomRight.north,
    topLeft.north,
    interval
  ).forEach(north => {
    const y = projection.project(0, north).y

    doc.line(
      frame.x, y,
      frame.x + frame.width, y
    )

    text(String(north), frame.x + 1, y - 0.8, 6)
  })

  // Pertenencias.

  doc.setDrawColor(50, 100, 140)
  doc.setTextColor(40, 80, 120)
  doc.setLineWidth(0.22)

  project.geometry.claims.forEach(claim => {
    polygon(claim.vertices)

    const count = claim.vertices.length

    const center = point({
      name: claim.name,
      east: claim.vertices.reduce(
        (sum, v) => sum + v.east, 0
      ) / count,
      north: claim.vertices.reduce(
        (sum, v) => sum + v.north, 0
      ) / count,
    })

    doc.setFontSize(6)

    doc.text(
      claim.name,
      center.x,
      center.y,
      { align: 'center' }
    )
  })

  // Perimetro exterior.

  doc.setDrawColor(0)
  doc.setTextColor(0)
  doc.setLineWidth(0.55)

  polygon(project.geometry.perimeter)

  // Vertices.

  doc.setFillColor('#000000')

  project.geometry.perimeter.forEach(v => {
    const p = point(v)

    doc.circle(p.x, p.y, 0.65, 'F')

    text(v.name, p.x + 1.5, p.y - 1.5, 7)
  })

  // Puntos especiales.

  doc.setDrawColor(150, 60, 30)
  doc.setTextColor(150, 60, 30)
  doc.setLineWidth(0.25)

  project.geometry.points.forEach(v => {
    const p = point(v)

    doc.circle(p.x, p.y, 1.2)

    doc.line(p.x - 2, p.y, p.x + 2, p.y)
    doc.line(p.x, p.y - 2, p.x, p.y + 2)

    text(v.name, p.x + 2.5, p.y - 2, 7)
  })

  // Norte de cuadricula.

  doc.setDrawColor(0)
  doc.setTextColor(0)
  doc.setLineWidth(0.3)

  const nx = frame.x + frame.width - 8
  const ny = frame.y + 12

  doc.line(nx, ny, nx, ny + 12)
  doc.line(nx, ny, nx - 2, ny + 4)
  doc.line(nx, ny, nx + 2, ny + 4)

  text('N UTM', nx - 4, ny - 2, 7)

  // Escala grafica: longitud fisica exacta.

  const barMeters = interval
  const segment = projection.metersToMillimeters(
    barMeters / 2
  )

  const bx = frame.x + 8
  const by = frame.y + frame.height - 6

  doc.setFillColor('#000000')
  doc.rect(bx, by, segment, 2, 'FD')

  doc.setFillColor('#FFFFFF')
  doc.rect(bx + segment, by, segment, 2, 'FD')

  text('0', bx, by - 1, 6)

  text(
    String(barMeters) + ' m',
    bx + segment * 2,
    by - 1,
    6
  )

  // Cajetin tecnico.

  const y = frame.y + frame.height + 8
  const right = paper.width / 2

  doc.setDrawColor(0)
  doc.setTextColor(0)

  doc.setFont('helvetica', 'bold')
  text(project.metadata.name, 10, y, 11, right - 15)

  doc.setFont('helvetica', 'normal')

  text(
    'Superficie: ' + fmt(generated.geometry.hectares) + ' ha',
    10, y + 13
  )

  text(
    'Perimetro: ' + fmt(generated.geometry.perimeter) + ' m',
    10, y + 18
  )

  text(
    'Datum: ' + project.crs.datum +
    ' / UTM ' + project.crs.zone,
    10, y + 23
  )

  text(
    'Escala: 1:' + fmt(scale, 0) +
    ' / ' + options.format,
    10, y + 28
  )

  text(
    'Titular: ' + (options.owner || 'Por completar'),
    right, y, 8, right - 10
  )

  text(
    'Profesional: ' + (options.expert || 'Por completar'),
    right, y + 13, 8, right - 10
  )

  text(
    'Ubicacion: ' + (options.location || 'Por completar'),
    right, y + 26, 8, right - 10
  )

  text(
    'Revision AMA: ' + generated.id.slice(0, 8),
    10, paper.height - 17, 7
  )

  text(
    'Imprimir al 100%, sin ajustar al papel. Requiere revision profesional.',
    10, paper.height - 9, 7
  )

  // Anexo de coordenadas, con paginacion automatica.

  const rows = [
    ...project.geometry.perimeter.map(v => ({
      ...v,
      category: 'Perimetro',
    })),
    ...project.geometry.points.map(v => ({
      ...v,
      category: v.kind,
    })),
    ...project.geometry.claims.flatMap(claim =>
      claim.vertices.map(v => ({
        ...v,
        category: claim.name,
      }))
    ),
  ]

  let rowY = 0

  const columns = [
    12,
    paper.width * 0.36,
    paper.width * 0.55,
    paper.width * 0.76,
  ]

  function coordinatePage() {
    doc.addPage(
      [paper.width, paper.height],
      options.orientation
    )

    doc.setTextColor(0)
    doc.setDrawColor(0)

    doc.setFont('helvetica', 'bold')

    text('CUADRO DE COORDENADAS UTM', 12, 15, 12)

    doc.setFont('helvetica', 'normal')

    text(
      project.metadata.name + ' / ' +
      project.crs.datum + ' / ' + project.crs.zone,
      12, 22, 9
    )

    const headers = [
      'Capa / pertenencia',
      'Vertice',
      'Este (m)',
      'Norte (m)',
    ]

    headers.forEach((header, i) =>
      text(header, columns[i], 32, 8)
    )

    doc.line(10, 35, paper.width - 10, 35)

    rowY = 42
  }

  coordinatePage()

  rows.forEach(row => {
    if (rowY > paper.height - 18) {
      coordinatePage()
    }

    text(
      row.category.slice(0, 30),
      columns[0], rowY, 7
    )

    text(
      row.name.slice(0, 20),
      columns[1], rowY, 7
    )

    text(fmt(row.east, 3), columns[2], rowY, 7)
    text(fmt(row.north, 3), columns[3], rowY, 7)

    rowY += 6
  })

  const totalPages = doc.getNumberOfPages()

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i)
    doc.setFontSize(6)

    doc.text(
      i + ' / ' + totalPages,
      paper.width - 8,
      paper.height - 6,
      { align: 'right' }
    )
  }

  return doc
}
