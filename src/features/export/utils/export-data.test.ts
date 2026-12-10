import { describe, expect, it } from 'vitest'

import { createAudiometryInformation } from '@/features/audiometry/utils/audiometry'
import { createExaminationInformation } from '@/features/examination/utils/examination-information'

import { createExportFixture } from './__tests__/fixtures'
import { createCombinedExaminationExportData, createExaminationExportData } from './export-data'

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

describe('createCombinedExaminationExportData', () => {
  function createCombinedExportFixture() {
    const fixture = createExportFixture()

    const information = createExaminationInformation(new Date(2026, 11, 9))
    const audiometry = createAudiometryInformation()

    return {
      ...fixture,
      information,
      audiometry,
    }
  }

  it.each(['left', 'right'] as const)(
    'includes patient information and audiometry findings for the %s ear',
    (earSide) => {
      const { examination, annotations, measurement, information, audiometry } =
        createCombinedExportFixture()

      const otherEarSide = earSide === 'left' ? 'right' : 'left'

      examination.earSide = earSide

      information.patient.initials = 'AB'
      information.patient.age = 28
      information.patient.sex = 'male'
      information.notes = 'Examination observations'

      audiometry.status = 'performed'
      audiometry[earSide].classification = 'conductive'
      audiometry[earSide].degree = 'moderate'
      audiometry[otherEarSide].classification = 'normal'
      audiometry.notes = 'Audiometry observations'

      const data = createCombinedExaminationExportData(
        examination,
        annotations,
        measurement,
        information,
        audiometry,
      )

      expect(data).not.toBeNull()
      expect(data?.earSide).toBe(earSide)
      expect(data?.information).toEqual(information)

      expect(data?.audiometry).toEqual({
        ...audiometry,
        [otherEarSide]: {
          classification: null,
          degree: null,
        },
      })

      expect(audiometry[otherEarSide].classification).toBe('normal')
      expect(data?.measurement.perforationPercentage).toBe(25)
    },
  )

  it('allows optional information and skipped audiometry', () => {
    const { examination, annotations, measurement, information, audiometry } =
      createCombinedExportFixture()

    const data = createCombinedExaminationExportData(
      examination,
      annotations,
      measurement,
      information,
      audiometry,
    )

    expect(data).not.toBeNull()
    expect(data?.information.patient.initials).toBe('')
    expect(data?.information.patient.age).toBeNull()
    expect(data?.audiometry.status).toBe('not-recorded')
  })

  it('normalizes patient initials and examination notes', () => {
    const { examination, annotations, measurement, information, audiometry } =
      createCombinedExportFixture()

    information.patient.initials = '  ab  '
    information.notes = '  Examination observations  '
    audiometry.notes = '  Audiometry observations  '

    const data = createCombinedExaminationExportData(
      examination,
      annotations,
      measurement,
      information,
      audiometry,
    )

    expect(data?.information.patient.initials).toBe('AB')
    expect(data?.information.notes).toBe('Examination observations')
    expect(data?.audiometry.notes).toBe('Audiometry observations')
  })

  it('rejects invalid patient information', () => {
    const { examination, annotations, measurement, information, audiometry } =
      createCombinedExportFixture()

    information.patient.age = -1

    expect(
      createCombinedExaminationExportData(
        examination,
        annotations,
        measurement,
        information,
        audiometry,
      ),
    ).toBeNull()
  })

  it('rejects invalid audiometry findings', () => {
    const { examination, annotations, measurement, information, audiometry } =
      createCombinedExportFixture()

    audiometry.status = 'performed'

    expect(
      createCombinedExaminationExportData(
        examination,
        annotations,
        measurement,
        information,
        audiometry,
      ),
    ).toBeNull()
  })

  it('rejects incomplete measurements', () => {
    const { examination, annotations, information, audiometry } = createCombinedExportFixture()

    expect(
      createCombinedExaminationExportData(
        examination,
        annotations,
        { status: 'awaiting-membrane' },
        information,
        audiometry,
      ),
    ).toBeNull()
  })

  it('creates independent information and audiometry snapshots', () => {
    const { examination, annotations, measurement, information, audiometry } =
      createCombinedExportFixture()

    information.patient.initials = 'AB'
    audiometry.status = 'performed'
    audiometry.left.classification = 'conductive'
    audiometry.left.degree = 'moderate'

    const data = createCombinedExaminationExportData(
      examination,
      annotations,
      measurement,
      information,
      audiometry,
    )

    expect(data).not.toBeNull()
    expect(data?.information.patient).not.toBe(information.patient)
    expect(data?.audiometry.left).not.toBe(audiometry.left)

    information.patient.initials = 'CD'
    audiometry.left.degree = 'severe'

    expect(data?.information.patient.initials).toBe('AB')
    expect(data?.audiometry.left.degree).toBe('moderate')
  })

  it.each(['left', 'right'] as const)(
    'rejects export when only the opposite of the %s ear has findings',
    (earSide) => {
      const { examination, annotations, measurement, information, audiometry } =
        createCombinedExportFixture()

      const otherEarSide = earSide === 'left' ? 'right' : 'left'

      examination.earSide = earSide
      audiometry.status = 'performed'
      audiometry[otherEarSide].classification = 'normal'

      expect(
        createCombinedExaminationExportData(
          examination,
          annotations,
          measurement,
          information,
          audiometry,
        ),
      ).toBeNull()
    },
  )
})
