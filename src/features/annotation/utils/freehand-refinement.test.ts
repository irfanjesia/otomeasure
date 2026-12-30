import { describe, expect, it } from 'vitest'

import { getFreehandRefinementAnchor, refineFreehandBoundary } from './freehand-refinement'
import { getAnnotationArea } from './geometry'
import { validateAnnotationGeometry } from './geometry-validation'

import type { PathAnnotation, Point } from '../types/annotation'

const IMAGE_SIZE = 200

function createFreehand(
  points: Point[] = [
    { x: 40, y: 40 },
    { x: 60, y: 40 },
    { x: 80, y: 40 },
    { x: 100, y: 40 },
    { x: 140, y: 40 },
    { x: 140, y: 140 },
    { x: 40, y: 140 },
  ],
): PathAnnotation {
  return { id: 'boundary', target: 'perforation', type: 'freehand', points }
}

function refine(annotation: PathAnnotation, point: Point, delta: Point, scale = 1) {
  const anchor = getFreehandRefinementAnchor(annotation, point, scale)

  if (!anchor) throw new Error('Expected a boundary anchor')

  return refineFreehandBoundary(annotation, anchor, delta, scale, IMAGE_SIZE, IMAGE_SIZE)
}

describe('freehand boundary refinement', () => {
  it('finds the closest point on a segment rather than requiring a sampled vertex', () => {
    const anchor = getFreehandRefinementAnchor(createFreehand(), { x: 70, y: 44 }, 1)

    expect(anchor).toEqual({ edgeIndex: 1, fraction: 0.5, point: { x: 70, y: 40 } })
  })

  it('uses screen-space hit tolerance at different zoom levels', () => {
    const annotation = createFreehand()
    const point = { x: 70, y: 52 }

    expect(getFreehandRefinementAnchor(annotation, point, 1)).not.toBeNull()
    expect(getFreehandRefinementAnchor(annotation, point, 2)).toBeNull()
    expect(getFreehandRefinementAnchor(annotation, { x: 90, y: 90 }, 1)).toBeNull()
  })

  it('does not expose refinement for polygons or invalid scales', () => {
    const annotation = createFreehand()

    expect(
      getFreehandRefinementAnchor({ ...annotation, type: 'polygon' }, { x: 70, y: 40 }, 1),
    ).toBeNull()
    expect(getFreehandRefinementAnchor(annotation, { x: 70, y: 40 }, 0)).toBeNull()
    expect(getFreehandRefinementAnchor(annotation, { x: 70, y: 40 }, Number.NaN)).toBeNull()
  })

  it('moves a local contour with falloff, preserving other points and the original', () => {
    const annotation = createFreehand()
    const snapshot = structuredClone(annotation)
    const updated = refine(annotation, { x: 80, y: 40 }, { x: 0, y: -10 })

    expect(updated.type).toBe('freehand')
    if (updated.type !== 'freehand') throw new Error('Expected a freehand boundary')

    expect(updated.points[2]).toEqual({ x: 80, y: 30 })
    expect(updated.points[1].y).toBeGreaterThan(30)
    expect(updated.points[1].y).toBeLessThan(40)
    expect(updated.points[4]).toBe(annotation.points[4])
    expect(updated.points[5]).toBe(annotation.points[5])
    expect(updated.points[6]).toBe(annotation.points[6])
    expect(getAnnotationArea(updated)).toBeGreaterThan(getAnnotationArea(annotation))
    expect(annotation).toEqual(snapshot)
    expect(updated.id).toBe(annotation.id)
    expect(updated.target).toBe(annotation.target)
    expect(validateAnnotationGeometry(updated, IMAGE_SIZE, IMAGE_SIZE).isValid).toBe(true)
  })

  it('inserts a local anchor on a sparsely sampled edge only for a nonzero drag', () => {
    const annotation = createFreehand()
    const point = { x: 140, y: 90 }
    const updated = refine(annotation, point, { x: 10, y: 0 })

    expect(refine(annotation, point, { x: 0, y: 0 })).toBe(annotation)
    if (updated.type !== 'freehand') throw new Error('Expected a freehand boundary')

    expect(updated.points).toHaveLength(annotation.points.length + 1)
    expect(updated.points[5]).toEqual({ x: 150, y: 90 })
    expect(updated.points[4]).toBe(annotation.points[4])
    expect(updated.points[6]).toBe(annotation.points[5])
  })

  it('refines the closing edge without moving distant points', () => {
    const annotation = createFreehand()
    const updated = refine(annotation, { x: 40, y: 90 }, { x: -10, y: 0 })

    if (updated.type !== 'freehand') throw new Error('Expected a freehand boundary')

    expect(updated.points.at(-1)).toEqual({ x: 30, y: 90 })
    expect(updated.points[0]).toBe(annotation.points[0])
    expect(updated.points[4]).toBe(annotation.points[4])
  })

  it('uses a narrower image-space region at higher zoom', () => {
    const annotation = createFreehand()
    const updated = refine(annotation, { x: 80, y: 40 }, { x: 0, y: -10 }, 3)

    if (updated.type !== 'freehand') throw new Error('Expected a freehand boundary')

    expect(updated.points[2]).toEqual({ x: 80, y: 30 })
    expect(updated.points[1]).toBe(annotation.points[1])
    expect(updated.points[3]).toBe(annotation.points[3])
  })

  it('leaves nearby but distant-along-contour edges unchanged', () => {
    const annotation = createFreehand([
      { x: 20, y: 40 },
      { x: 100, y: 40 },
      { x: 180, y: 40 },
      { x: 180, y: 60 },
      { x: 100, y: 60 },
      { x: 20, y: 60 },
    ])
    const updated = refine(annotation, { x: 100, y: 40 }, { x: 0, y: -8 })

    if (updated.type !== 'freehand') throw new Error('Expected a freehand boundary')

    expect(updated.points[1]).toEqual({ x: 100, y: 32 })
    expect(updated.points[4]).toBe(annotation.points[4])
  })

  it('moves duplicate closing samples together without breaking the closed contour', () => {
    const original = createFreehand()
    const annotation = createFreehand([...original.points, original.points[0]])
    const updated = refine(annotation, { x: 40, y: 40 }, { x: -5, y: -5 })

    if (updated.type !== 'freehand') throw new Error('Expected a freehand boundary')

    expect(updated.points[0]).toEqual({ x: 35, y: 35 })
    expect(updated.points.at(-1)).toEqual(updated.points[0])
    expect(validateAnnotationGeometry(updated, IMAGE_SIZE, IMAGE_SIZE).isValid).toBe(true)
  })

  it('rejects edits outside the image and self-intersecting edits', () => {
    const annotation = createFreehand()

    expect(refine(annotation, { x: 80, y: 40 }, { x: 0, y: -50 })).toBe(annotation)
    expect(refine(annotation, { x: 80, y: 40 }, { x: 0, y: 120 })).toBe(annotation)
  })

  it('rejects non-finite drags and preserves the annotation on a no-op', () => {
    const annotation = createFreehand()

    expect(refine(annotation, { x: 80, y: 40 }, { x: Number.NaN, y: 0 })).toBe(annotation)
    expect(refine(annotation, { x: 80, y: 40 }, { x: 0, y: 0 })).toBe(annotation)
  })
})
