export interface ImageEnhancementSettings {
  brightness: number
  contrast: number
  saturation: number
  grayscale: boolean
}

export type ImageEnhancementAdjustment = 'brightness' | 'contrast' | 'saturation'

export interface ImageEnhancementRange {
  min: number
  max: number
  step: number
}
