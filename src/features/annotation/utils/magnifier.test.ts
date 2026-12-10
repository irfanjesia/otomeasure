import { describe, expect, it } from 'vitest'

import { DEFAULT_MAGNIFIER_SETTINGS } from '../constants/magnifier'
import {
  createMagnifierSettings,
  getMagnifierImagePosition,
  getMagnifierPosition,
  getMagnifierScale,
  isMagnifierPointInsideImage,
  isMagnifierZoom,
} from './magnifier'

describe('createMagnifierSettings', () => {
  it('creates disabled magnifier settings with the default zoom', () => {
    expect(createMagnifierSettings()).toEqual({
      enabled: false,
      zoom: 3,
    })
  })

  it('creates independent settings objects', () => {
    const first = createMagnifierSettings()
    const second = createMagnifierSettings()

    first.enabled = true
    first.zoom = 4

    expect(second).toEqual(DEFAULT_MAGNIFIER_SETTINGS)
  })
})

describe('isMagnifierZoom', () => {
  it.each([2, 3, 4])('accepts supported zoom: %s', (zoom) => {
    expect(isMagnifierZoom(zoom)).toBe(true)
  })

  it.each([0, 1, 2.5, 5, NaN, Infinity])('rejects unsupported zoom: %s', (zoom) => {
    expect(isMagnifierZoom(zoom)).toBe(false)
  })
})

describe('getMagnifierScale', () => {
  it('applies magnification relative to the viewport scale', () => {
    expect(getMagnifierScale(1, 3)).toBe(3)
    expect(getMagnifierScale(2, 3)).toBe(6)
    expect(getMagnifierScale(0.5, 4)).toBe(2)
  })

  it.each([0, -1, NaN, Infinity])('rejects invalid viewport scale: %s', (scale) => {
    expect(() => getMagnifierScale(scale, 3)).toThrow('Invalid viewport scale.')
  })
})

describe('getMagnifierImagePosition', () => {
  it('preserves coordinates at the original viewport scale', () => {
    expect(getMagnifierImagePosition({ x: 120, y: 80 }, { x: 0, y: 0 }, 1)).toEqual({
      x: 120,
      y: 80,
    })
  })

  it('accounts for viewport translation', () => {
    expect(getMagnifierImagePosition({ x: 120, y: 80 }, { x: 20, y: 30 }, 1)).toEqual({
      x: 100,
      y: 50,
    })
  })

  it('accounts for viewport translation and scaling', () => {
    expect(getMagnifierImagePosition({ x: 220, y: 130 }, { x: 20, y: 30 }, 2)).toEqual({
      x: 100,
      y: 50,
    })
  })

  it('accounts for negative viewport positions', () => {
    expect(getMagnifierImagePosition({ x: 100, y: 50 }, { x: -100, y: -50 }, 2)).toEqual({
      x: 100,
      y: 50,
    })
  })

  it.each([0, -1, NaN, Infinity])('rejects invalid viewport scale: %s', (scale) => {
    expect(() => getMagnifierImagePosition({ x: 100, y: 50 }, { x: 0, y: 0 }, scale)).toThrow(
      'Invalid viewport scale.',
    )
  })
})

describe('isMagnifierPointInsideImage', () => {
  const bounds = { width: 500, height: 400 }

  it('accepts a point inside the image', () => {
    expect(isMagnifierPointInsideImage({ x: 250, y: 200 }, bounds)).toBe(true)
  })

  it('accepts the image origin', () => {
    expect(isMagnifierPointInsideImage({ x: 0, y: 0 }, bounds)).toBe(true)
  })

  it.each([
    { x: -1, y: 200 },
    { x: 250, y: -1 },
    { x: 500, y: 200 },
    { x: 250, y: 400 },
  ])('rejects a point outside the image: %j', (point) => {
    expect(isMagnifierPointInsideImage(point, bounds)).toBe(false)
  })
})

describe('getMagnifierPosition', () => {
  const bounds = { width: 800, height: 600 }

  it('prefers placement above and to the right of the pointer', () => {
    expect(getMagnifierPosition({ x: 300, y: 300 }, bounds)).toEqual({ x: 316, y: 124 })
  })

  it('moves to the left near the right viewport edge', () => {
    expect(getMagnifierPosition({ x: 780, y: 300 }, bounds)).toEqual({ x: 604, y: 124 })
  })

  it('moves below near the top viewport edge', () => {
    expect(getMagnifierPosition({ x: 300, y: 20 }, bounds)).toEqual({ x: 316, y: 36 })
  })

  it('keeps the lens inside the viewport', () => {
    expect(getMagnifierPosition({ x: 100, y: 100 }, { width: 200, height: 200 })).toEqual({
      x: 8,
      y: 32,
    })
  })

  it('returns null when the viewport is too narrow', () => {
    expect(getMagnifierPosition({ x: 50, y: 100 }, { width: 150, height: 300 })).toBeNull()
  })

  it('returns null when the viewport is too short', () => {
    expect(getMagnifierPosition({ x: 100, y: 50 }, { width: 300, height: 150 })).toBeNull()
  })
})
