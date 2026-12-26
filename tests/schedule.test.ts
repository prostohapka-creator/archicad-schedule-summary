import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import {
  formatSummaryAsCsv,
  parseAreaToM2,
  summarizeArchiCadSchedule,
} from '../src/index.ts'

describe('parseAreaToM2', () => {
  it('normalizes localized m², cm², and mm² values', () => {
    assert.equal(parseAreaToM2('24,50 m²'), 24.5)
    assert.equal(parseAreaToM2('1 200,25 м²'), 1200.25)
    assert.equal(parseAreaToM2('25000 cm2'), 2.5)
    assert.equal(parseAreaToM2('500000 mm²'), 0.5)
    assert.equal(parseAreaToM2(''), 0)
  })
})

describe('summarizeArchiCadSchedule', () => {
  it('groups tab-delimited ArchiCAD zone schedules by story and type', () => {
    const sample = readFileSync(
      new URL('../samples/zones-schedule.tsv', import.meta.url),
      'utf8',
    )
    const report = summarizeArchiCadSchedule(sample)

    assert.equal(report.totalCount, 5)
    assert.equal(report.totalAreaM2, 107.25)

    const groundOffice = report.rows.find(
      (r) => r.story === '1. Ground Floor' && r.elementType === 'Office',
    )
    assert.deepEqual(groundOffice, {
      story: '1. Ground Floor',
      elementType: 'Office',
      count: 2,
      totalAreaM2: 42.75,
    })
  })

  it('supports semicolon CSV with Cyrillic headers', () => {
    const csv = [
      'Поверх;Назва;Кількість;Площа',
      '1 поверх;Вікно ПВХ 1500x1400;3;2,10 м²',
      '1 поверх;Вікно ПВХ 1500x1400;2;2,10 м²',
    ].join('\n')

    const report = summarizeArchiCadSchedule(csv)
    assert.equal(report.rows.length, 1)
    assert.equal(report.rows[0].count, 5)
    assert.equal(report.rows[0].totalAreaM2, 4.2)
  })

  it('exports summary table with TOTAL row to CSV', () => {
    const sample = readFileSync(
      new URL('../samples/zones-schedule.tsv', import.meta.url),
      'utf8',
    )
    const csv = formatSummaryAsCsv(summarizeArchiCadSchedule(sample))
    const lines = csv.split('\n')

    assert.equal(lines[0], '"Story","Type","Count","Total Area (m²)"')
    assert.equal(lines[lines.length - 1], '"TOTAL","",5,107.25')
  })
})
