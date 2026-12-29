import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  assessExaminationImageQuality,
  calculateImageQualityMetrics,
  getImageQualitySampleDimensions,
} from './image-quality'

import type { ExaminationImage } from '../types/examination'
import type { ImageQualitySample } from '../types/image-quality'

type Pixel = readonly [number, number, number, number]

function createSample(
  width: number,
  height: number,
  pixel: (x: number, y: number) => Pixel,
): ImageQualitySample {
  const data = new Uint8ClampedArray(width * height * 4)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      data.set(pixel(x, y), (y * width + x) * 4)
    }
  }

  return { width, height, data }
}

function gray(value: number, alpha = 255): Pixel {
  return [value, value, value, alpha]
}

function createImage(width: number, height: number, name = 'ear.png'): ExaminationImage {
  return { file: new File(['image'], name, { type: 'image/png' }), width, height }
}

function createQualityFixture(width = 800, height = 400) {
  const sampleSize = getImageQualitySampleDimensions(width, height)
  const sample = createSample(sampleSize.width, sampleSize.height, () => gray(120))
  const context = {
    drawImage: vi.fn(),
    getImageData: vi.fn().mockReturnValue(sample),
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low',
  }
  const decode = vi.fn().mockResolvedValue(undefined)
  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn<() => typeof context | null>().mockReturnValue(context),
  }
  const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:quality')
  const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  const createElement = vi.fn().mockReturnValue(canvas)

  vi.stubGlobal(
    'Image',
    class {
      src = ''
      naturalWidth = width
      naturalHeight = height
      decode = decode
    },
  )
  vi.stubGlobal('document', { createElement })

  return { canvas, context, decode, createObjectURL, revokeObjectURL, createElement }
}

describe('getImageQualitySampleDimensions', () => {
  it.each([
    { width: 4000, height: 2000, expected: { width: 512, height: 256 } },
    { width: 2000, height: 4000, expected: { width: 256, height: 512 } },
    { width: 512, height: 512, expected: { width: 512, height: 512 } },
    { width: 320, height: 240, expected: { width: 320, height: 240 } },
    { width: 100000, height: 1, expected: { width: 512, height: 1 } },
  ])('returns bounded sample dimensions for $width × $height', ({ width, height, expected }) => {
    expect(getImageQualitySampleDimensions(width, height)).toEqual(expected)
  })

  it.each([0, -1, 3.5, NaN, Infinity])('rejects invalid dimension %s', (dimension) => {
    expect(() => getImageQualitySampleDimensions(dimension, 100)).toThrow(
      'Invalid image dimensions.',
    )
    expect(() => getImageQualitySampleDimensions(100, dimension)).toThrow(
      'Invalid image dimensions.',
    )
  })
})

