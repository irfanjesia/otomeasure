import { describe, expect, it } from 'vitest'

import { MAX_ZOOM, MIN_ZOOM } from '../constants/annotation'

import {
  clampZoom,
  getFitToViewTransform,
  getZoomedTransform,
  imageToScreenPoint,
  screenToImagePoint,
} from './viewport'

describe('getFitToViewTransform', () => {
  it('fits and centers a landscape image', () => {
    const result = getFitToViewTransform(800, 600, 1000, 500)

    expect(result.scale).toBeCloseTo(0.752)
    expect(result.position.x).toBeCloseTo(24)
    expect(result.position.y).toBeCloseTo(112)
  })

  it('fits and centers a portrait image', () => {
    const result = getFitToViewTransform(800, 600, 500, 1000)

    expect(result.scale).toBeCloseTo(0.552)
    expect(result.position.x).toBeCloseTo(262)
    expect(result.position.y).toBeCloseTo(24)
  })

  it('centers a square image inside a square viewport', () => {
    const result = getFitToViewTransform(500, 500, 1000, 1000)

    expect(result.scale).toBeCloseTo(0.452)
    expect(result.position.x).toBeCloseTo(24)
    expect(result.position.y).toBeCloseTo(24)
  })

  it('allows small images to be enlarged to fit', () => {
    const result = getFitToViewTransform(500, 500, 100, 100)

    expect(result.scale).toBeCloseTo(4.52)
  })

  it('keeps the image centered after viewport resizing', () => {
    const result = getFitToViewTransform(360, 480, 1000, 1000)

    const center = imageToScreenPoint({ x: 500, y: 500 }, result)

    expect(center.x).toBeCloseTo(180)
    expect(center.y).toBeCloseTo(240)
  })

  it('keeps a positive scale for very small viewports', () => {
    const result = getFitToViewTransform(20, 20, 1000, 1000)

    expect(result.scale).toBeGreaterThan(0)
    expect(Number.isFinite(result.scale)).toBe(true)
  })
})

describe('clampZoom', () => {
  it('preserves a valid zoom value', () => {
    expect(clampZoom(2)).toBe(2)
  })

  it('enforces the minimum zoom', () => {
    expect(clampZoom(0.01)).toBe(MIN_ZOOM)
  })

  it('enforces the maximum zoom', () => {
    expect(clampZoom(100)).toBe(MAX_ZOOM)
  })

  it('preserves the exact zoom limits', () => {
    expect(clampZoom(MIN_ZOOM)).toBe(MIN_ZOOM)
    expect(clampZoom(MAX_ZOOM)).toBe(MAX_ZOOM)
  })
})

describe('viewport coordinate conversion', () => {
  const transform = {
    scale: 2,
    position: { x: 100, y: 50 },
  }

  it('converts image coordinates to screen coordinates', () => {
    expect(imageToScreenPoint({ x: 20, y: 30 }, transform)).toEqual({ x: 140, y: 110 })
  })

  it('converts screen coordinates to image coordinates', () => {
    expect(screenToImagePoint({ x: 140, y: 110 }, transform)).toEqual({ x: 20, y: 30 })
  })

  it('preserves coordinates through a round trip', () => {
    const point = { x: 123.456, y: 78.901 }

    const screenPoint = imageToScreenPoint(point, transform)
    const result = screenToImagePoint(screenPoint, transform)

    expect(result.x).toBeCloseTo(point.x)
    expect(result.y).toBeCloseTo(point.y)
  })

  it('supports negative viewport offsets', () => {
    const result = screenToImagePoint(
      { x: 50, y: 100 },
      {
        scale: 0.5,
        position: { x: -100, y: -50 },
      },
    )

    expect(result).toEqual({ x: 300, y: 300 })
  })
})

describe('getZoomedTransform', () => {
  const transform = {
    scale: 1,
    position: { x: 50, y: 25 },
  }

  it.each([0.5, 1, 2, 4])(
    'preserves the image point under the zoom anchor at scale %s',
    (nextScale) => {
      const anchor = { x: 200, y: 150 }

      const before = screenToImagePoint(anchor, transform)

      const nextTransform = getZoomedTransform(transform, nextScale, anchor)

      const after = screenToImagePoint(anchor, nextTransform)

      expect(nextTransform.scale).toBe(nextScale)
      expect(after.x).toBeCloseTo(before.x)
      expect(after.y).toBeCloseTo(before.y)
    },
  )
})
