import { describe, expect, it } from 'vitest'

import {
  getAnnotationArea,
  getAnnotationBounds,
  getEllipseArea,
  getPolygonArea,
  resizeAnnotation,
  translateAnnotation,
} from './geometry'

import { createEllipse, createPolygon, createRectangle } from './__tests__/fixtures'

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
