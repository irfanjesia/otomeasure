import { describe, expect, it } from 'vitest'

import { createEllipse, createPolygon, createRectangle } from './__tests__/fixtures'
import { getAnnotationArea } from './geometry'
import { validateAnnotationGeometry } from './geometry-validation'
import {
  getPolygonEdgeMidpoint,
  getPolygonInsertionHandles,
  insertPolygonVertex,
  removePolygonVertex,
  resolvePolygonVertexIndex,
} from './polygon-vertices'

const IMAGE_SIZE = 200

describe('polygon vertex insertion', () => {
  it.each(['membrane', 'perforation'] as const)(
    'inserts a midpoint without changing the %s area or mutating the original',
    (target) => {
      const original = createRectangle('boundary', target, 10, 20, 100, 60)
      const snapshot = structuredClone(original)

      const inserted = insertPolygonVertex(original, 0, IMAGE_SIZE, IMAGE_SIZE)

      expect(inserted).toEqual(
        createPolygon('boundary', target, [
          { x: 10, y: 20 },
          { x: 60, y: 20 },
          { x: 110, y: 20 },
          { x: 110, y: 80 },
          { x: 10, y: 80 },
        ]),
      )
      expect(getAnnotationArea(inserted)).toBe(getAnnotationArea(original))
      expect(validateAnnotationGeometry(inserted, IMAGE_SIZE, IMAGE_SIZE).isValid).toBe(true)
      expect(original).toEqual(snapshot)
      expect(removePolygonVertex(inserted, 1, IMAGE_SIZE, IMAGE_SIZE)).toEqual(original)
    },
  )

  it('inserts on the closing edge between the last and first vertices', () => {
    const original = createRectangle('boundary', 'membrane', 10, 20, 100, 60)

    expect(getPolygonEdgeMidpoint(original, 3)).toEqual({ x: 10, y: 50 })
    expect(insertPolygonVertex(original, 3, IMAGE_SIZE, IMAGE_SIZE)).toEqual(
      createPolygon('boundary', 'membrane', [
        { x: 10, y: 20 },
        { x: 110, y: 20 },
        { x: 110, y: 80 },
        { x: 10, y: 80 },
        { x: 10, y: 50 },
      ]),
    )
  })

  it('preserves the area of a concave polygon when splitting a diagonal edge', () => {
    const original = createPolygon('boundary', 'membrane', [
      { x: 10, y: 10 },
      { x: 100, y: 10 },
      { x: 60, y: 60 },
      { x: 100, y: 100 },
      { x: 10, y: 100 },
    ])

    expect(getPolygonEdgeMidpoint(original, 1)).toEqual({ x: 80, y: 35 })

    const inserted = insertPolygonVertex(original, 1, IMAGE_SIZE, IMAGE_SIZE)

    expect(inserted).not.toBe(original)
    expect(getAnnotationArea(inserted)).toBeCloseTo(getAnnotationArea(original))
  })

  it('does not insert on a degenerate edge or an edge with non-finite endpoints', () => {
    for (const x of [10, 10.0000001, NaN, Infinity]) {
      const original = createPolygon('boundary', 'membrane', [
        { x: 10, y: 10 },
        { x, y: 10 },
        { x: 100, y: 100 },
        { x: 10, y: 100 },
      ])

      expect(getPolygonEdgeMidpoint(original, 0)).toBeNull()
      expect(insertPolygonVertex(original, 0, IMAGE_SIZE, IMAGE_SIZE)).toBe(original)
    }
  })
})

describe('polygon vertex removal', () => {
  it.each([0, 1, 2, 3])('removes vertex %i from a rectangle to form a valid triangle', (index) => {
    const original = createRectangle('boundary', 'perforation', 10, 20, 100, 60)
    const snapshot = structuredClone(original)

    const removed = removePolygonVertex(original, index, IMAGE_SIZE, IMAGE_SIZE)

    expect(removed).not.toBe(original)
    expect(getAnnotationArea(removed)).toBe(getAnnotationArea(original) / 2)
    expect(validateAnnotationGeometry(removed, IMAGE_SIZE, IMAGE_SIZE).isValid).toBe(true)
    expect(original).toEqual(snapshot)
    expect(removePolygonVertex(removed, 0, IMAGE_SIZE, IMAGE_SIZE)).toBe(removed)
  })

  it('rejects removal that would collapse the boundary to a line', () => {
    const original = createPolygon('boundary', 'membrane', [
      { x: 10, y: 10 },
      { x: 50, y: 10 },
      { x: 100, y: 10 },
      { x: 50, y: 100 },
    ])

    expect(removePolygonVertex(original, 3, IMAGE_SIZE, IMAGE_SIZE)).toBe(original)
  })

  it('rejects removal that would introduce a self-intersection', () => {
    const original = createPolygon('boundary', 'membrane', [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 20 },
      { x: 20, y: 20 },
      { x: 20, y: 80 },
      { x: 100, y: 80 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ])

    expect(validateAnnotationGeometry(original, IMAGE_SIZE, IMAGE_SIZE).isValid).toBe(true)
    expect(removePolygonVertex(original, 0, IMAGE_SIZE, IMAGE_SIZE)).toBe(original)
  })
})

