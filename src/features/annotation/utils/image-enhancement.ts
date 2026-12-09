import { DEFAULT_IMAGE_ENHANCEMENT, IMAGE_ENHANCEMENT_RANGES } from '../constants/image-enhancement'

import type {
  ImageEnhancementAdjustment,
  ImageEnhancementSettings,
} from '../types/image-enhancement'

export function createImageEnhancementSettings(): ImageEnhancementSettings {
  return { ...DEFAULT_IMAGE_ENHANCEMENT }
}

export function normalizeImageEnhancementAdjustment(
  adjustment: ImageEnhancementAdjustment,
  value: number,
): number {
  const { min, max, step } = IMAGE_ENHANCEMENT_RANGES[adjustment]

  if (!Number.isFinite(value)) {
    return DEFAULT_IMAGE_ENHANCEMENT[adjustment]
  }

  const clampedValue = Math.min(max, Math.max(min, value))
  const steppedValue = min + Math.round((clampedValue - min) / step) * step

  return Math.min(max, steppedValue)
}

export function updateImageEnhancementAdjustment(
  settings: ImageEnhancementSettings,
  adjustment: ImageEnhancementAdjustment,
  value: number,
): ImageEnhancementSettings {
  return {
    ...settings,
    [adjustment]: normalizeImageEnhancementAdjustment(adjustment, value),
  }
}

export function hasImageEnhancement(settings: ImageEnhancementSettings): boolean {
  return (
    settings.brightness !== DEFAULT_IMAGE_ENHANCEMENT.brightness ||
    settings.contrast !== DEFAULT_IMAGE_ENHANCEMENT.contrast ||
    settings.saturation !== DEFAULT_IMAGE_ENHANCEMENT.saturation ||
    settings.grayscale !== DEFAULT_IMAGE_ENHANCEMENT.grayscale
  )
}

export function getImageEnhancementFilter(settings: ImageEnhancementSettings): string {
  if (!hasImageEnhancement(settings)) {
    return 'none'
  }

  return [
    `brightness(${settings.brightness}%)`,
    `contrast(${settings.contrast}%)`,
    `saturate(${settings.saturation}%)`,
    `grayscale(${settings.grayscale ? 100 : 0}%)`,
  ].join(' ')
}
