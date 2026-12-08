import { describe, expect, it } from 'vitest'

import {
  createEllipseExportFixture,
  createExportFixture,
  TEST_TIMESTAMP,
} from './__tests__/fixtures'
import { generateMeasurementCsv } from './csv-export'

describe('generateMeasurementCsv', () => {
  it('generates a CSV blob with the correct MIME type', () => {
    const { data } = createExportFixture()

    const blob = generateMeasurementCsv(data)

    expect(blob.type).toBe('text/csv;charset=utf-8')
    expect(blob.size).toBeGreaterThan(0)
  })

  it('includes a UTF-8 byte order mark', async () => {
    const { data } = createExportFixture()

    const blob = generateMeasurementCsv(data)

    const bytes = new Uint8Array(await blob.arrayBuffer())

    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf])
  })

  it('includes the expected CSV headers', async () => {
    const { data } = createExportFixture()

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
      ]
        .map((value) => `"${value}"`)
        .join(','),
    )
  })

  it('creates one data row per perforation', async () => {
    const { data } = createExportFixture()

    const content = await generateMeasurementCsv(data).text()

    const rows = content.trimEnd().split('\r\n')

    expect(rows).toHaveLength(3)
  })

  it('exports accurate measurement values', async () => {
    const { data } = createExportFixture()

    const content = await generateMeasurementCsv(data).text()

    const [, firstRow, secondRow] = content.split('\r\n')

    const sharedValues =
      `"${TEST_TIMESTAMP}","left","examination.png",` + '500,500,20000,5000,15000,25,75,2'

    expect(firstRow).toBe(`${sharedValues},1,"p1","polygon",2000,10`)

    expect(secondRow).toBe(`${sharedValues},2,"p2","polygon",3000,15`)
  })

  it('preserves full numerical precision', async () => {
    const data = createEllipseExportFixture()

    const content = await generateMeasurementCsv(data).text()

    expect(content).toContain(String(data.measurement.membraneArea))

    expect(content).toContain(String(data.measurement.perforatedArea))
  })

  it('escapes commas and quotes in image filenames', async () => {
    const { data } = createExportFixture('examination, "left".png')

    const content = await generateMeasurementCsv(data).text()

    expect(content).toContain('"examination, ""left"".png"')
  })

  it('preserves Unicode filenames', async () => {
    const { data } = createExportFixture('耳-examination.png')

    const content = await generateMeasurementCsv(data).text()

    expect(content).toContain('"耳-examination.png"')
  })

  it.each(['=1+1.png', '+1+1.png', '-1+1.png', '@SUM(1).png', ' =1+1.png', '\t=1+1.png'])(
    'protects against formula injection: %s',
    async (name) => {
      const { data } = createExportFixture(name)

      const content = await generateMeasurementCsv(data).text()

      expect(content).toContain(`"'${name}"`)
    },
  )

  it('rejects non-finite numerical values', () => {
    const { data } = createExportFixture()

    data.measurement.membraneArea = Number.NaN

    expect(() => generateMeasurementCsv(data)).toThrow('non-finite numerical value')
  })

  it('rejects measurements with missing annotations', () => {
    const { data } = createExportFixture()

    data.annotations = data.annotations.filter((annotation) => annotation.id !== 'p1')

    expect(() => generateMeasurementCsv(data)).toThrow('does not match the exported annotations')
  })
})
