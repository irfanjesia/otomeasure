import type { BilateralExaminationExportData, CombinedExaminationExportData } from '../types/export'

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
  'examination_date',
  'patient_initials',
  'patient_age',
  'patient_age_unit',
  'patient_sex',
  'examination_notes',
  'audiometry_status',
  'right_hearing_classification',
  'right_hearing_loss_degree',
  'left_hearing_classification',
  'left_hearing_loss_degree',
  'audiometry_notes',
  'measurement_basis',
] as const

const MEASUREMENT_BASIS = 'Projected two-dimensional image areas; not physical surface areas.'

type CsvValue = string | number

function escapeCsvValue(value: CsvValue): string {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error('CSV export contains a non-finite numerical value.')
    }

    return String(value)
  }

  // Prevent spreadsheet applications from interpreting text as formulas.
  const safeValue = /^[\s\uFEFF]*[=+\-@＝＋－＠]|^[\t\r\n]/.test(value) ? `'${value}` : value

  return `"${safeValue.replaceAll('"', '""')}"`
}

function createCsvRow(values: readonly CsvValue[]): string {
  return values.map(escapeCsvValue).join(',')
}

function createMeasurementRows(data: CombinedExaminationExportData): string[] {
  const { measurement, information, audiometry } = data
  const { patient } = information

  const includeRightEar = audiometry.status === 'performed' && data.earSide === 'right'
  const includeLeftEar = audiometry.status === 'performed' && data.earSide === 'left'

  const rows: string[] = []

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

  const examinationValues: CsvValue[] = [
    information.examinationDate,
    patient.initials,
    patient.age ?? '',
    patient.age === null ? '' : patient.ageUnit,
    patient.sex ?? '',
    information.notes,
    audiometry.status,
    includeRightEar ? (audiometry.right.classification ?? '') : '',
    includeRightEar ? (audiometry.right.degree ?? '') : '',
    includeLeftEar ? (audiometry.left.classification ?? '') : '',
    includeLeftEar ? (audiometry.left.degree ?? '') : '',
    audiometry.notes,
    MEASUREMENT_BASIS,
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
        ...examinationValues,
      ]),
    )
  }

  return rows
}

export function generateMeasurementCsv(
  data: CombinedExaminationExportData | BilateralExaminationExportData,
): Blob {
  const rows = [createCsvRow(CSV_HEADERS)]

  if (data.earSide === 'bilateral') {
    const left = data.ears.find((ear) => ear.earSide === 'left')
    const right = data.ears.find((ear) => ear.earSide === 'right')

    if (data.ears.length !== 2 || !left || !right) {
      throw new Error('Missing or duplicate examination ears.')
    }

    for (const ear of [left, right]) {
      rows.push(
        ...createMeasurementRows({
          ...ear,
          exportedAt: data.exportedAt,
          information: data.information,
          audiometry: data.audiometry,
        }),
      )
    }
  } else {
    rows.push(...createMeasurementRows(data))
  }

  const content = `\uFEFF${rows.join('\r\n')}\r\n`

  return new Blob([content], {
    type: 'text/csv;charset=utf-8',
  })
}
