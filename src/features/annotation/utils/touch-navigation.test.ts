import { describe, expect, it } from 'vitest'

import {
  getPinchScaleFactor,
  getTouchDelta,
  getTouchDistance,
  getTouchMidpoint,
} from './touch-navigation'

describe('getTouchMidpoint', () => {
  it('calculates the midpoint between two pointers', () => {
    expect(getTouchMidpoint({ x: 100, y: 50 }, { x: 200, y: 150 })).toEqual({ x: 150, y: 100 })
  })

  it('supports negative coordinates', () => {
    expect(getTouchMidpoint({ x: -100, y: -50 }, { x: 100, y: 50 })).toEqual({ x: 0, y: 0 })
  })
})

describe('getTouchDistance', () => {
  it('calculates horizontal distance', () => {
    expect(getTouchDistance({ x: 0, y: 0 }, { x: 100, y: 0 })).toBe(100)
  })

  it('calculates vertical distance', () => {
    expect(getTouchDistance({ x: 0, y: 0 }, { x: 0, y: 100 })).toBe(100)
  })

  it('calculates diagonal distance', () => {
    expect(getTouchDistance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
  })

  it('returns zero for identical points', () => {
    expect(getTouchDistance({ x: 50, y: 50 }, { x: 50, y: 50 })).toBe(0)
  })
})

describe('getTouchDelta', () => {
  it('calculates pointer translation', () => {
    expect(getTouchDelta({ x: 100, y: 100 }, { x: 150, y: 80 })).toEqual({ x: 50, y: -20 })
  })

  it('returns zero when the pointer has not moved', () => {
    expect(getTouchDelta({ x: 50, y: 50 }, { x: 50, y: 50 })).toEqual({ x: 0, y: 0 })
  })
})

describe('getPinchScaleFactor', () => {
  it('increases zoom when fingers move apart', () => {
    expect(getPinchScaleFactor(100, 150)).toBe(1.5)
  })

  it('decreases zoom when fingers move together', () => {
    expect(getPinchScaleFactor(100, 50)).toBe(0.5)
  })

  it('preserves zoom when distance is unchanged', () => {
    expect(getPinchScaleFactor(100, 100)).toBe(1)
  })

  it.each([0, -1, NaN, Infinity])('ignores invalid previous distance: %s', (distance) => {
    expect(getPinchScaleFactor(distance, 100)).toBe(1)
  })

  it.each([0, -1, NaN, Infinity])('ignores invalid current distance: %s', (distance) => {
    expect(getPinchScaleFactor(100, distance)).toBe(1)
  })
})
