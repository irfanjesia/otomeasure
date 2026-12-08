import type { ExaminationExportData } from '../types/export'

const CSV_HEADERS = [
  'exported_at',
  'ear_side',
  'image_name',
  'image_width_px',
  'image_height_px',
  'membrane_area_px2',
  'total_perforated_area_px2',
  'remaining_area_px2',
  'total_perforation_percentage',
  'remaining_percentage',
  'perforation_count',
  'perforation_number',
  'annotation_id',
  'annotation_type',
  'perforation_area_px2',
  'perforation_percentage',
] as const

type CsvValue = string | number

function escapeCsvValue(value: CsvValue): string {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error('CSV export contains a non-finite numerical value.')
    }

    return String(value)
  }

  // Prevent spreadsheet applications from interpreting text as formulas.
  const safeValue = /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(value) ? `'${value}` : value

  return `"${safeValue.replaceAll('"', '""')}"`
}

function createCsvRow(values: readonly CsvValue[]): string {
  return values.map(escapeCsvValue).join(',')
}

export function generateMeasurementCsv(data: ExaminationExportData): Blob {
  const { measurement } = data

  const rows = [createCsvRow(CSV_HEADERS)]

  const sharedValues: CsvValue[] = [
    data.exportedAt,
    data.earSide,
    data.imageName,
    data.imageWidth,
    data.imageHeight,
    measurement.membraneArea,
    measurement.perforatedArea,
    measurement.remainingArea,
    measurement.perforationPercentage,
    measurement.remainingPercentage,
    measurement.perforationCount,
  ]

  const annotationsById = new Map(data.annotations.map((annotation) => [annotation.id, annotation]))

  for (const [index, perforation] of measurement.perforations.entries()) {
    const annotation = annotationsById.get(perforation.annotationId)

    if (!annotation || annotation.target !== 'perforation') {
      throw new Error('The measurement does not match the exported annotations.')
    }

    rows.push(
      createCsvRow([
        ...sharedValues,
        index + 1,
        perforation.annotationId,
        annotation.type,
        perforation.area,
        perforation.percentage,
      ]),
    )
  }

  const content = `\uFEFF${rows.join('\r\n')}\r\n`

  return new Blob([content], {
    type: 'text/csv;charset=utf-8',
  })
}
