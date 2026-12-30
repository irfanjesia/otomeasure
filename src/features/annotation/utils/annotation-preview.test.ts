import { describe, expect, it } from 'vitest'

import { createEllipse, createRectangle } from './__tests__/fixtures'
import { getPreviewAnnotations } from './annotation-preview'
import { resizeAnnotation, translateAnnotation } from './geometry'
import { calculateMeasurement } from './measurement'

describe('getPreviewAnnotations', () => {
  const membrane = createRectangle('membrane', 'membrane', 20, 20, 200, 200)
  const perforation = createRectangle('p1', 'perforation', 50, 50, 40, 50)
  const committed = [membrane, perforation]

  it('recalculates a resized perforation without changing committed annotations', () => {
    const resized = resizeAnnotation(perforation, 'right', { x: 40, y: 0 }, 500, 500)
    const preview = getPreviewAnnotations(committed, { source: committed, annotation: resized })

    expect(preview[0]).toBe(membrane)
    expect(preview[1]).toBe(resized)
    expect(committed[1]).toBe(perforation)

    const before = calculateMeasurement(committed, 500, 500)
    const during = calculateMeasurement(preview, 500, 500)

    expect(before.status).toBe('ready')
    expect(during.status).toBe('ready')

    if (before.status !== 'ready' || during.status !== 'ready') {
      throw new Error('Expected valid measurements')
    }

    expect(before.data.perforationPercentage).toBeCloseTo(5)
    expect(during.data.perforationPercentage).toBeCloseTo(10)
  })

  it('shows an invalid measurement when a preview moves outside the membrane', () => {
    const moved = translateAnnotation(perforation, { x: 200, y: 0 })
    const preview = getPreviewAnnotations(committed, { source: committed, annotation: moved })

    expect(calculateMeasurement(preview, 500, 500).status).toBe('invalid')
    expect(calculateMeasurement(committed, 500, 500).status).toBe('ready')
  })

  it('restores the exact original list after cancellation', () => {
    expect(getPreviewAnnotations(committed, null)).toBe(committed)
  })

  it('ignores a preview from another ear or an outdated history snapshot', () => {
    const moved = translateAnnotation(perforation, { x: 10, y: 0 })
    const differentSnapshot = [...committed]

    expect(getPreviewAnnotations(differentSnapshot, { source: committed, annotation: moved })).toBe(
      differentSnapshot,
    )
  })

  it('ignores unknown annotations and incompatible geometry or targets', () => {
    const replacements = [
      createEllipse('missing', 'perforation', 100, 100, 10),
      createEllipse('p1', 'perforation', 100, 100, 10),
      createRectangle('p1', 'membrane', 50, 50, 40, 50),
      perforation,
    ]

    for (const annotation of replacements) {
      expect(getPreviewAnnotations(committed, { source: committed, annotation })).toBe(committed)
    }
  })
})
