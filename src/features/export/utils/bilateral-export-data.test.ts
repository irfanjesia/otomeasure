import { describe, expect, it } from 'vitest'

import { createAudiometryInformation } from '@/features/audiometry/utils/audiometry'
import { createExaminationInformation } from '@/features/examination/utils/examination-information'

import type { ExaminationSummaryData } from '@/features/examination/utils/examination-summary'

import { createExportFixture } from './__tests__/fixtures'
import { createBilateralExaminationExportData } from './export-data'

function createSummary(): ExaminationSummaryData {
  const left = createExportFixture('left.png')
  const right = createExportFixture('right.png')

  right.examination.earSide = 'right'

  return {
    earSide: 'bilateral',
    information: createExaminationInformation(new Date(2026, 11, 9)),
    audiometry: createAudiometryInformation(),
    ears: [left, right],
  }
}

describe('createBilateralExaminationExportData', () => {
  it('creates ordered independent snapshots with a shared timestamp and findings', () => {
    const summary = createSummary()

    summary.ears.reverse()
    summary.information.patient.initials = ' ab '
    summary.audiometry.status = 'performed'
    summary.audiometry.left.classification = 'conductive'
    summary.audiometry.left.degree = 'moderate'
    summary.audiometry.right.classification = 'normal'
    summary.audiometry.notes = ' observations '

    const data = createBilateralExaminationExportData(summary)

    if (!data) throw new Error('Expected bilateral export data.')

    expect(data.earSide).toBe('bilateral')
    expect(data.ears.map((ear) => ear.earSide)).toEqual(['left', 'right'])
    expect(data.ears.map((ear) => ear.imageName)).toEqual(['left.png', 'right.png'])
    expect(data.ears.every((ear) => ear.exportedAt === data.exportedAt)).toBe(true)
    expect(data.information.patient.initials).toBe('AB')
    expect(data.audiometry.left.degree).toBe('moderate')
    expect(data.audiometry.right.classification).toBe('normal')
    expect(data.audiometry.notes).toBe('observations')

    summary.ears[1].annotations[0].id = 'changed'
    summary.audiometry.left.degree = 'severe'
    summary.information.patient.initials = 'CD'

    expect(data.ears[0].annotations[0].id).toBe('membrane')
    expect(data.audiometry.left.degree).toBe('moderate')
    expect(data.information.patient.initials).toBe('AB')
  })

  it('allows skipped audiometry', () => {
    const data = createBilateralExaminationExportData(createSummary())

    expect(data?.audiometry.status).toBe('not-recorded')
    expect(data?.ears).toHaveLength(2)
  })

  it('rejects missing or duplicate ears', () => {
    const summary = createSummary()

    summary.ears[1].examination.earSide = 'left'
    expect(createBilateralExaminationExportData(summary)).toBeNull()

    summary.ears.pop()
    expect(createBilateralExaminationExportData(summary)).toBeNull()
  })

  it('rejects an incomplete measurement on either ear', () => {
    for (const index of [0, 1]) {
      const summary = createSummary()

      summary.ears[index].measurement = { status: 'awaiting-membrane' }
      expect(createBilateralExaminationExportData(summary)).toBeNull()
    }
  })

  it('rejects invalid shared patient information', () => {
    const summary = createSummary()

    summary.information.patient.age = -1
    expect(createBilateralExaminationExportData(summary)).toBeNull()
  })

  it.each(['left', 'right'] as const)(
    'exports performed audiometry with only the %s ear assessed',
    (side) => {
      const summary = createSummary()
      summary.audiometry.status = 'performed'
      summary.audiometry[side].classification = 'normal'

      const data = createBilateralExaminationExportData(summary)
      const otherSide = side === 'left' ? 'right' : 'left'

      expect(data?.audiometry.status).toBe('performed')
      expect(data?.audiometry[side].classification).toBe('normal')
      expect(data?.audiometry[otherSide]).toEqual({ classification: null, degree: null })
      expect(data?.ears).toHaveLength(2)
    },
  )

  it('rejects performed audiometry when neither ear is assessed', () => {
    const summary = createSummary()
    summary.audiometry.status = 'performed'

    expect(createBilateralExaminationExportData(summary)).toBeNull()
  })

  it('rejects a unilateral summary', () => {
    const summary = createSummary()

    summary.earSide = 'left'
    expect(createBilateralExaminationExportData(summary)).toBeNull()
  })
})
