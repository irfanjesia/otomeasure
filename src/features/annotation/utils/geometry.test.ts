import { describe, expect, it } from 'vitest'

import { createEllipse, createPolygon, createRectangle } from './__tests__/fixtures'
import {
  getAnnotationArea,
  getAnnotationBounds,
  getEllipseArea,
  getPolygonArea,
  isCircularAnnotation,
  resizeAnnotation,
  translateAnnotation,
} from './geometry'

describe('getPolygonArea', () => {
  it('calculates the area of a rectangle', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 200, y: 0 },
      { x: 200, y: 100 },
      { x: 0, y: 100 },
    ]

    expect(getPolygonArea(points)).toBe(20000)
  })

  it('calculates the area of a triangle', () => {
    expect(
      getPolygonArea([
        { x: 0, y: 0 },
        { x: 200, y: 0 },
        { x: 100, y: 100 },
      ]),
    ).toBe(10000)
  })

  it('calculates the area of a concave polygon', () => {
    expect(
      getPolygonArea([
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 50 },
        { x: 50, y: 50 },
        { x: 50, y: 100 },
        { x: 0, y: 100 },
      ]),
    ).toBe(7500)
  })

  it('returns the same area for reversed point order', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ]

    expect(getPolygonArea([...points].reverse())).toBe(getPolygonArea(points))
  })

  it('returns zero for insufficient points', () => {
    expect(getPolygonArea([])).toBe(0)

    expect(
      getPolygonArea([
        { x: 0, y: 0 },
        { x: 100, y: 100 },
      ]),
    ).toBe(0)
  })

  it('preserves precision far from the coordinate origin', () => {
    const offset = 1_000_000_000

    expect(
      getPolygonArea([
        { x: offset, y: offset },
        { x: offset + 10, y: offset },
        { x: offset + 10, y: offset + 10 },
        { x: offset, y: offset + 10 },
      ]),
    ).toBe(100)
  })
})

describe('getEllipseArea', () => {
  it('calculates the area of a circle', () => {
    expect(getEllipseArea(50, 50)).toBeCloseTo(Math.PI * 2500, 8)
  })

  it('calculates the area of an ellipse', () => {
    expect(getEllipseArea(100, 50)).toBeCloseTo(Math.PI * 5000, 8)
  })
})

describe('getAnnotationArea', () => {
  it('calculates freehand annotation area', () => {
    const annotation = createPolygon(
      'freehand-1',
      'perforation',
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 50 },
        { x: 0, y: 50 },
      ],
      'freehand',
    )

    expect(getAnnotationArea(annotation)).toBe(5000)
  })

  it('calculates polygon annotation area', () => {
    const annotation = createRectangle('polygon-1', 'membrane', 0, 0, 200, 100)

    expect(getAnnotationArea(annotation)).toBe(20000)
  })

  it('calculates ellipse annotation area', () => {
    const annotation = createEllipse('ellipse-1', 'perforation', 100, 100, 50, 25)

    expect(getAnnotationArea(annotation)).toBeCloseTo(Math.PI * 1250, 8)
  })

  it('preserves area after translation', () => {
    const annotation = createRectangle('polygon-1', 'membrane', 10, 10, 100, 50)

    const translated = translateAnnotation(annotation, {
      x: 50,
      y: 75,
    })

    expect(getAnnotationArea(translated)).toBe(getAnnotationArea(annotation))
  })

  it('preserves proportions during aspect-ratio locked resizing', () => {
    const annotation = createRectangle('polygon-1', 'membrane', 10, 10, 100, 50)

    const resized = resizeAnnotation(
      annotation,
      'bottom-right',
      { x: 100, y: 0 },
      500,
      500,
      4,
      true,
    )

    const bounds = getAnnotationBounds(resized)

    expect(bounds.width).toBeCloseTo(200)
    expect(bounds.height).toBeCloseTo(100)
    expect(getAnnotationArea(resized)).toBeCloseTo(20000)
  })
})