describe('polygon vertex editing safeguards', () => {
  it.each([-1, 4, 0.5, NaN, Infinity])('ignores invalid index %s', (index) => {
    const original = createRectangle('boundary', 'membrane', 10, 20, 100, 60)

    expect(getPolygonEdgeMidpoint(original, index)).toBeNull()
    expect(insertPolygonVertex(original, index, IMAGE_SIZE, IMAGE_SIZE)).toBe(original)
    expect(removePolygonVertex(original, index, IMAGE_SIZE, IMAGE_SIZE)).toBe(original)
  })

  it('leaves ellipse and freehand annotations unchanged', () => {
    const annotations = [
      createEllipse('ellipse', 'membrane', 50, 50, 20),
      createPolygon(
        'freehand',
        'perforation',
        [
          { x: 10, y: 10 },
          { x: 100, y: 10 },
          { x: 60, y: 60 },
          { x: 10, y: 100 },
        ],
        'freehand',
      ),
    ]

    for (const annotation of annotations) {
      expect(getPolygonEdgeMidpoint(annotation, 0)).toBeNull()
      expect(insertPolygonVertex(annotation, 0, IMAGE_SIZE, IMAGE_SIZE)).toBe(annotation)
      expect(removePolygonVertex(annotation, 0, IMAGE_SIZE, IMAGE_SIZE)).toBe(annotation)
    }
  })

  it('rejects edits with invalid image dimensions or an out-of-image result', () => {
    const original = createRectangle('boundary', 'membrane', 10, 20, 100, 60)

    for (const width of [0, -1, NaN, Infinity, 50]) {
      expect(insertPolygonVertex(original, 0, width, IMAGE_SIZE)).toBe(original)
      expect(removePolygonVertex(original, 0, width, IMAGE_SIZE)).toBe(original)
    }
  })
})

describe('polygon insertion handles', () => {
  it('returns one midpoint for each sufficiently spaced edge including the closing edge', () => {
    const polygon = createRectangle('boundary', 'membrane', 10, 20, 100, 80)

    expect(getPolygonInsertionHandles(polygon, 1)).toEqual([
      { edgeIndex: 0, point: { x: 60, y: 20 } },
      { edgeIndex: 1, point: { x: 110, y: 60 } },
      { edgeIndex: 2, point: { x: 60, y: 100 } },
      { edgeIndex: 3, point: { x: 10, y: 60 } },
    ])
  })

  it('hides crowded handles and reveals them when zooming in', () => {
    const polygon = createRectangle('boundary', 'perforation', 10, 20, 40, 40)

    expect(getPolygonInsertionHandles(polygon, 1)).toEqual([])
    expect(getPolygonInsertionHandles(polygon, 2).map((handle) => handle.edgeIndex)).toEqual([
      0, 1, 2, 3,
    ])
  })

  it('avoids a midpoint near a non-adjacent vertex', () => {
    const polygon = createPolygon('boundary', 'membrane', [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 50, y: 10 },
      { x: 0, y: 100 },
    ])

    const indices = getPolygonInsertionHandles(polygon, 1).map((handle) => handle.edgeIndex)

    expect(indices.includes(0)).toBe(false)
  })

  it('does not expose insertion handles for invalid scales or non-polygon annotations', () => {
    const polygon = createRectangle('boundary', 'membrane', 10, 20, 100, 80)

    for (const scale of [0, -1, NaN, Infinity]) {
      expect(getPolygonInsertionHandles(polygon, scale)).toEqual([])
    }

    expect(getPolygonInsertionHandles(createEllipse('ellipse', 'membrane', 50, 50, 40), 1)).toEqual(
      [],
    )
  })
})

describe('selected polygon vertex resolution', () => {
  it('resolves a vertex only for the exact selected polygon snapshot', () => {
    const polygon = createRectangle('boundary', 'membrane', 10, 20, 100, 60)
    const selection = { annotation: polygon, index: 2 }

    expect(resolvePolygonVertexIndex(polygon, selection)).toBe(2)
    expect(resolvePolygonVertexIndex(structuredClone(polygon), selection)).toBeNull()
    expect(resolvePolygonVertexIndex(null, selection)).toBeNull()
    expect(resolvePolygonVertexIndex(polygon, null)).toBeNull()
  })

  it('rejects a stale selection after insertion or removal changes vertex indices', () => {
    const polygon = createRectangle('boundary', 'membrane', 10, 20, 100, 60)
    const selection = { annotation: polygon, index: 2 }
    const inserted = insertPolygonVertex(polygon, 0, IMAGE_SIZE, IMAGE_SIZE)
    const removed = removePolygonVertex(polygon, 0, IMAGE_SIZE, IMAGE_SIZE)

    expect(resolvePolygonVertexIndex(inserted, selection)).toBeNull()
    expect(resolvePolygonVertexIndex(removed, selection)).toBeNull()
    expect(resolvePolygonVertexIndex(inserted, { annotation: inserted, index: 1 })).toBe(1)
  })

  it.each([-1, 4, 0.5, NaN, Infinity])('rejects an invalid selected vertex index %s', (index) => {
    const polygon = createRectangle('boundary', 'membrane', 10, 20, 100, 60)

    expect(resolvePolygonVertexIndex(polygon, { annotation: polygon, index })).toBeNull()
  })

  it('does not resolve a vertex from an ellipse or freehand boundary', () => {
    const annotations = [
      createEllipse('ellipse', 'membrane', 100, 100, 20),
      createPolygon(
        'freehand',
        'perforation',
        [
          { x: 10, y: 20 },
          { x: 110, y: 20 },
          { x: 110, y: 80 },
          { x: 10, y: 80 },
        ],
        'freehand',
      ),
    ]

    for (const annotation of annotations) {
      expect(resolvePolygonVertexIndex(annotation, { annotation, index: 0 })).toBeNull()
    }
  })
})
