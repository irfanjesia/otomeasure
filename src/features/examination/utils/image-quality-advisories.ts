import type { ImageQualityAdvisory, ImageQualityMetrics } from '../types/image-quality'

// Provisional, generic image-review heuristics. These are not clinical
// acceptance criteria and must never determine whether an examination can start.
export const IMAGE_QUALITY_ADVISORY_THRESHOLDS = {
  minSourceEdge: 256,
  minOpaqueFraction: 0.5,
  minBrightness: 45,
  maxBrightness: 210,
  maxDarkPixelFraction: 0.5,
  maxBrightPixelFraction: 0.25,
  minContrast: 20,
  minDetailSampleEdge: 128,
  minLaplacianVariance: 25,
} as const

export function getImageQualityAdvisories(metrics: ImageQualityMetrics): ImageQualityAdvisory[] {
  const thresholds = IMAGE_QUALITY_ADVISORY_THRESHOLDS
  const advisories: ImageQualityAdvisory[] = []

  if (Math.min(metrics.sourceWidth, metrics.sourceHeight) < thresholds.minSourceEdge) {
    advisories.push({
      code: 'low-resolution',
      title: 'Limited resolution',
      description:
        'The image has a small pixel dimension. Review the visible detail before annotating.',
    })
  }

  const samplePixelCount = metrics.sampleWidth * metrics.sampleHeight

  if (metrics.opaquePixelCount < samplePixelCount * thresholds.minOpaqueFraction) {
    advisories.push({
      code: 'limited-opaque-coverage',
      title: 'Limited opaque image coverage',
      description:
        'Too few sampled pixels are fully opaque for a meaningful general quality estimate.',
    })

    return advisories
  }

  // Prefer one advisory per tonal direction to avoid repeating similar warnings
  // when both the overall brightness and the exposure distribution trigger.
  if (metrics.meanBrightness !== null && metrics.meanBrightness < thresholds.minBrightness) {
    advisories.push({
      code: 'low-brightness',
      title: 'Low brightness',
      description:
        'The image is generally dark. Review whether the area to annotate is clearly visible.',
    })
  } else if (
    metrics.darkPixelFraction !== null &&
    metrics.darkPixelFraction >= thresholds.maxDarkPixelFraction
  ) {
    advisories.push({
      code: 'many-dark-pixels',
      title: 'Many dark pixels',
      description:
        'Many sampled pixels are near black. This may reflect shadows or dark background areas.',
    })
  }

  if (metrics.meanBrightness !== null && metrics.meanBrightness > thresholds.maxBrightness) {
    advisories.push({
      code: 'high-brightness',
      title: 'High brightness',
      description:
        'The image is generally bright. Review whether important details remain visible.',
    })
  } else if (
    metrics.brightPixelFraction !== null &&
    metrics.brightPixelFraction >= thresholds.maxBrightPixelFraction
  ) {
    advisories.push({
      code: 'many-bright-pixels',
      title: 'Many bright pixels',
      description:
        'Many sampled pixels are near white. This may reflect glare or bright image regions.',
    })
  }

  if (metrics.contrast !== null && metrics.contrast < thresholds.minContrast) {
    advisories.push({
      code: 'low-contrast',
      title: 'Low contrast',
      description:
        'Overall brightness varies little across the image. Review the visibility of boundaries.',
    })
  }

  if (
    Math.min(metrics.sampleWidth, metrics.sampleHeight) >= thresholds.minDetailSampleEdge &&
    metrics.laplacianVariance !== null &&
    metrics.laplacianVariance < thresholds.minLaplacianVariance
  ) {
    advisories.push({
      code: 'limited-edge-detail',
      title: 'Limited edge detail',
      description:
        'Few strong edges were detected. This may reflect blur or naturally smooth image content.',
    })
  }

  return advisories
}
