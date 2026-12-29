export interface ImageQualitySample {
  width: number
  height: number
  data: Uint8ClampedArray
}

export interface ImageQualityMetrics {
  sourceWidth: number
  sourceHeight: number
  sampleWidth: number
  sampleHeight: number
  opaquePixelCount: number

  // Display-referred luma on a 0–255 scale, not calibrated luminance.
  meanBrightness: number | null
  contrast: number | null

  // Fractions of opaque pixels with luma near either end of the display range.
  darkPixelFraction: number | null
  brightPixelFraction: number | null

  // Sample-dependent edge detail estimate; higher values indicate stronger edges.
  laplacianVariance: number | null
}

export type ImageQualityAdvisoryCode =
  | 'low-resolution'
  | 'limited-opaque-coverage'
  | 'low-brightness'
  | 'high-brightness'
  | 'many-dark-pixels'
  | 'many-bright-pixels'
  | 'low-contrast'
  | 'limited-edge-detail'

export interface ImageQualityAdvisory {
  code: ImageQualityAdvisoryCode
  title: string
  description: string
}
