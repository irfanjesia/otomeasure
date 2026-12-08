import { describe, expect, it } from 'vitest'

import { calculateMeasurement } from './measurement'
import { translateAnnotation } from './geometry'

import { createEllipse, createPolygon, createRectangle } from './__tests__/fixtures'

describe('calculateMeasurement', () => {
  const membrane = createRectangle('membrane', 'membrane', 50, 50, 200, 100)

  it('awaits the membrane when annotations are empty', () => {
    expect(calculateMeasurement([], 500, 500)).toEqual({
      status: 'awaiting-membrane',
    })
  })

  it('awaits perforation when only the membrane exists', () => {
    expect(calculateMeasurement([membrane], 500, 500)).toEqual({
      status: 'awaiting-perforation',
    })
  })

  it('calculates a single perforation percentage', () => {
    const perforation = createRectangle('p1', 'perforation', 60, 60, 50, 40)

    const result = calculateMeasurement([membrane, perforation], 500, 500)

    expect(result).toEqual({
      status: 'ready',
      data: {
        membraneArea: 20000,
        perforatedArea: 2000,
        remainingArea: 18000,
        perforationPercentage: 10,
        remainingPercentage: 90,
        perforationCount: 1,
        perforations: [
          {
            annotationId: 'p1',
            area: 2000,
            percentage: 10,
          },
        ],
      },
    })
  })

  it('calculates multiple perforation percentages', () => {
    const first = createRectangle('p1', 'perforation', 60, 60, 50, 40)

    const second = createRectangle('p2', 'perforation', 150, 60, 50, 60)

    const result = calculateMeasurement([membrane, first, second], 500, 500)

    expect(result.status).toBe('ready')

    if (result.status !== 'ready') {
      throw new Error('Expected a valid measurement')
    }

    expect(result.data.membraneArea).toBe(20000)
    expect(result.data.perforatedArea).toBe(5000)
    expect(result.data.remainingArea).toBe(15000)
    expect(result.data.perforationPercentage).toBeCloseTo(25)
    expect(result.data.remainingPercentage).toBeCloseTo(75)
    expect(result.data.perforationCount).toBe(2)

    expect(result.data.perforations[0].percentage).toBeCloseTo(10)
    expect(result.data.perforations[1].percentage).toBeCloseTo(15)
  })

  it('calculates concentric circle measurements', () => {
    const circularMembrane = createEllipse('membrane', 'membrane', 250, 250, 100)

    const perforation = createEllipse('p1', 'perforation', 250, 250, 50)

    const result = calculateMeasurement([circularMembrane, perforation], 500, 500)

    if (result.status !== 'ready') {
      throw new Error('Expected a valid measurement')
    }

    expect(result.data.perforationPercentage).toBeCloseTo(25, 8)
    expect(result.data.remainingPercentage).toBeCloseTo(75, 8)
  })

  it('rejects multiple membranes', () => {
    const secondMembrane = createEllipse('membrane-2', 'membrane', 250, 250, 100)

    expect(calculateMeasurement([membrane, secondMembrane], 500, 500)).toEqual({
      status: 'invalid',
      issues: [{ type: 'multiple-membranes' }],
    })
  })

  it('rejects self-intersecting annotations', () => {
    const perforation = createPolygon('p1', 'perforation', [
      { x: 60, y: 60 },
      { x: 100, y: 100 },
      { x: 60, y: 100 },
      { x: 100, y: 60 },
    ])

    expect(calculateMeasurement([membrane, perforation], 500, 500)).toEqual({
      status: 'invalid',
      issues: [
        {
          type: 'invalid-annotation',
          annotationId: 'p1',
          error: 'self-intersection',
        },
      ],
    })
  })

  it('rejects perforations outside the membrane', () => {
    const perforation = createRectangle('p1', 'perforation', 230, 100, 50, 30)

    expect(calculateMeasurement([membrane, perforation], 500, 500)).toEqual({
      status: 'invalid',
      issues: [
        {
          type: 'perforation-outside-membrane',
          annotationId: 'p1',
        },
      ],
    })
  })

  it('rejects overlapping perforations', () => {
    const first = createRectangle('p1', 'perforation', 60, 60, 50, 50)

    const second = createRectangle('p2', 'perforation', 80, 80, 50, 50)

    expect(calculateMeasurement([membrane, first, second], 500, 500)).toEqual({
      status: 'invalid',
      issues: [
        {
          type: 'overlapping-perforations',
          annotationIds: ['p1', 'p2'],
        },
      ],
    })
  })

  it('preserves measurements after translating all annotations', () => {
    const perforation = createRectangle('p1', 'perforation', 60, 60, 50, 40)

    const annotations = [membrane, perforation]

    const translated = annotations.map((annotation) =>
      translateAnnotation(annotation, {
        x: 50,
        y: 50,
      }),
    )

    expect(calculateMeasurement(translated, 500, 500)).toEqual(
      calculateMeasurement(annotations, 500, 500),
    )
  })

  it('withholds measurements when containment is uncertain', () => {
    const perforation = createEllipse('p1', 'perforation', 70, 100, 20)

    expect(calculateMeasurement([membrane, perforation], 500, 500)).toEqual({
      status: 'invalid',
      issues: [
        {
          type: 'uncertain-containment',
          annotationId: 'p1',
        },
      ],
    })
  })

  it('preserves measurement accuracy with dense polygon boundaries', () => {
    const pointCount = 1000

    const membranePoints = Array.from({ length: pointCount }, (_, index) => {
      const angle = (index / pointCount) * Math.PI * 2

      return {
        x: 250 + 200 * Math.cos(angle),
        y: 250 + 200 * Math.sin(angle),
      }
    })

    const perforationPoints = membranePoints.map((point) => ({
      x: 250 + (point.x - 250) * 0.5,
      y: 250 + (point.y - 250) * 0.5,
    }))

    const membrane = createPolygon('membrane', 'membrane', membranePoints)

    const perforation = createPolygon('p1', 'perforation', perforationPoints)

    const result = calculateMeasurement([membrane, perforation], 500, 500)

    expect(result.status).toBe('ready')

    if (result.status !== 'ready') {
      throw new Error('Expected a valid measurement')
    }

    expect(result.data.perforationPercentage).toBeCloseTo(25, 8)
    expect(result.data.remainingPercentage).toBeCloseTo(75, 8)
  })
})
