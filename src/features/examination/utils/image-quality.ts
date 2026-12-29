import type { ExaminationImageSource } from '../types/examination'
import type { ImageQualityMetrics, ImageQualitySample } from '../types/image-quality'

const MAX_SAMPLE_EDGE = 512
const DARK_LUMA_LIMIT = 15
const BRIGHT_LUMA_LIMIT = 240

function isValidDimension(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0
}

export function getImageQualitySampleDimensions(width: number, height: number) {
  if (!isValidDimension(width) || !isValidDimension(height)) {
    throw new Error('Invalid image dimensions.')
  }

  const scale = Math.min(1, MAX_SAMPLE_EDGE / Math.max(width, height))

  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

function calculateLaplacianVariance(
  luma: Float64Array,
  width: number,
  height: number,
): number | null {
  let count = 0
  let mean = 0
  let squaredDifferences = 0

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const index = y * width + x

      // Transparent samples are represented by NaN. A valid edge estimate
      // requires an opaque center and all four opaque neighbors.
      const value =
        4 * luma[index] -
        luma[index - 1] -
        luma[index + 1] -
        luma[index - width] -
        luma[index + width]

      if (!Number.isFinite(value)) continue

      count++
      const delta = value - mean
      mean += delta / count
      squaredDifferences += delta * (value - mean)
    }
  }

  return count > 1 ? Math.max(0, squaredDifferences / count) : null
}

export function calculateImageQualityMetrics(
  sample: ImageQualitySample,
  source: Pick<ExaminationImageSource, 'width' | 'height'> = sample,
): ImageQualityMetrics {
  const { width, height, data } = sample

  if (
    !isValidDimension(width) ||
    !isValidDimension(height) ||
    !isValidDimension(source.width) ||
    !isValidDimension(source.height) ||
    width > source.width ||
    height > source.height ||
    data.length !== width * height * 4
  ) {
    throw new Error('Invalid image quality sample.')
  }

  const luma = new Float64Array(width * height).fill(NaN)

  let opaquePixelCount = 0
  let mean = 0
  let squaredDifferences = 0
  let darkPixelCount = 0
  let brightPixelCount = 0

  for (let index = 0; index < luma.length; index++) {
    const offset = index * 4

    // Exclude transparent and partially transparent pixels rather than treating
    // their undefined background color as part of the image.
    if (data[offset + 3] !== 255) continue

    const value = (2126 * data[offset] + 7152 * data[offset + 1] + 722 * data[offset + 2]) / 10000

    luma[index] = value

    opaquePixelCount++
    const delta = value - mean
    mean += delta / opaquePixelCount
    squaredDifferences += delta * (value - mean)

    if (value <= DARK_LUMA_LIMIT) darkPixelCount++
    if (value >= BRIGHT_LUMA_LIMIT) brightPixelCount++
  }

  return {
    sourceWidth: source.width,
    sourceHeight: source.height,
    sampleWidth: width,
    sampleHeight: height,
    opaquePixelCount,
    meanBrightness: opaquePixelCount > 0 ? mean : null,
    contrast:
      opaquePixelCount > 0 ? Math.sqrt(Math.max(0, squaredDifferences / opaquePixelCount)) : null,
    darkPixelFraction: opaquePixelCount > 0 ? darkPixelCount / opaquePixelCount : null,
    brightPixelFraction: opaquePixelCount > 0 ? brightPixelCount / opaquePixelCount : null,
    laplacianVariance: calculateLaplacianVariance(luma, width, height),
  }
}

export async function assessExaminationImageQuality(
  image: ExaminationImageSource,
): Promise<ImageQualityMetrics> {
  const url = URL.createObjectURL(image.file)

  try {
    const source = new Image()

    source.src = url
    await source.decode()

    if (source.naturalWidth !== image.width || source.naturalHeight !== image.height) {
      throw new Error('The image dimensions do not match the examination data.')
    }

    const dimensions = getImageQualitySampleDimensions(source.naturalWidth, source.naturalHeight)
    const canvas = document.createElement('canvas')

    try {
      canvas.width = dimensions.width
      canvas.height = dimensions.height

      const context = canvas.getContext('2d', { willReadFrequently: true })

      if (!context) {
        throw new Error('Unable to initialize the image quality canvas.')
      }

      context.imageSmoothingEnabled = true
      context.imageSmoothingQuality = 'high'
      context.drawImage(source, 0, 0, canvas.width, canvas.height)

      const sample = context.getImageData(0, 0, canvas.width, canvas.height)

      return calculateImageQualityMetrics(sample, image)
    } finally {
      canvas.width = 0
      canvas.height = 0
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}
