import { describe, expect, it } from 'vitest'

import { MAX_ZOOM, MIN_ZOOM } from '../constants/annotation'
import {
  clampZoom,
  clientToScreenPoint,
  getFitToViewTransform,
  getPointerScreenPoint,
  getZoomedTransform,
  imageToScreenPoint,
  screenToImagePoint,
} from './viewport'

describe('clientToScreenPoint', () => {
  const bounds = {
    left: 100,
    top: 50,
    width: 400,
    height: 300,
  }

  it('converts client coordinates to canvas coordinates', () => {
    expect(clientToScreenPoint({ x: 200, y: 150 }, bounds, 400, 300)).toEqual({ x: 100, y: 100 })
  })

  it('accounts for different DOM and canvas dimensions', () => {
    expect(clientToScreenPoint({ x: 200, y: 150 }, bounds, 800, 600)).toEqual({ x: 200, y: 200 })
  })

  it('supports independent horizontal and vertical scaling', () => {
    expect(clientToScreenPoint({ x: 200, y: 150 }, bounds, 800, 150)).toEqual({ x: 200, y: 50 })
  })

  it('maps the top-left corner to the canvas origin', () => {
    expect(clientToScreenPoint({ x: 100, y: 50 }, bounds, 400, 300)).toEqual({ x: 0, y: 0 })
  })

  it('maps the bottom-right corner correctly', () => {
    expect(clientToScreenPoint({ x: 500, y: 350 }, bounds, 800, 600)).toEqual({ x: 800, y: 600 })
  })

  it('preserves coordinates outside the canvas', () => {
    expect(clientToScreenPoint({ x: 50, y: 400 }, bounds, 400, 300)).toEqual({ x: -50, y: 350 })
  })

  it('supports negative viewport offsets', () => {
    expect(
      clientToScreenPoint({ x: 50, y: 50 }, { ...bounds, left: -50, top: -100 }, 400, 300),
    ).toEqual({ x: 100, y: 150 })
  })

  it.each([0, -1, NaN, Infinity, -Infinity])('rejects invalid DOM dimensions: %s', (dimension) => {
    expect(
      clientToScreenPoint({ x: 200, y: 150 }, { ...bounds, width: dimension }, 400, 300),
    ).toBeNull()

    expect(
      clientToScreenPoint({ x: 200, y: 150 }, { ...bounds, height: dimension }, 400, 300),
    ).toBeNull()
  })

  it.each([0, -1, NaN, Infinity, -Infinity])(
    'rejects invalid canvas dimensions: %s',
    (dimension) => {
      expect(clientToScreenPoint({ x: 200, y: 150 }, bounds, dimension, 300)).toBeNull()

      expect(clientToScreenPoint({ x: 200, y: 150 }, bounds, 400, dimension)).toBeNull()
    },
  )

  it.each([NaN, Infinity, -Infinity])(
    'rejects non-finite pointer coordinates: %s',
    (coordinate) => {
      expect(clientToScreenPoint({ x: coordinate, y: 150 }, bounds, 400, 300)).toBeNull()

      expect(clientToScreenPoint({ x: 200, y: coordinate }, bounds, 400, 300)).toBeNull()
    },
  )

  it('rejects non-finite viewport offsets', () => {
    expect(clientToScreenPoint({ x: 200, y: 150 }, { ...bounds, left: NaN }, 400, 300)).toBeNull()

    expect(
      clientToScreenPoint({ x: 200, y: 150 }, { ...bounds, top: Infinity }, 400, 300),
    ).toBeNull()
  })

  it('rejects coordinate calculations that overflow', () => {
    expect(clientToScreenPoint({ x: Number.MAX_VALUE, y: 150 }, bounds, 800, 600)).toBeNull()
  })
})

describe('getPointerScreenPoint', () => {
  it('converts pointer coordinates using the target element bounds', () => {
    const currentTarget = {
      getBoundingClientRect: () => ({
        left: 100,
        top: 50,
        width: 400,
        height: 300,
      }),
    } as unknown as HTMLElement

    expect(
      getPointerScreenPoint(
        {
          clientX: 200,
          clientY: 150,
          currentTarget,
        },
        800,
        600,
      ),
    ).toEqual({ x: 200, y: 200 })
  })
})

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

  it('reduces padding on a narrow viewport while keeping the entire image visible', () => {
    const result = getFitToViewTransform(280, 280, 1000, 1000)

    expect(result.scale).toBeCloseTo(0.252)
    expect(result.position.x).toBeCloseTo(14)
    expect(result.position.y).toBeCloseTo(14)
  })

  it('keeps the native image coordinate transform accurate on a narrow viewport', () => {
    const transform = getFitToViewTransform(280, 320, 1000, 800)
    const point = { x: 625, y: 475 }

    const restored = screenToImagePoint(imageToScreenPoint(point, transform), transform)

    expect(restored.x).toBeCloseTo(point.x)
    expect(restored.y).toBeCloseTo(point.y)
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
