import { describe, expect, it } from 'vitest'

import {
  doSegmentsIntersect,
  hasSelfIntersection,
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
