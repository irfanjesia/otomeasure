import { describe, expect, it } from 'vitest'

import { createCombinedExportFixture, createEllipseExportFixture } from './__tests__/fixtures'
import { generateMeasurementCsv } from './csv-export'

import type { BilateralExaminationExportData } from '../types/export'

describe('generateMeasurementCsv', () => {
  it('generates a CSV blob with the correct MIME type', () => {
    const { data } = createCombinedExportFixture()

    const blob = generateMeasurementCsv(data)

    expect(blob.type).toBe('text/csv;charset=utf-8')
    expect(blob.size).toBeGreaterThan(0)
  })

  it('includes a UTF-8 byte order mark', async () => {
    const { data } = createCombinedExportFixture()

    const blob = generateMeasurementCsv(data)

    const bytes = new Uint8Array(await blob.arrayBuffer())

    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf])
  })

  it('includes the expected CSV headers', async () => {
    const { data } = createCombinedExportFixture()

    const content = await generateMeasurementCsv(data).text()

    const [header] = content.split('\r\n')

    expect(header).toBe(
      [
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
      ]
        .map((value) => `"${value}"`)
        .join(','),
    )
  })

  it('creates one data row per perforation', async () => {
    const { data } = createCombinedExportFixture()

    const content = await generateMeasurementCsv(data).text()

    const rows = content.trimEnd().split('\r\n')

    expect(rows).toHaveLength(3)
  })

  it('exports accurate measurement values', async () => {
    const { data } = createCombinedExportFixture()

    const content = await generateMeasurementCsv(data).text()

    const [, firstRow, secondRow] = content.split('\r\n')

    const sharedValues = '"","","","","2026-12-09","left","left",25,75,20000,5000,15000,2'

    expect(firstRow.startsWith(`${sharedValues},1,2000,10,`)).toBe(true)
    expect(secondRow.startsWith(`${sharedValues},2,3000,15,`)).toBe(true)
  })

  it('preserves full numerical precision', async () => {
    const fixture = createCombinedExportFixture()

    const data = {
      ...fixture.data,
      ...createEllipseExportFixture(),
    }

    const content = await generateMeasurementCsv(data).text()

    expect(content).toContain(String(data.measurement.membraneArea))
    expect(content).toContain(String(data.measurement.perforatedArea))
  })

  it('does not export technical image or annotation identifiers', async () => {
    const { data } = createCombinedExportFixture('private-image.png')

    const content = await generateMeasurementCsv(data).text()

    expect(content).not.toContain('private-image.png')
    expect(content).not.toContain('"p1"')
    expect(content).not.toContain('"polygon"')
  })

  it('preserves Unicode notes', async () => {
    const { data } = createCombinedExportFixture()
    data.information.notes = '耳 examination'

    expect(await generateMeasurementCsv(data).text()).toContain('"耳 examination"')
  })

  it('rejects non-finite numerical values', () => {
    const { data } = createCombinedExportFixture()

    data.measurement.membraneArea = Number.NaN

    expect(() => generateMeasurementCsv(data)).toThrow('non-finite numerical value')
  })

  it('rejects measurements with missing annotations', () => {
    const { data } = createCombinedExportFixture()

    data.annotations = data.annotations.filter((annotation) => annotation.id !== 'p1')

    expect(() => generateMeasurementCsv(data)).toThrow('does not match the exported annotations')
  })

  it('includes patient information and examination notes', async () => {
    const { data } = createCombinedExportFixture()

    data.information.patient.initials = 'AB'
    data.information.patient.age = 28
    data.information.patient.sex = 'male'
    data.information.notes = 'Examination observations'

    const content = await generateMeasurementCsv(data).text()

    expect(content).toContain('"AB",28,"years","male","2026-12-09"')
    expect(content).toContain('"Examination observations"')
  })

  it.each(['left', 'right'] as const)(
    'includes audiometry findings only for the examined %s ear',
    async (earSide) => {
      const { data } = createCombinedExportFixture()

      data.earSide = earSide
      data.audiometry.status = 'performed'
      data.audiometry.right.classification = 'normal'
      data.audiometry.left.classification = 'conductive'
      data.audiometry.left.degree = 'moderate'
      data.audiometry.notes = 'Audiometry observations'

      const content = await generateMeasurementCsv(data).text()

      const expected =
        earSide === 'left'
          ? '"performed","conductive","moderate","","Audiometry observations"'
          : '"performed","normal","","","Audiometry observations"'

      expect(content).toContain(expected)
    },
  )

  it('exports missing optional information as empty values', async () => {
    const { data } = createCombinedExportFixture()

    const content = await generateMeasurementCsv(data).text()

    expect(content).toContain('"","","","","2026-12-09","left","left"')
  })

  it('preserves a patient age of zero', async () => {
    const { data } = createCombinedExportFixture()

    data.information.patient.initials = 'AB'
    data.information.patient.age = 0
    data.information.patient.ageUnit = 'months'

    const content = await generateMeasurementCsv(data).text()

    expect(content).toContain('"AB",0,"months"')
  })

  it('preserves commas, quotes and line breaks in examination notes', async () => {
    const { data } = createCombinedExportFixture()

    data.information.notes = 'First observation, "left ear"\nSecond observation'

    const content = await generateMeasurementCsv(data).text()

    expect(content).toContain('"First observation, ""left ear""\nSecond observation"')
  })

  it.each(['=1+1', '+1+1', '-1+1', '@SUM(1)', ' =1+1', '\t=1+1', '＝1+1'])(
    'mitigates formula injection in examination notes: %s',
    async (notes) => {
      const { data } = createCombinedExportFixture()

      data.information.notes = notes
      data.audiometry.notes = notes

      const content = await generateMeasurementCsv(data).text()

      const escapedValue = `"'${notes}"`

      expect(content).toContain(escapedValue)

      // Both notes appear once per perforation.
      expect(content.split(escapedValue)).toHaveLength(5)
    },
  )

  it('mitigates formula injection in patient initials', async () => {
    const { data } = createCombinedExportFixture()

    data.information.patient.initials = '=AB'

    const content = await generateMeasurementCsv(data).text()

    expect(content).toContain(`"'=AB"`)
  })

  it('omits repetitive measurement limitations from CSV rows', async () => {
    const { data } = createCombinedExportFixture()

    const content = await generateMeasurementCsv(data).text()

    expect(content).not.toContain('measurement_basis')
    expect(content).not.toContain(
      'Projected two-dimensional image areas; not physical surface areas.',
    )
  })

  it.each(['not-recorded', 'not-performed', 'unavailable'] as const)(
    'excludes audiometry findings for status %s',
    async (status) => {
      const { data } = createCombinedExportFixture()

      data.audiometry.status = status
      data.audiometry.left.classification = 'conductive'
      data.audiometry.left.degree = 'moderate'
      data.audiometry.right.classification = 'normal'
      data.audiometry.notes = 'Audiometry observations'

      const content = await generateMeasurementCsv(data).text()

      expect(content).toContain(`"${status}","","","","Audiometry observations"`)
    },
  )
})