describe('calculateImageQualityMetrics', () => {
  it('reports native resolution separately from sample resolution', () => {
    const sample = createSample(4, 4, () => gray(120))

    expect(calculateImageQualityMetrics(sample, { width: 800, height: 800 })).toEqual({
      sourceWidth: 800,
      sourceHeight: 800,
      sampleWidth: 4,
      sampleHeight: 4,
      opaquePixelCount: 16,
      meanBrightness: 120,
      contrast: 0,
      darkPixelFraction: 0,
      brightPixelFraction: 0,
      laplacianVariance: 0,
    })
  })

  it.each([
    { pixel: [255, 0, 0, 255] as const, expected: 54.213 },
    { pixel: [0, 255, 0, 255] as const, expected: 182.376 },
    { pixel: [0, 0, 255, 255] as const, expected: 18.411 },
  ])('uses weighted RGB luma for $pixel', ({ pixel, expected }) => {
    const sample = createSample(1, 1, () => pixel)

    expect(calculateImageQualityMetrics(sample).meanBrightness).toBeCloseTo(expected)
  })

  it('measures contrast and exposure fractions in a black and white pattern', () => {
    const sample = createSample(4, 4, (x, y) => gray((x + y) % 2 === 0 ? 0 : 255))
    const metrics = calculateImageQualityMetrics(sample)

    expect(metrics.meanBrightness).toBeCloseTo(127.5)
    expect(metrics.contrast).toBeCloseTo(127.5)
    expect(metrics.darkPixelFraction).toBe(0.5)
    expect(metrics.brightPixelFraction).toBe(0.5)
    expect(metrics.laplacianVariance).toBeCloseTo(1040400)
  })

  it('counts luma at the dark and bright thresholds inclusively', () => {
    const values = [15, 16, 239, 240]
    const sample = createSample(4, 1, (x) => gray(values[x]))
    const metrics = calculateImageQualityMetrics(sample)

    expect(metrics.darkPixelFraction).toBe(0.25)
    expect(metrics.brightPixelFraction).toBe(0.25)
  })

  it('excludes non-opaque pixels from all tonal metrics', () => {
    const pixels: Pixel[] = [gray(0, 0), gray(255, 128), gray(20), gray(220)]
    const metrics = calculateImageQualityMetrics(createSample(4, 1, (x) => pixels[x]))

    expect(metrics.opaquePixelCount).toBe(2)
    expect(metrics.meanBrightness).toBe(120)
    expect(metrics.contrast).toBe(100)
    expect(metrics.darkPixelFraction).toBe(0)
    expect(metrics.brightPixelFraction).toBe(0)
    expect(metrics.laplacianVariance).toBeNull()
  })

  it('returns unavailable metrics for an entirely transparent sample', () => {
    const metrics = calculateImageQualityMetrics(createSample(4, 4, () => gray(255, 0)))

    expect(metrics).toEqual({
      sourceWidth: 4,
      sourceHeight: 4,
      sampleWidth: 4,
      sampleHeight: 4,
      opaquePixelCount: 0,
      meanBrightness: null,
      contrast: null,
      darkPixelFraction: null,
      brightPixelFraction: null,
      laplacianVariance: null,
    })
  })

  it('reports stronger edge detail for alternating pixels than a uniform sample', () => {
    const patterned = createSample(4, 4, (x, y) => gray((x + y) % 2 === 0 ? 100 : 155))
    const uniform = createSample(4, 4, () => gray(127))

    expect(calculateImageQualityMetrics(patterned).laplacianVariance).toBeGreaterThan(0)
    expect(calculateImageQualityMetrics(uniform).laplacianVariance).toBe(0)
  })

  it('does not estimate edge detail from insufficient opaque neighborhoods', () => {
    const tiny = createSample(3, 3, () => gray(100))
    const transparentPattern = createSample(4, 4, (x, y) => gray(100, (x + y) % 2 === 0 ? 255 : 0))

    expect(calculateImageQualityMetrics(tiny).laplacianVariance).toBeNull()
    expect(calculateImageQualityMetrics(transparentPattern).laplacianVariance).toBeNull()
  })

  it('rejects invalid sample and source dimensions or inconsistent buffers', () => {
    const sample = createSample(4, 4, () => gray(100))

    expect(() => calculateImageQualityMetrics({ ...sample, width: 0 })).toThrow(
      'Invalid image quality sample.',
    )
    expect(() =>
      calculateImageQualityMetrics({ ...sample, data: new Uint8ClampedArray(3) }),
    ).toThrow('Invalid image quality sample.')
    expect(() => calculateImageQualityMetrics(sample, { width: 3, height: 4 })).toThrow(
      'Invalid image quality sample.',
    )
    expect(() => calculateImageQualityMetrics(sample, { width: 4, height: NaN })).toThrow(
      'Invalid image quality sample.',
    )
  })
})

