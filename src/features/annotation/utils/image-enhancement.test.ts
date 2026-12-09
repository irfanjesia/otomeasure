import { describe, expect, it } from 'vitest'

import { DEFAULT_IMAGE_ENHANCEMENT } from '../constants/image-enhancement'
import {
  createImageEnhancementSettings,
  getImageEnhancementFilter,
  hasImageEnhancement,
  normalizeImageEnhancementAdjustment,
  updateImageEnhancementAdjustment,
} from './image-enhancement'

describe('createImageEnhancementSettings', () => {
  it('creates neutral enhancement settings', () => {
    expect(createImageEnhancementSettings()).toEqual({
      brightness: 100,
      contrast: 100,
      saturation: 100,
      grayscale: false,
    })
  })

  it('creates independent settings objects', () => {
    const first = createImageEnhancementSettings()
    const second = createImageEnhancementSettings()

    first.brightness = 120

    expect(second.brightness).toBe(100)
    expect(DEFAULT_IMAGE_ENHANCEMENT.brightness).toBe(100)
  })
})

describe('normalizeImageEnhancementAdjustment', () => {
  it('preserves valid adjustment values', () => {
    expect(normalizeImageEnhancementAdjustment('brightness', 120)).toBe(120)
    expect(normalizeImageEnhancementAdjustment('contrast', 150)).toBe(150)
    expect(normalizeImageEnhancementAdjustment('saturation', 80)).toBe(80)
  })

  it('clamps brightness to its supported range', () => {
    expect(normalizeImageEnhancementAdjustment('brightness', 0)).toBe(50)
    expect(normalizeImageEnhancementAdjustment('brightness', 200)).toBe(150)
  })

  it('clamps contrast to its supported range', () => {
    expect(normalizeImageEnhancementAdjustment('contrast', 0)).toBe(50)
    expect(normalizeImageEnhancementAdjustment('contrast', 300)).toBe(200)
  })

  it('clamps saturation to its supported range', () => {
    expect(normalizeImageEnhancementAdjustment('saturation', -50)).toBe(0)
    expect(normalizeImageEnhancementAdjustment('saturation', 300)).toBe(200)
  })

  it('rounds values to the configured step', () => {
    expect(normalizeImageEnhancementAdjustment('brightness', 120.4)).toBe(120)
    expect(normalizeImageEnhancementAdjustment('brightness', 120.6)).toBe(121)
  })

  it.each([NaN, Infinity, -Infinity])(
    'restores the default for a non-finite value: %s',
    (value) => {
      expect(normalizeImageEnhancementAdjustment('brightness', value)).toBe(100)
      expect(normalizeImageEnhancementAdjustment('contrast', value)).toBe(100)
      expect(normalizeImageEnhancementAdjustment('saturation', value)).toBe(100)
    },
  )
})

describe('updateImageEnhancementAdjustment', () => {
  it('updates only the selected adjustment', () => {
    const settings = createImageEnhancementSettings()

    const nextSettings = updateImageEnhancementAdjustment(settings, 'contrast', 150)

    expect(nextSettings).toEqual({
      brightness: 100,
      contrast: 150,
      saturation: 100,
      grayscale: false,
    })
  })

  it('does not mutate the previous settings', () => {
    const settings = createImageEnhancementSettings()

    const nextSettings = updateImageEnhancementAdjustment(settings, 'brightness', 120)

    expect(nextSettings).not.toBe(settings)
    expect(settings.brightness).toBe(100)
  })

  it('normalizes updated adjustment values', () => {
    const settings = createImageEnhancementSettings()

    const nextSettings = updateImageEnhancementAdjustment(settings, 'saturation', 300)

    expect(nextSettings.saturation).toBe(200)
  })
})

describe('hasImageEnhancement', () => {
  it('returns false for neutral settings', () => {
    expect(hasImageEnhancement(createImageEnhancementSettings())).toBe(false)
  })

  it('detects brightness adjustments', () => {
    expect(
      hasImageEnhancement({
        ...createImageEnhancementSettings(),
        brightness: 120,
      }),
    ).toBe(true)
  })

  it('detects contrast adjustments', () => {
    expect(
      hasImageEnhancement({
        ...createImageEnhancementSettings(),
        contrast: 150,
      }),
    ).toBe(true)
  })

  it('detects saturation adjustments', () => {
    expect(
      hasImageEnhancement({
        ...createImageEnhancementSettings(),
        saturation: 0,
      }),
    ).toBe(true)
  })

  it('detects grayscale mode', () => {
    expect(
      hasImageEnhancement({
        ...createImageEnhancementSettings(),
        grayscale: true,
      }),
    ).toBe(true)
  })
})

describe('getImageEnhancementFilter', () => {
  it('returns no filter for neutral settings', () => {
    expect(getImageEnhancementFilter(createImageEnhancementSettings())).toBe('none')
  })

  it('generates a brightness filter', () => {
    const settings = {
      ...createImageEnhancementSettings(),
      brightness: 120,
    }

    expect(getImageEnhancementFilter(settings)).toBe(
      'brightness(120%) contrast(100%) saturate(100%) grayscale(0%)',
    )
  })

  it('generates combined enhancement filters', () => {
    const settings = {
      brightness: 120,
      contrast: 150,
      saturation: 80,
      grayscale: false,
    }

    expect(getImageEnhancementFilter(settings)).toBe(
      'brightness(120%) contrast(150%) saturate(80%) grayscale(0%)',
    )
  })

  it('supports grayscale mode', () => {
    const settings = {
      ...createImageEnhancementSettings(),
      grayscale: true,
    }

    expect(getImageEnhancementFilter(settings)).toBe(
      'brightness(100%) contrast(100%) saturate(100%) grayscale(100%)',
    )
  })

  it('supports zero saturation', () => {
    const settings = {
      ...createImageEnhancementSettings(),
      saturation: 0,
    }

    expect(getImageEnhancementFilter(settings)).toContain('saturate(0%)')
  })
})
