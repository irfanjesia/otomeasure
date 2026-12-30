import { describe, expect, it } from 'vitest'

import {
  createExaminationSetupData,
  getStartableExaminationSetup,
  updateSetupImage,
} from './examination-setup'
import { calculateImageQualityMetrics } from './image-quality'
import { getImageQualityAdvisories } from './image-quality-advisories'

import type { ImageQualityAdvisoryCode, ImageQualityMetrics } from '../types/image-quality'

const baseline: ImageQualityMetrics = {
  sourceWidth: 640,
  sourceHeight: 480,
  sampleWidth: 512,
  sampleHeight: 384,
  opaquePixelCount: 512 * 384,
  meanBrightness: 128,
  contrast: 40,
  darkPixelFraction: 0.05,
  brightPixelFraction: 0.05,
  laplacianVariance: 100,
}

function advisoryCodes(overrides: Partial<ImageQualityMetrics> = {}): ImageQualityAdvisoryCode[] {
  return getImageQualityAdvisories({ ...baseline, ...overrides }).map((advisory) => advisory.code)
}

describe('getImageQualityAdvisories', () => {
  it('returns no advisories for metrics within the provisional thresholds', () => {
    expect(advisoryCodes()).toEqual([])
  })

  it('assesses native resolution rather than the analysis sample size', () => {
    expect(
      advisoryCodes({ sourceWidth: 255, sampleWidth: 255, opaquePixelCount: 255 * 384 }),
    ).toEqual(['low-resolution'])
    expect(
      advisoryCodes({ sourceHeight: 255, sampleHeight: 255, opaquePixelCount: 512 * 255 }),
    ).toEqual(['low-resolution'])
    expect(
      advisoryCodes({
        sourceWidth: 256,
        sourceHeight: 256,
        sampleWidth: 256,
        sampleHeight: 256,
        opaquePixelCount: 256 * 256,
      }),
    ).toEqual([])
    expect(
      advisoryCodes({ sampleWidth: 100, sampleHeight: 100, opaquePixelCount: 100 * 100 }),
    ).toEqual([])
  })

  it('uses strict brightness limits and avoids redundant exposure advisories', () => {
    expect(advisoryCodes({ meanBrightness: 44.9, darkPixelFraction: 0.6 })).toEqual([
      'low-brightness',
    ])
    expect(advisoryCodes({ meanBrightness: 210.1, brightPixelFraction: 0.4 })).toEqual([
      'high-brightness',
    ])
    expect(advisoryCodes({ meanBrightness: 45 })).toEqual([])
    expect(advisoryCodes({ meanBrightness: 210 })).toEqual([])
  })

  it('uses inclusive exposure fraction limits and can flag both tonal extremes', () => {
    expect(advisoryCodes({ darkPixelFraction: 0.499, brightPixelFraction: 0.249 })).toEqual([])
    expect(advisoryCodes({ darkPixelFraction: 0.5 })).toEqual(['many-dark-pixels'])
    expect(advisoryCodes({ brightPixelFraction: 0.25 })).toEqual(['many-bright-pixels'])
    expect(advisoryCodes({ darkPixelFraction: 0.5, brightPixelFraction: 0.25 })).toEqual([
      'many-dark-pixels',
      'many-bright-pixels',
    ])
  })

  it('uses a strict contrast threshold', () => {
    expect(advisoryCodes({ contrast: 19.99 })).toEqual(['low-contrast'])
    expect(advisoryCodes({ contrast: 20 })).toEqual([])
  })

  it('reports limited edge detail only when a sufficiently large sample has a low estimate', () => {
    expect(advisoryCodes({ laplacianVariance: 24.99 })).toEqual(['limited-edge-detail'])
    expect(advisoryCodes({ laplacianVariance: 25 })).toEqual([])
    expect(
      advisoryCodes({
        sampleWidth: 127,
        opaquePixelCount: 127 * 384,
        laplacianVariance: 0,
      }),
    ).toEqual([])
    expect(
      advisoryCodes({
        sampleWidth: 128,
        opaquePixelCount: 128 * 384,
        laplacianVariance: 0,
      }),
    ).toEqual(['limited-edge-detail'])
    expect(advisoryCodes({ laplacianVariance: null })).toEqual([])
  })

  it('limits assessment when opaque coverage is below half the sample', () => {
    expect(
      advisoryCodes({
        sourceWidth: 200,
        sampleWidth: 200,
        opaquePixelCount: (200 * 384) / 2 - 1,
        meanBrightness: 0,
        contrast: 0,
        darkPixelFraction: 1,
        laplacianVariance: 0,
      }),
    ).toEqual(['low-resolution', 'limited-opaque-coverage'])

    expect(advisoryCodes({ opaquePixelCount: (512 * 384) / 2 })).toEqual([])
  })

  it('does not interpret unavailable metrics as zero or poor quality', () => {
    expect(
      advisoryCodes({
        meanBrightness: null,
        contrast: null,
        darkPixelFraction: null,
        brightPixelFraction: null,
        laplacianVariance: null,
      }),
    ).toEqual([])

    expect(
      advisoryCodes({
        opaquePixelCount: 0,
        meanBrightness: null,
        contrast: null,
        darkPixelFraction: null,
        brightPixelFraction: null,
        laplacianVariance: null,
      }),
    ).toEqual(['limited-opaque-coverage'])
  })

  it('returns distinct, ordered and descriptive advisory entries', () => {
    const advisories = getImageQualityAdvisories({
      ...baseline,
      sourceWidth: 200,
      sampleWidth: 200,
      opaquePixelCount: 200 * 384,
      meanBrightness: 10,
      darkPixelFraction: 1,
      contrast: 0,
      laplacianVariance: 0,
    })

    expect(advisories.map(({ code }) => code)).toEqual([
      'low-resolution',
      'low-brightness',
      'low-contrast',
      'limited-edge-detail',
    ])
    expect(new Set(advisories.map(({ code }) => code)).size).toBe(advisories.length)

    for (const advisory of advisories) {
      expect(advisory.title.length).toBeGreaterThan(0)
      expect(advisory.description.length).toBeGreaterThan(0)
    }
  })

  it('keeps general quality advisories separate from examination readiness', () => {
    const data = new Uint8ClampedArray(128 * 128 * 4)

    for (let index = 3; index < data.length; index += 4) {
      data[index] = 255
    }

    const metrics = calculateImageQualityMetrics({ width: 128, height: 128, data })
    const image = {
      file: new File(['image'], 'left.png', { type: 'image/png' }),
      width: 128,
      height: 128,
    }
    const setup = updateSetupImage(createExaminationSetupData(), 'left', image)

    expect(getImageQualityAdvisories(metrics).map(({ code }) => code)).toEqual([
      'low-resolution',
      'low-brightness',
      'low-contrast',
      'limited-edge-detail',
    ])
    expect(getStartableExaminationSetup(setup)).toEqual({ earSide: 'left', image })
  })
})
