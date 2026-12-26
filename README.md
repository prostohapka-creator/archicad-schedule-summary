# archicad-schedule-summary

Zero-dependency TypeScript utility and CLI for cleaning and summarizing **ArchiCAD** CSV/TSV schedules (zones, rooms, windows, doors) by story and element type.

## Features
- Auto-detects Tab (`.tsv`), semicolon (`;`), and comma (`,`) schedule exports
- Supports English, Ukrainian, and Russian column headers (`Home Story`/`Поверх`/`Этаж`, `Measured Area`/`Площа`/`Площадь`, etc.)
- Normalizes localized area strings (`24,50 m²`, `1 200,25 м²`, `cm²`, `mm²`) into square meters (`m²`)
- Groups rows by story & element type and outputs a clean CSV summary with a `TOTAL` row for cost estimation

## Quick Start

```bash
npm install
npm test
npm run check-types
```

## CLI Usage

```bash
npm run build
npm run demo

# Export summary CSV
node dist/cli.js samples/zones-schedule.tsv --csv
```

## License
MIT
