import { describe, expect, it } from 'vitest'

import {
  createCombinedExportFixture,
  createEllipseExportFixture,
  TEST_TIMESTAMP,
} from './__tests__/fixtures'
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

    const sharedValues =
      `"${TEST_TIMESTAMP}","left","examination.png",` + '500,500,20000,5000,15000,25,75,2'

    expect(firstRow.startsWith(`${sharedValues},1,"p1","polygon",2000,10,`)).toBe(true)
    expect(secondRow.startsWith(`${sharedValues},2,"p2","polygon",3000,15,`)).toBe(true)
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

  it('escapes commas and quotes in image filenames', async () => {
    const { data } = createCombinedExportFixture('examination, "left".png')

    const content = await generateMeasurementCsv(data).text()

    expect(content).toContain('"examination, ""left"".png"')
  })

  it('preserves Unicode filenames', async () => {
    const { data } = createCombinedExportFixture('耳-examination.png')

    const content = await generateMeasurementCsv(data).text()

    expect(content).toContain('"耳-examination.png"')
  })

  it.each(['=1+1.png', '+1+1.png', '-1+1.png', '@SUM(1).png', ' =1+1.png', '\t=1+1.png'])(
    'protects against formula injection: %s',
    async (name) => {
      const { data } = createCombinedExportFixture(name)

      const content = await generateMeasurementCsv(data).text()

      expect(content).toContain(`"'${name}"`)
    },
  )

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

    expect(content).toContain('"2026-12-09","AB",28,"years","male","Examination observations"')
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
          ? '"performed","","","conductive","moderate","Audiometry observations"'
          : '"performed","normal","","","","Audiometry observations"'

      expect(content).toContain(expected)
    },
  )

  it('exports missing optional information as empty values', async () => {
    const { data } = createCombinedExportFixture()

    const content = await generateMeasurementCsv(data).text()

    expect(content).toContain('"2026-12-09","","","","","","not-recorded","","","","",""')
  })

  it('preserves a patient age of zero', async () => {
    const { data } = createCombinedExportFixture()

    data.information.patient.initials = 'AB'
    data.information.patient.age = 0
    data.information.patient.ageUnit = 'months'

    const content = await generateMeasurementCsv(data).text()

    expect(content).toContain('"2026-12-09","AB",0,"months"')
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

  it('includes the measurement limitations', async () => {
    const { data } = createCombinedExportFixture()

    const content = await generateMeasurementCsv(data).text()

    expect(content).toContain('Projected two-dimensional image areas; not physical surface areas.')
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

      expect(content).toContain(`"${status}","","","","","Audiometry observations"`)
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
    expect(leftFirst).toContain(
      `"${TEST_TIMESTAMP}","left","left.png",500,500,20000,5000,15000,25,75,2,1,`,
    )
    expect(leftSecond).toContain('25,75,2,2,"p2"')
    expect(right).toContain(`"${TEST_TIMESTAMP}","right","right.png",500,500,`)
    expect(right).toContain(',1,1,"p1","ellipse",')
    expect(leftFirst).toContain('"performed","","","conductive","moderate"')
    expect(right).toContain('"performed","normal","","",""')
    expect((await generateMeasurementCsv(data).text()).trimEnd().split('\r\n')).toHaveLength(4)
  })

  it('preserves otoscopy rows for an ear with no audiometry assessment', async () => {
    const data = createBilateralFixture()
    data.audiometry.right.classification = null

    const [, leftFirst, , right] = (await generateMeasurementCsv(data).text())
      .trimEnd()
      .split('\r\n')

    expect(leftFirst).toContain('"performed","","","conductive","moderate"')
    expect(right).toContain('"performed","","","",""')
    expect(right).toContain('"right"')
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
