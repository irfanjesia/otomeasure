import { describe, expect, it } from 'vitest'

import {
  doSegmentsIntersect,
  hasSelfIntersection,
  isPointOnSegment,
  validateAnnotationGeometry,
} from './geometry-validation'

import { createEllipse, createPolygon, createRectangle } from './__tests__/fixtures'

describe('doSegmentsIntersect', () => {
  it('detects crossing segments', () => {
    expect(
      doSegmentsIntersect({ x: 0, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }, { x: 100, y: 0 }),
    ).toBe(true)
  })

  it('detects overlapping collinear segments', () => {
    expect(
      doSegmentsIntersect({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 0 }, { x: 150, y: 0 }),
    ).toBe(true)
  })

  it('does not detect separated segments as intersecting', () => {
    expect(
      doSegmentsIntersect({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 0, y: 50 }, { x: 100, y: 50 }),
    ).toBe(false)
  })

  it('detects segments sharing an endpoint', () => {
    expect(
      doSegmentsIntersect({ x: 0, y: 0 }, { x: 100, y: 100 }, { x: 100, y: 100 }, { x: 200, y: 0 }),
    ).toBe(true)
  })

  it('rejects horizontally separated collinear segments', () => {
    expect(
      doSegmentsIntersect({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 101, y: 0 }, { x: 200, y: 0 }),
    ).toBe(false)
  })

  it('rejects vertically separated collinear segments', () => {
    expect(
      doSegmentsIntersect({ x: 0, y: 0 }, { x: 0, y: 100 }, { x: 0, y: 101 }, { x: 0, y: 200 }),
    ).toBe(false)
  })

  it('preserves endpoint intersection tolerance', () => {
    expect(
      doSegmentsIntersect(
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100.0000005, y: 0 },
        { x: 200, y: 0 },
      ),
    ).toBe(true)
  })

  it('rejects non-intersecting segments with overlapping bounds', () => {
    expect(
      doSegmentsIntersect({ x: 0, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 10 }, { x: 90, y: 100 }),
    ).toBe(false)
  })

  it('detects crossing segments with reversed endpoints', () => {
    expect(
      doSegmentsIntersect({ x: 100, y: 100 }, { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 0, y: 100 }),
    ).toBe(true)
  })
})

describe('hasSelfIntersection', () => {
  it('accepts a simple rectangle', () => {
    expect(
      hasSelfIntersection([
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 },
        { x: 0, y: 100 },
      ]),
    ).toBe(false)
  })

  it('detects a bow-tie polygon', () => {
    expect(
      hasSelfIntersection([
        { x: 0, y: 0 },
        { x: 100, y: 100 },
        { x: 0, y: 100 },
        { x: 100, y: 0 },
      ]),
    ).toBe(true)
  })

  it('detects a boundary doubling back over itself', () => {
    expect(
      hasSelfIntersection([
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 50, y: 0 },
        { x: 100, y: 100 },
        { x: 0, y: 100 },
      ]),
    ).toBe(true)
  })

  it('accepts consecutive duplicate points', () => {
    expect(
      hasSelfIntersection([
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 },
        { x: 0, y: 100 },
        { x: 0, y: 0 },
      ]),
    ).toBe(false)
  })

  it('accepts a dense circular boundary', () => {
    const pointCount = 1000

    const points = Array.from({ length: pointCount }, (_, index) => {
      const angle = (index / pointCount) * Math.PI * 2

      return {
        x: 250 + 200 * Math.cos(angle),
        y: 250 + 200 * Math.sin(angle),
      }
    })

    expect(hasSelfIntersection(points)).toBe(false)
  })
})

describe('isPointOnSegment', () => {
  const start = { x: 0, y: 0 }
  const end = { x: 100, y: 0 }

  it('accepts a point on the segment', () => {
    expect(isPointOnSegment({ x: 50, y: 0 }, start, end)).toBe(true)
  })

  it('accepts a shared endpoint', () => {
    expect(isPointOnSegment(start, start, end)).toBe(true)
  })

  it('rejects a collinear point beyond the segment', () => {
    expect(isPointOnSegment({ x: 150, y: 0 }, start, end)).toBe(false)
  })

  it('rejects a point inside the bounds but off the segment', () => {
    expect(isPointOnSegment({ x: 50, y: 60 }, { x: 0, y: 0 }, { x: 100, y: 100 })).toBe(false)
  })

  it('preserves the existing geometry tolerance', () => {
    expect(isPointOnSegment({ x: 50, y: 0.0000005 }, start, end)).toBe(true)
  })
})

describe('validateAnnotationGeometry', () => {
  it('accepts a valid polygon inside the image', () => {
    const annotation = createRectangle('membrane', 'membrane', 10, 10, 100, 100)

    expect(validateAnnotationGeometry(annotation, 500, 500)).toEqual({ isValid: true })
  })

  it('rejects a self-intersecting polygon', () => {
    const annotation = createPolygon('perforation', 'perforation', [
      { x: 10, y: 10 },
      { x: 100, y: 100 },
      { x: 10, y: 100 },
      { x: 100, y: 10 },
    ])

    expect(validateAnnotationGeometry(annotation, 500, 500)).toEqual({
      isValid: false,
      error: 'self-intersection',
    })
  })

  it('rejects an empty boundary', () => {
    const annotation = createPolygon('membrane', 'membrane', [])

    expect(validateAnnotationGeometry(annotation, 500, 500)).toEqual({
      isValid: false,
      error: 'invalid-geometry',
    })
  })

  it('rejects a zero-area ellipse', () => {
    const annotation = createEllipse('perforation', 'perforation', 100, 100, 0, 25)

    expect(validateAnnotationGeometry(annotation, 500, 500)).toEqual({
      isValid: false,
      error: 'invalid-geometry',
    })
  })

  it('rejects an annotation outside the image', () => {
    const annotation = createEllipse('perforation', 'perforation', 490, 250, 30)

    expect(validateAnnotationGeometry(annotation, 500, 500)).toEqual({
      isValid: false,
      error: 'outside-image',
    })
  })

  it('rejects non-finite coordinates', () => {
    const annotation = createEllipse('perforation', 'perforation', Number.NaN, 100, 25)

    expect(validateAnnotationGeometry(annotation, 500, 500)).toEqual({
      isValid: false,
      error: 'invalid-geometry',
    })
  })
})