describe('circular annotation resizing', () => {
  it('identifies circular geometry without introducing a separate annotation type', () => {
    expect(isCircularAnnotation(createEllipse('circle', 'membrane', 100, 100, 20))).toBe(true)
    expect(
      isCircularAnnotation(createEllipse('rounded-circle', 'membrane', 100, 100, 20, 20.0000001)),
    ).toBe(true)
    expect(isCircularAnnotation(createEllipse('ellipse', 'membrane', 100, 100, 20, 10))).toBe(false)
    expect(isCircularAnnotation(createRectangle('path', 'membrane', 80, 80, 40, 40))).toBe(false)
  })

  it.each([
    { handle: 'top-left', dx: -20, dy: -10, x: 90, y: 90 },
    { handle: 'top', dx: 50, dy: -20, x: 100, y: 90 },
    { handle: 'top-right', dx: 20, dy: -10, x: 110, y: 90 },
    { handle: 'right', dx: 20, dy: 50, x: 110, y: 100 },
    { handle: 'bottom-right', dx: 20, dy: 10, x: 110, y: 110 },
    { handle: 'bottom', dx: 50, dy: 20, x: 100, y: 110 },
    { handle: 'bottom-left', dx: -20, dy: 10, x: 90, y: 110 },
    { handle: 'left', dx: -20, dy: 50, x: 90, y: 100 },
  ] as const)('preserves a circle with the $handle resize handle', ({ handle, dx, dy, x, y }) => {
    for (const target of ['membrane', 'perforation'] as const) {
      const circle = createEllipse('circle', target, 100, 100, 20)

      const resized = resizeAnnotation(circle, handle, { x: dx, y: dy }, 500, 500)

      expect(resized).toEqual(createEllipse('circle', target, x, y, 30))
      expect(getAnnotationArea(resized)).toBeCloseTo(Math.PI * 900)
      expect(circle).toEqual(createEllipse('circle', target, 100, 100, 20))
    }
  })

  it('clamps a side resize at the perpendicular image boundary', () => {
    const circle = createEllipse('circle', 'perforation', 50, 20, 10)
    const resized = resizeAnnotation(circle, 'right', { x: 100, y: 0 }, 100, 100)

    expect(resized).toEqual(createEllipse('circle', 'perforation', 60, 20, 20))
    expect(getAnnotationBounds(resized)).toEqual({ x: 40, y: 0, width: 40, height: 40 })
  })

  it('clamps corner resizing at the image edges without losing the circular proportions', () => {
    const circle = createEllipse('circle', 'membrane', 50, 50, 10)
    const resized = resizeAnnotation(circle, 'bottom-right', { x: 100, y: 100 }, 100, 100)

    expect(resized).toEqual(createEllipse('circle', 'membrane', 70, 70, 30))
    expect(getAnnotationBounds(resized)).toEqual({ x: 40, y: 40, width: 60, height: 60 })
  })

  it('clamps shrinking at the minimum diameter without flipping the circle', () => {
    const circle = createEllipse('circle', 'membrane', 50, 50, 10)
    const resized = resizeAnnotation(circle, 'right', { x: -100, y: 0 }, 100, 100)

    expect(resized).toEqual(createEllipse('circle', 'membrane', 42, 50, 2))
  })

  it('never enlarges a smaller existing annotation when the user tries to shrink it', () => {
    const circle = createEllipse('small', 'perforation', 50, 50, 1)

    expect(resizeAnnotation(circle, 'right', { x: -100, y: 0 }, 100, 100)).toBe(circle)
  })

  it('ignores movement perpendicular to a side handle', () => {
    const circle = createEllipse('circle', 'membrane', 50, 50, 10)

    expect(resizeAnnotation(circle, 'right', { x: 0, y: 100 }, 100, 100)).toBe(circle)
  })

  it('preserves exactly equal radii after repeated fractional resizes', () => {
    let circle = createEllipse('circle', 'perforation', 50.3, 50.1, 10.2)

    for (let index = 0; index < 8; index++) {
      circle = resizeAnnotation(circle, 'bottom-right', { x: 0.33, y: 0.2 }, 400, 400)

      expect(circle.type).toBe('ellipse')

      if (circle.type === 'ellipse') {
        expect(circle.radiusX).toBe(circle.radiusY)
      }
    }
  })
})

describe('resizeAnnotation geometry safeguards', () => {
  it('keeps non-circular ellipses independently resizable', () => {
    const ellipse = createEllipse('ellipse', 'membrane', 100, 100, 40, 20)

    expect(resizeAnnotation(ellipse, 'right', { x: 20, y: 15 }, 500, 500)).toEqual(
      createEllipse('ellipse', 'membrane', 110, 100, 50, 20),
    )
  })

  it('preserves a non-circular ellipse ratio when proportional corner resizing is requested', () => {
    const ellipse = createEllipse('ellipse', 'perforation', 100, 100, 40, 20)

    expect(resizeAnnotation(ellipse, 'bottom-right', { x: 80, y: 0 }, 500, 500, 4, true)).toEqual(
      createEllipse('ellipse', 'perforation', 140, 120, 80, 40),
    )
  })

  it.each([NaN, Infinity, -Infinity])('ignores non-finite resize deltas: %s', (value) => {
    const circle = createEllipse('circle', 'membrane', 100, 100, 20)

    expect(resizeAnnotation(circle, 'right', { x: value, y: 0 }, 500, 500)).toBe(circle)
    expect(resizeAnnotation(circle, 'bottom', { x: 0, y: value }, 500, 500)).toBe(circle)
  })

  it('ignores invalid image bounds or minimum size', () => {
    const circle = createEllipse('circle', 'membrane', 100, 100, 20)
    const delta = { x: 10, y: 0 }

    expect(resizeAnnotation(circle, 'right', delta, 0, 500)).toBe(circle)
    expect(resizeAnnotation(circle, 'right', delta, 500, NaN)).toBe(circle)
    expect(resizeAnnotation(circle, 'right', delta, 500, 500, -1)).toBe(circle)
  })
})
