import type { BilateralExaminationExportData, CombinedExaminationExportData } from '../types/export'

const CSV_HEADERS = [
  'patient_initials',
  'patient_age',
  'patient_age_unit',
  'patient_sex',
  'examination_date',
  'examination_side',
  'ear_side',
  'total_perforation_percentage',
  'remaining_percentage',
  'membrane_area_px2',
  'total_perforated_area_px2',
  'remaining_area_px2',
  'perforation_count',
  'perforation_number',
  'perforation_area_px2',
  'perforation_percentage',
  'audiometry_status',
  'hearing_classification',
  'hearing_loss_degree',
  'examination_notes',
  'audiometry_notes',
  'exported_at',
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
  const safeValue = /^[\s\uFEFF]*[=+\-@＝＋－＠]|^[\t\r\n]/.test(value) ? `'${value}` : value

  return `"${safeValue.replaceAll('"', '""')}"`
}

function createCsvRow(values: readonly CsvValue[]): string {
  return values.map(escapeCsvValue).join(',')
}

function createMeasurementRows(
  data: CombinedExaminationExportData,
  examinationSide: CombinedExaminationExportData['earSide'] | 'bilateral',
): string[] {
  const { measurement, information, audiometry } = data
  const { patient } = information

  const hearing = audiometry[data.earSide]
  const performed = audiometry.status === 'performed'
  const classification = performed ? (hearing.classification ?? 'not-assessed') : ''
  const degree =
    performed && hearing.classification && hearing.classification !== 'normal'
      ? (hearing.degree ?? '')
      : ''

  const rows: string[] = []

  const sharedValues: CsvValue[] = [
    patient.initials,
    patient.age ?? '',
    patient.age === null ? '' : patient.ageUnit,
    patient.sex ?? '',
    information.examinationDate,
    examinationSide,
    data.earSide,
    measurement.perforationPercentage,
    measurement.remainingPercentage,
    measurement.membraneArea,
    measurement.perforatedArea,
    measurement.remainingArea,
    measurement.perforationCount,
  ]

  const examinationValues: CsvValue[] = [
    audiometry.status,
    classification,
    degree,
    information.notes,
    audiometry.notes,
    data.exportedAt,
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
        ...createMeasurementRows(
          {
            ...ear,
            exportedAt: data.exportedAt,
            information: data.information,
            audiometry: data.audiometry,
          },
          data.earSide,
        ),
      )
    }
  } else {
    rows.push(...createMeasurementRows(data, data.earSide))
  }

  const content = `\uFEFF${rows.join('\r\n')}\r\n`

  return new Blob([content], {
    type: 'text/csv;charset=utf-8',
  })
}