describe('bilateral CSV export', () => {
  function createBilateralFixture(): BilateralExaminationExportData {
    const { data: left } = createCombinedExportFixture('left.png')
    const right = {
      ...createEllipseExportFixture(),
      earSide: 'right' as const,
      imageName: 'right.png',
    }

    left.audiometry.status = 'performed'
    left.audiometry.left.classification = 'conductive'
    left.audiometry.left.degree = 'moderate'
    left.audiometry.right.classification = 'normal'

    return {
      earSide: 'bilateral',
      exportedAt: left.exportedAt,
      information: left.information,
      audiometry: left.audiometry,
      ears: [right, left],
    }
  }

  it('preserves the unilateral schema and exports independent ear rows in order', async () => {
    const data = createBilateralFixture()
    const [header, leftFirst, leftSecond, right] = (await generateMeasurementCsv(data).text())
      .trimEnd()
      .split('\r\n')
    const unilateral = await generateMeasurementCsv(createCombinedExportFixture().data).text()

    expect(header).toBe(unilateral.split('\r\n')[0])
    expect(leftFirst).toContain('"bilateral","left",25,75,20000,5000,15000,2,1,2000,10,')
    expect(leftSecond).toContain(',2,2,3000,15,')
    expect(right).toContain('"bilateral","right",')
    expect(leftFirst).toContain('"performed","conductive","moderate"')
    expect(right).toContain('"performed","normal",""')
    expect(right).toContain(`,1,1,${data.ears[0].measurement.perforations[0].area},`)
    expect((await generateMeasurementCsv(data).text()).trimEnd().split('\r\n')).toHaveLength(4)
  })

  it('preserves otoscopy rows for an ear with no audiometry assessment', async () => {
    const data = createBilateralFixture()
    data.audiometry.right.classification = null
    data.audiometry.right.degree = 'moderate'

    const [, leftFirst, , right] = (await generateMeasurementCsv(data).text())
      .trimEnd()
      .split('\r\n')

    expect(leftFirst).toContain('"performed","conductive","moderate"')
    expect(right).toContain('"performed","not-assessed",""')
    expect(right).toContain('"bilateral","right"')
    expect(right).not.toContain('"not-assessed","moderate"')
  })

  it('uses shared encounter metadata for every row, not stale ear snapshots', async () => {
    const data = createBilateralFixture()
    data.information = {
      ...data.information,
      patient: { initials: 'XY', age: 40, ageUnit: 'years', sex: 'female' },
      notes: 'Shared examination observations',
    }
    data.audiometry = {
      ...data.audiometry,
      left: { classification: null, degree: null },
      right: { classification: 'mixed', degree: 'severe' },
      notes: 'Shared audiometry observations',
    }
    data.exportedAt = '2026-12-16T13:00:00.000Z'

    const [, ...rows] = (await generateMeasurementCsv(data).text()).trimEnd().split('\r\n')

    expect(rows).toHaveLength(3)
    for (const row of rows) {
      expect(row).toContain('"XY",40,"years","female"')
      expect(row).toContain('"Shared examination observations","Shared audiometry observations"')
      expect(row.endsWith('"2026-12-16T13:00:00.000Z"')).toBe(true)
    }
    expect(rows[0]).toContain('"performed","not-assessed",""')
    expect(rows[1]).toContain('"performed","not-assessed",""')
    expect(rows[2]).toContain('"performed","mixed","severe"')
  })

  it('preserves both maximum-length notes in every bilateral row', async () => {
    const data = createBilateralFixture()
    const examinationNotes = 'Examination '.repeat(100).slice(0, 1000)
    const audiometryNotes = 'Audiometry '.repeat(100).slice(0, 1000)
    data.information.notes = examinationNotes
    data.audiometry.notes = audiometryNotes

    const [, ...rows] = (await generateMeasurementCsv(data).text()).trimEnd().split('\r\n')

    expect(rows).toHaveLength(3)
    for (const row of rows) {
      expect(row).toContain(`"${examinationNotes}","${audiometryNotes}"`)
    }
  })

  it('rejects duplicate ears', () => {
    const data = createBilateralFixture()
    data.ears[0].earSide = 'left'

    expect(() => generateMeasurementCsv(data)).toThrow('Missing or duplicate examination ears')
  })

  it('rejects invalid measurements on the second ear', () => {
    const data = createBilateralFixture()
    data.ears[0].measurement.membraneArea = Number.NaN

    expect(() => generateMeasurementCsv(data)).toThrow('non-finite numerical value')
  })
})
