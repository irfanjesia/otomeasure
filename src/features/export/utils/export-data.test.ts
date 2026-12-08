import { describe, expect, it } from 'vitest'

import { createExportFixture } from './__tests__/fixtures'
import { createExaminationExportData } from './export-data'

describe('createExaminationExportData', () => {
  it('creates an export snapshot from a valid measurement', () => {
    const { data } = createExportFixture()

    expect(data.earSide).toBe('left')
    expect(data.imageName).toBe('examination.png')
    expect(data.imageWidth).toBe(500)
    expect(data.imageHeight).toBe(500)
    expect(data.annotations).toHaveLength(3)

    expect(data.measurement.membraneArea).toBe(20000)
    expect(data.measurement.perforatedArea).toBe(5000)
    expect(data.measurement.perforationPercentage).toBe(25)
    expect(data.measurement.remainingPercentage).toBe(75)
  })

  it('rejects a missing membrane', () => {
    const { examination } = createExportFixture()

    expect(
      createExaminationExportData(examination, [], {
        status: 'awaiting-membrane',
      }),
    ).toBeNull()
  })

  it('rejects a missing perforation', () => {
    const { examination, annotations } = createExportFixture()

    expect(
      createExaminationExportData(examination, [annotations[0]], {
        status: 'awaiting-perforation',
      }),
    ).toBeNull()
  })

  it('rejects invalid measurements', () => {
    const { examination, annotations } = createExportFixture()

    expect(
      createExaminationExportData(examination, annotations, {
        status: 'invalid',
        issues: [
          {
            type: 'overlapping-perforations',
            annotationIds: ['p1', 'p2'],
          },
        ],
      }),
    ).toBeNull()
  })

  it('creates an independent annotation snapshot', () => {
    const { data, annotations } = createExportFixture()

    expect(data.annotations).not.toBe(annotations)

    expect(data.annotations[0]).not.toBe(annotations[0])

    annotations[0].id = 'modified-membrane'

    expect(data.annotations[0].id).toBe('membrane')
  })

  it('creates an independent measurement snapshot', () => {
    const { data, measurement } = createExportFixture()

    if (measurement.status !== 'ready') {
      throw new Error('Expected a valid measurement.')
    }

    expect(data.measurement).not.toBe(measurement.data)

    expect(data.measurement.perforations).not.toBe(measurement.data.perforations)

    measurement.data.perforations[0].area = 999

    expect(data.measurement.perforations[0].area).toBe(2000)
  })

  it('generates a valid ISO timestamp', () => {
    const { examination, annotations, measurement } = createExportFixture()

    const data = createExaminationExportData(examination, annotations, measurement)

    if (!data) {
      throw new Error('Expected export data.')
    }

    expect(new Date(data.exportedAt).toISOString()).toBe(data.exportedAt)
  })
})
