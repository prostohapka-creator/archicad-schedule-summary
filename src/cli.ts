#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { formatSummaryAsCsv, summarizeArchiCadSchedule } from './index.js'

const args = process.argv.slice(2)
const filePath = args.find((a) => !a.startsWith('--'))
const csvMode = args.includes('--csv')

if (!filePath) {
  console.error('Usage: archicad-schedule-summary <schedule.csv|tsv> [--csv]')
  process.exit(1)
}

const content = readFileSync(filePath, 'utf8')
const report = summarizeArchiCadSchedule(content)

if (csvMode) {
  console.log(formatSummaryAsCsv(report))
} else {
  console.table(
    report.rows.map((r) => ({
      Story: r.story,
      Type: r.elementType,
      Count: r.count,
      'Area (m²)': r.totalAreaM2,
    })),
  )
  console.log(
    `Total: ${report.totalCount} items, ${report.totalAreaM2.toFixed(2)} m²`,
  )
}
