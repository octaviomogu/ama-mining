import { assertSpreadsheetFile, assertSpreadsheetWorkbook, SPREADSHEET_READ_ROWS } from './spreadsheet-limits'

export type DocumentTable = {
  name: string
  rows: string[][]
}

export type ImportedVertex = {
  name: string
  east: string
  north: string
}

export function normalizeHeader(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

export function parseCoordinate(
  input: string,
  convention: 'auto' | 'cl' | 'international' = 'auto'
): number {
  let value = input.trim().replace(/\s/g, '')

  if (!value) return NaN

  if (convention === 'cl') {
    value = value.replace(/\./g, '').replace(',', '.')
  } else if (convention === 'international') {
    value = value.replace(/,/g, '')
  } else {
    if (value.includes('.') && value.includes(',')) {
      if (value.lastIndexOf(',') > value.lastIndexOf('.')) {
        value = value.replace(/\./g, '').replace(',', '.')
      } else {
        value = value.replace(/,/g, '')
      }
    } else if (/^[+-]?\d{1,3}([.,]\d{3})+$/.test(value)) {
      return NaN
    } else {
      value = value.replace(',', '.')
    }
  }

  if (!/^[+-]?\d+(\.\d+)?$/.test(value)) {
    return NaN
  }

  return Number(value)
}

export function textToRows(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      if (line.includes('\t')) {
        return line.split('\t').map(v => v.trim())
      }

      if (line.includes(';')) {
        return line.split(';').map(v => v.trim())
      }

      return line.split(/\s+/)
    })
}

export function detectColumns(rows: string[][]) {
  const eastHeaders = [
    'este', 'e', 'x', 'easting',
    'utmeste', 'coordenadaeste', 'esteutm',
    'estem', 'estemts'
  ]

  const northHeaders = [
    'norte', 'n', 'y', 'northing',
    'utmnorte', 'coordenadanorte', 'norteutm',
    'nortem', 'nortemts'
  ]

  const nameHeaders = [
    'vertice', 'punto', 'nombre',
    'id', 'vertex', 'identificador'
  ]

  for (let i = 0; i < Math.min(rows.length, 100); i++) {
    const headers = rows[i].map(normalizeHeader)

    const east = headers.findIndex(v =>
      eastHeaders.includes(v)
    )

    const north = headers.findIndex(v =>
      northHeaders.includes(v)
    )

    const name = headers.findIndex(v =>
      nameHeaders.includes(v)
    )

    if (east >= 0 && north >= 0) {
      return {
        start: i + 1,
        east,
        north,
        name,
        detected: true
      }
    }
  }

  return {
    start: 0,
    east: 1,
    north: 2,
    name: 0,
    detected: false
  }
}

export async function readDocument(
  file: File
): Promise<DocumentTable[]> {
  const extension = file.name
    .split('.')
    .pop()
    ?.toLowerCase()

  if (file.size > 25 * 1024 * 1024) {
    throw new Error('El archivo supera los 25 MB.')
  }

  if (
    extension === 'csv' ||
    extension === 'xlsx' ||
    extension === 'xls'
  ) {
    assertSpreadsheetFile(file)
    const XLSX = await import('xlsx')

    const workbook = extension === 'csv'
      ? XLSX.read(await file.text(), {
          type: 'string',
          raw: true,
          sheetRows: SPREADSHEET_READ_ROWS
        })
      : XLSX.read(await file.arrayBuffer(), {
          type: 'array',
          sheetRows: SPREADSHEET_READ_ROWS
        })

    assertSpreadsheetWorkbook(workbook)
    return workbook.SheetNames.map(name => ({
      name,
      rows: XLSX.utils
        .sheet_to_json<unknown[]>(workbook.Sheets[name], {
          header: 1,
          defval: '',
          raw: true,
          blankrows: false
        })
        .map(row => row.map(value => String(value ?? '')))
    }))
  }

  if (extension === 'txt') {
    return [{
      name: file.name,
      rows: textToRows(await file.text())
    }]
  }

  if (extension === 'docx') {
    const mammoth = await import('mammoth')

    const result = await mammoth.convertToHtml({
      arrayBuffer: await file.arrayBuffer()
    })

    const document = new DOMParser()
      .parseFromString(result.value, 'text/html')

    const tables = Array.from(
      document.querySelectorAll('table')
    ).map((table, index) => ({
      name: `Tabla Word ${index + 1}`,
      rows: Array.from(table.querySelectorAll('tr'))
        .map(row =>
          Array.from(row.querySelectorAll('td, th'))
            .map(cell => cell.textContent?.trim() ?? '')
        )
    }))

    if (tables.length) return tables

    const raw = await mammoth.extractRawText({
      arrayBuffer: await file.arrayBuffer()
    })

    return [{
      name: file.name,
      rows: textToRows(raw.value)
    }]
  }

  if (extension === 'pdf') {
    const pdfjs = await import(
      'pdfjs-dist/legacy/build/pdf.mjs'
    )

    pdfjs.GlobalWorkerOptions.workerSrc =
      '/pdf.worker.min.mjs'

    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(await file.arrayBuffer())
    })

    const pdf = await loadingTask.promise

    const tables: DocumentTable[] = []

    try {
      for (let page = 1; page <= pdf.numPages; page++) {
        const pdfPage = await pdf.getPage(page)
        const content = await pdfPage.getTextContent()

        const lines: {
          y: number
          items: { x: number; text: string }[]
        }[] = []

        for (const item of content.items) {
          if (!('str' in item)) continue
          if (!item.str.trim()) continue

          const x = item.transform[4]
          const y = item.transform[5]

          let line = lines.find(
            candidate => Math.abs(candidate.y - y) < 2
          )

          if (!line) {
            line = { y, items: [] }
            lines.push(line)
          }

          line.items.push({
            x,
            text: item.str
          })
        }

        const rows = lines
          .sort((a, b) => b.y - a.y)
          .map(line =>
            line.items
              .sort((a, b) => a.x - b.x)
              .flatMap(item =>
                item.text.trim().split(/\s+/)
              )
          )

        if (rows.length) {
          tables.push({
            name: `PDF - Página ${page}`,
            rows
          })
        }
      }
    } finally {
      await loadingTask.destroy()
    }

    if (!tables.length) {
      throw new Error(
        'PDF sin texto extraíble. Requiere OCR o lectura mediante IA.'
      )
    }

    return tables
  }

  throw new Error('Formato de archivo no compatible.')
}