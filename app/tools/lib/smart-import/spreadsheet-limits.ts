export const SPREADSHEET_MAX_BYTES = 10 * 1024 * 1024
export const SPREADSHEET_MAX_ROWS = 10000
export const SPREADSHEET_READ_ROWS = SPREADSHEET_MAX_ROWS + 1
const MAX_COLUMNS = 128
const MAX_SHEETS = 20
const MAX_CELLS = 500000

export function assertSpreadsheetFile(file: { size: number; name: string }) {
  if (!/\.(xlsx|xls|csv)$/i.test(file.name)) throw new Error('Formato de planilla no admitido.')
  if (!Number.isSafeInteger(file.size) || file.size <= 0 || file.size > SPREADSHEET_MAX_BYTES) {
    throw new Error('La planilla debe tener entre 1 byte y 10 MB.')
  }
}

function cells(ref: unknown): number {
  if (typeof ref !== 'string') throw new Error('Rango de planilla inválido.')
  const m = /^([A-Z]{1,3})([1-9][0-9]{0,6})(?::([A-Z]{1,3})([1-9][0-9]{0,6}))?$/.exec(ref)
  if (!m) throw new Error('Rango de planilla inválido.')
  const col = (s: string) => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0)
  const c1 = col(m[1]), r1 = Number(m[2]), c2 = col(m[3] || m[1]), r2 = Number(m[4] || m[2])
  const width = c2 - c1 + 1, height = r2 - r1 + 1
  if (width <= 0 || height <= 0 || c2 > 16384 || r2 > 1048576 ||
      c2 > MAX_COLUMNS || r2 > SPREADSHEET_MAX_ROWS) {
    throw new Error('La planilla supera los límites de filas o columnas (10.000 × 128 por hoja).')
  }
  return width * height
}

export function assertSpreadsheetWorkbook(workbook: { SheetNames: string[]; Sheets: Record<string, { '!ref'?: string; '!fullref'?: string }> }) {
  if (!Array.isArray(workbook.SheetNames) || !workbook.SheetNames.length ||
      workbook.SheetNames.length > MAX_SHEETS) {
    throw new Error('La planilla debe contener entre 1 y 20 hojas.')
  }
  let total = 0
  for (const name of workbook.SheetNames) {
    if (!Object.prototype.hasOwnProperty.call(workbook.Sheets, name)) throw new Error('Hoja inválida.')
    const sheet = workbook.Sheets[name]
    if (!sheet || typeof sheet !== 'object') throw new Error('Hoja inválida.')
    const normal = sheet['!ref'] === undefined ? 0 : cells(sheet['!ref'])
    const full = sheet['!fullref'] === undefined ? 0 : cells(sheet['!fullref'])
    total += Math.max(normal, full)
    if (total > MAX_CELLS) throw new Error('La planilla supera 500.000 celdas de rango total.')
  }
}
