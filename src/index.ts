export interface ScheduleSummaryRow {
  story: string
  elementType: string
  count: number
  totalAreaM2: number
}

export interface ScheduleSummaryReport {
  rows: ScheduleSummaryRow[]
  totalCount: number
  totalAreaM2: number
}

/**
 * Parses localized ArchiCAD area strings into square meters (m²).
 * Supports "18,45 m²", "24.5 m2", "1 200,50 м²", "150000 cm2", "2000000 mm2".
 */
export function parseAreaToM2(raw: string | undefined): number {
  if (!raw) return 0
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')

  if (!cleaned) return 0

  const match = cleaned.match(
    /^([\d\s]+[.,]?\d*)\s*(m2|m²|м2|м²|cm2|cm²|см2|см²|mm2|mm²|мм2|мм²)?$/,
  )
  if (!match) return 0

  const numericStr = match[1].replace(/\s+/g, '').replace(',', '.')
  const value = Number(numericStr)
  if (!Number.isFinite(value)) return 0

  const unit = match[2] ?? 'm2'
  if (unit.startsWith('mm') || unit.startsWith('мм')) return value / 1_000_000
  if (unit.startsWith('cm') || unit.startsWith('см')) return value / 10_000
  return value
}

function detectDelimiter(headerLine: string): '\t' | ';' | ',' {
  if (headerLine.includes('\t')) return '\t'
  if (headerLine.includes(';')) return ';'
  return ','
}

function splitRow(line: string, delimiter: '\t' | ';' | ','): string[] {
  const cells: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  cells.push(current.trim())
  return cells
}

function findColumn(headers: string[], aliases: string[]): number {
  const normalized = headers.map((h) =>
    h.toLowerCase().replace(/[^a-z0-9а-яёіїєґ]/g, ''),
  )
  return normalized.findIndex((h) => aliases.includes(h))
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

/**
 * Cleans an ArchiCAD CSV or TSV schedule export and groups items by story & type.
 */
export function summarizeArchiCadSchedule(text: string): ScheduleSummaryReport {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  if (lines.length < 2) {
    return { rows: [], totalCount: 0, totalAreaM2: 0 }
  }

  const delimiter = detectDelimiter(lines[0])
  const headers = splitRow(lines[0], delimiter)

  const storyCol = findColumn(headers, [
    'story',
    'homestory',
    'floor',
    'level',
    'этаж',
    'поверх',
  ])
  const typeCol = findColumn(headers, [
    'type',
    'elementtype',
    'category',
    'zonename',
    'name',
    'тип',
    'наименование',
    'назва',
  ])
  const qtyCol = findColumn(headers, [
    'qty',
    'quantity',
    'count',
    'колво',
    'количество',
    'кількість',
  ])
  const areaCol = findColumn(headers, [
    'area',
    'measuredarea',
    'netarea',
    'surfacearea',
    'площадь',
    'площа',
  ])

  const grouped = new Map<string, ScheduleSummaryRow>()

  for (const line of lines.slice(1)) {
    const cells = splitRow(line, delimiter)
    const story = (storyCol >= 0 ? cells[storyCol] : 'Unassigned') || 'Unassigned'
    const elementType = (typeCol >= 0 ? cells[typeCol] : 'Item') || 'Item'
    const rawQty = qtyCol >= 0 ? Number(cells[qtyCol].replace(',', '.')) : 1
    const count = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 1
    const areaM2 = areaCol >= 0 ? parseAreaToM2(cells[areaCol]) : 0

    const key = `${story.toLowerCase()}|${elementType.toLowerCase()}`
    const existing = grouped.get(key)
    if (existing) {
      existing.count += count
      existing.totalAreaM2 += areaM2
    } else {
      grouped.set(key, {
        story,
        elementType,
        count,
        totalAreaM2: areaM2,
      })
    }
  }

  const rows = Array.from(grouped.values())
    .map((r) => ({ ...r, totalAreaM2: round2(r.totalAreaM2) }))
    .sort(
      (a, b) =>
        a.story.localeCompare(b.story) ||
        a.elementType.localeCompare(b.elementType),
    )

  return {
    rows,
    totalCount: rows.reduce((sum, r) => sum + r.count, 0),
    totalAreaM2: round2(rows.reduce((sum, r) => sum + r.totalAreaM2, 0)),
  }
}

export function formatSummaryAsCsv(report: ScheduleSummaryReport): string {
  const header = '"Story","Type","Count","Total Area (m²)"'
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`
  const rows = report.rows.map((r) =>
    [
      escape(r.story),
      escape(r.elementType),
      String(r.count),
      r.totalAreaM2.toFixed(2),
    ].join(','),
  )
  rows.push(
    `"TOTAL","",${report.totalCount},${report.totalAreaM2.toFixed(2)}`,
  )
  return [header, ...rows].join('\n')
}
