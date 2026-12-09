import type {
  ImageEnhancementAdjustment,
  ImageEnhancementRange,
  ImageEnhancementSettings,
} from '../types/image-enhancement'

export const DEFAULT_IMAGE_ENHANCEMENT: Readonly<ImageEnhancementSettings> = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  grayscale: false,
}

export const IMAGE_ENHANCEMENT_RANGES: Record<ImageEnhancementAdjustment, ImageEnhancementRange> = {
  brightness: {
    min: 50,
    max: 150,
    step: 1,
  },
  contrast: {
    min: 50,
    max: 200,
    step: 1,
  },
  saturation: {
    min: 0,
    max: 200,
    step: 1,
  },
}
