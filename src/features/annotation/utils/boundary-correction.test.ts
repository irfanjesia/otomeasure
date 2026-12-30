import { describe, expect, it } from 'vitest'

import { createPolygon, createRectangle } from './__tests__/fixtures'
import { annotationHistoryReducer, initialAnnotationHistory } from './annotation-history'
import { getPreviewAnnotations } from './annotation-preview'
import { getFreehandRefinementAnchor, refineFreehandBoundary } from './freehand-refinement'
import { movePolygonVertex } from './geometry'
import { calculateMeasurement } from './measurement'
import { insertPolygonVertex, removePolygonVertex } from './polygon-vertices'

import type { Annotation } from '../types/annotation'

const IMAGE_SIZE = 500

function measure(annotations: Annotation[]) {
  const result = calculateMeasurement(annotations, IMAGE_SIZE, IMAGE_SIZE)

  if (result.status !== 'ready') throw new Error('Expected a valid measurement')

  return result.data
}

function createHistory(boundary: Annotation) {
  const history = annotationHistoryReducer(initialAnnotationHistory, {
    type: 'add',
    annotation: createRectangle('membrane', 'membrane', 50, 50, 400, 400),
  })

  return annotationHistoryReducer(history, { type: 'add', annotation: boundary })
}

describe('boundary correction history and measurement', () => {
  it('preserves measurement on insertion and restores each committed edit', () => {
    const original = createRectangle('perforation', 'perforation', 150, 150, 100, 100)
    const history = createHistory(original)
    const before = measure(history.present)
    const inserted = insertPolygonVertex(original, 0, IMAGE_SIZE, IMAGE_SIZE)
    const insertion = annotationHistoryReducer(history, { type: 'update', annotation: inserted })

    expect(inserted).not.toBe(original)
    expect(measure(insertion.present)).toEqual(before)

    const moved = movePolygonVertex(inserted, 1, { x: 0, y: -20 }, IMAGE_SIZE, IMAGE_SIZE)
    const preview = getPreviewAnnotations(insertion.present, {
      source: insertion.present,
      annotation: moved,
    })
    const movement = annotationHistoryReducer(insertion, { type: 'update', annotation: moved })

    expect(measure(preview).perforatedArea).toBeGreaterThan(before.perforatedArea)
    expect(measure(movement.present)).toEqual(measure(preview))

    const removed = removePolygonVertex(moved, 1, IMAGE_SIZE, IMAGE_SIZE)
    const removal = annotationHistoryReducer(movement, { type: 'update', annotation: removed })

    expect(removal.past).toHaveLength(history.past.length + 3)
    expect(measure(removal.present)).toEqual(before)
    expect(annotationHistoryReducer(removal, { type: 'undo' }).present).toBe(movement.present)
    expect(annotationHistoryReducer(movement, { type: 'undo' }).present).toBe(insertion.present)
    expect(annotationHistoryReducer(insertion, { type: 'undo' }).present).toBe(history.present)
    const undone = annotationHistoryReducer(removal, { type: 'undo' })
    expect(annotationHistoryReducer(undone, { type: 'redo' }).present).toBe(removal.present)
  })

  it('isolates freehand previews, commits and cancelled edits from another history', () => {
    const original = createPolygon(
      'perforation',
      'perforation',
      [
        { x: 150, y: 150 },
        { x: 200, y: 150 },
        { x: 250, y: 150 },
        { x: 250, y: 250 },
        { x: 150, y: 250 },
      ],
      'freehand',
    )
    const history = createHistory(original)
    const other = createHistory(structuredClone(original))
    const before = measure(history.present)
    const anchor = getFreehandRefinementAnchor(original, { x: 200, y: 150 }, 1)

    if (!anchor) throw new Error('Expected a boundary anchor')

    const refined = refineFreehandBoundary(
      original,
      anchor,
      { x: 0, y: -20 },
      1,
      IMAGE_SIZE,
      IMAGE_SIZE,
    )
    const preview = { source: history.present, annotation: refined }
    const displayed = getPreviewAnnotations(history.present, preview)

    expect(measure(displayed).perforatedArea).toBeGreaterThan(before.perforatedArea)
    expect(getPreviewAnnotations(other.present, preview)).toBe(other.present)
    expect(getPreviewAnnotations(history.present, null)).toBe(history.present)

    const committed = annotationHistoryReducer(history, { type: 'update', annotation: refined })

    expect(committed.past).toHaveLength(history.past.length + 1)
    expect(measure(committed.present)).toEqual(measure(displayed))
    expect(getPreviewAnnotations(committed.present, preview)).toBe(committed.present)
    expect(measure(other.present)).toEqual(before)

    const undone = annotationHistoryReducer(committed, { type: 'undo' })
    const rejected = refineFreehandBoundary(
      original,
      anchor,
      { x: 0, y: -200 },
      1,
      IMAGE_SIZE,
      IMAGE_SIZE,
    )

    expect(rejected).toBe(original)
    expect(annotationHistoryReducer(undone, { type: 'update', annotation: rejected })).toBe(undone)
    expect(annotationHistoryReducer(undone, { type: 'redo' }).present).toBe(committed.present)
  })
})