describe('assessExaminationImageQuality', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('samples a temporary canvas and cleans up without modifying the source', async () => {
    const { canvas, context, createObjectURL, revokeObjectURL, createElement } =
      createQualityFixture()
    const image = createImage(800, 400)

    const metrics = await assessExaminationImageQuality(image)

    expect(createObjectURL).toHaveBeenCalledExactlyOnceWith(image.file)
    expect(createElement).toHaveBeenCalledExactlyOnceWith('canvas')
    expect(context.drawImage).toHaveBeenCalledExactlyOnceWith(expect.anything(), 0, 0, 512, 256)
    expect(context.getImageData).toHaveBeenCalledExactlyOnceWith(0, 0, 512, 256)
    expect(canvas.getContext).toHaveBeenCalledExactlyOnceWith('2d', { willReadFrequently: true })
    expect(context.imageSmoothingEnabled).toBe(true)
    expect(metrics.sourceWidth).toBe(800)
    expect(metrics.sourceHeight).toBe(400)
    expect(metrics.meanBrightness).toBe(120)
    expect(image.width).toBe(800)
    expect(image.height).toBe(400)
    expect(canvas.width).toBe(0)
    expect(canvas.height).toBe(0)
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:quality')
  })

  it('assesses the active cropped file rather than its retained original', async () => {
    const { createObjectURL } = createQualityFixture(200, 180)
    const original = createImage(800, 400, 'original.png')
    const cropped = {
      ...createImage(200, 180, 'ear-cropped.png'),
      preparation: { original, crop: { x: 20, y: 30, width: 200, height: 180 } },
    }

    const metrics = await assessExaminationImageQuality(cropped)

    expect(createObjectURL).toHaveBeenCalledExactlyOnceWith(cropped.file)
    expect(metrics.sourceWidth).toBe(200)
    expect(metrics.sourceHeight).toBe(180)
    expect(cropped.preparation.original).toBe(original)
  })

  it('returns independent metrics when assessing different ear images', async () => {
    const { context, createObjectURL } = createQualityFixture(4, 4)
    const left = createImage(4, 4, 'left.png')
    const right = createImage(4, 4, 'right.png')

    context.getImageData
      .mockReturnValueOnce(createSample(4, 4, () => gray(20)))
      .mockReturnValueOnce(createSample(4, 4, () => gray(220)))

    const leftMetrics = await assessExaminationImageQuality(left)
    const rightMetrics = await assessExaminationImageQuality(right)

    expect(leftMetrics.meanBrightness).toBe(20)
    expect(rightMetrics.meanBrightness).toBe(220)
    expect(createObjectURL).toHaveBeenNthCalledWith(1, left.file)
    expect(createObjectURL).toHaveBeenNthCalledWith(2, right.file)
  })

  it('releases the URL if decoding fails or dimensions do not match', async () => {
    const { decode, createElement, revokeObjectURL } = createQualityFixture()
    decode.mockRejectedValueOnce(new Error('Decode failed'))

    await expect(assessExaminationImageQuality(createImage(800, 400))).rejects.toThrow(
      'Decode failed',
    )
    await expect(assessExaminationImageQuality(createImage(799, 400))).rejects.toThrow(
      'The image dimensions do not match the examination data.',
    )

    expect(createElement).not.toHaveBeenCalled()
    expect(revokeObjectURL).toHaveBeenCalledTimes(2)
  })

  it('releases the canvas and URL when no rendering context is available', async () => {
    const { canvas, revokeObjectURL } = createQualityFixture()
    canvas.getContext.mockReturnValue(null)

    await expect(assessExaminationImageQuality(createImage(800, 400))).rejects.toThrow(
      'Unable to initialize the image quality canvas.',
    )

    expect(canvas.width).toBe(0)
    expect(canvas.height).toBe(0)
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:quality')
  })

  it('releases the canvas and URL when reading pixels fails', async () => {
    const { canvas, context, revokeObjectURL } = createQualityFixture()
    context.getImageData.mockImplementation(() => {
      throw new Error('Pixel read failed')
    })

    await expect(assessExaminationImageQuality(createImage(800, 400))).rejects.toThrow(
      'Pixel read failed',
    )

    expect(canvas.width).toBe(0)
    expect(canvas.height).toBe(0)
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:quality')
  })
})
