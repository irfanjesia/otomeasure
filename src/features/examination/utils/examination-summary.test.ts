import { describe, expect, it } from 'vitest'

import type { EllipseAnnotation } from '@/features/annotation/types/annotation'

import { createBilateralExaminationData } from './examination-data'
import { createExaminationSummaryData } from './examination-summary'

import type { ExaminationImage } from '../types/examination'

function createImage(name: string, size: number): ExaminationImage {
  return { file: new File(['image'], name, { type: 'image/png' }), width: size, height: size }
}

function createAnnotations(size: number, perforationRadius: number): EllipseAnnotation[] {
  const center = { x: size / 2, y: size / 2 }

  return [
    {
      id: 'membrane',
      target: 'membrane',
      type: 'ellipse',
      center,
      radiusX: size * 0.4,
      radiusY: size * 0.4,
    },
    {
      id: 'perforation',
      target: 'perforation',
      type: 'ellipse',
      center,
      radiusX: perforationRadius,
      radiusY: perforationRadius,
    },
  ]
}

function createExamination() {
  const examination = createBilateralExaminationData()

  examination.ears.left = {
    image: createImage('left.png', 200),
    annotations: createAnnotations(200, 20),
  }
  examination.ears.right = {
    image: createImage('right.png', 400),
    annotations: createAnnotations(400, 80),
  }

  return examination
}

describe('examination summary data', () => {
  it('includes both ears in order with independent measurements and shared information', () => {
    const examination = createExamination()
    const summary = createExaminationSummaryData(examination, 'bilateral')

    expect(summary?.earSide).toBe('bilateral')
    expect(summary?.information).toBe(examination.information)
    expect(summary?.audiometry).toBe(examination.audiometry)
    expect(summary?.ears.map((ear) => ear.examination.earSide)).toEqual(['left', 'right'])
    expect(summary?.ears.map((ear) => ear.examination.image.file.name)).toEqual([
      'left.png',
      'right.png',
    ])

    const left = summary?.ears[0]?.measurement
    const right = summary?.ears[1]?.measurement

    if (left?.status !== 'ready' || right?.status !== 'ready') {
      throw new Error('Expected independent valid measurements')
    }

    expect(left.data.perforationPercentage).toBeCloseTo(6.25)
    expect(right.data.perforationPercentage).toBeCloseTo(25)
  })

  it.each(['left', 'right'] as const)(
    'includes only the %s ear for a unilateral summary',
    (side) => {
      const summary = createExaminationSummaryData(createExamination(), side)

      expect(summary?.ears.map((ear) => ear.examination.earSide)).toEqual([side])
    },
  )

  it('rejects a bilateral summary if either required image is missing', () => {
    const examination = createExamination()
    examination.ears.right.image = null

    expect(createExaminationSummaryData(examination, 'bilateral')).toBeNull()
    expect(createExaminationSummaryData(examination, 'right')).toBeNull()
    expect(createExaminationSummaryData(examination, 'left')).not.toBeNull()
  })

  it('preserves incomplete measurement status instead of reporting zero perforation', () => {
    const examination = createExamination()
    examination.ears.right.annotations = []

    const summary = createExaminationSummaryData(examination, 'bilateral')

    expect(summary?.ears[0]?.measurement.status).toBe('ready')
    expect(summary?.ears[1]?.measurement.status).toBe('awaiting-membrane')
  })
})
