import { describe, expect, it } from 'vitest'

import { createEllipse, createPolygon, createRectangle } from './__tests__/fixtures'
import { annotationHistoryReducer, initialAnnotationHistory } from './annotation-history'
import { getPreviewAnnotations } from './annotation-preview'
import {
  constrainAnnotationTranslation,
  getAnnotationArea,
  getAnnotationBounds,
  movePolygonVertex,
  resizeAnnotation,
  translateAnnotation,
} from './geometry'
import { calculateMeasurement } from './measurement'

import type { Annotation, AnnotationTarget } from '../types/annotation'

const IMAGE_SIZE = 500

const SHAPES = ['circle', 'ellipse', 'polygon', 'freehand'] as const

type Shape = (typeof SHAPES)[number]

const TRANSFORM_CASES = SHAPES.flatMap((shape) =>
  (['membrane', 'perforation'] as const).map((target) => ({ shape, target })),
)

function createBoundary(shape: Shape, target: AnnotationTarget): Annotation {
  const radius = target === 'membrane' ? 100 : 20
  const center = 250

  if (shape === 'circle' || shape === 'ellipse') {
    return createEllipse(
      target,
      target,
      center,
      center,
      radius,
      shape === 'circle' ? radius : radius * 0.8,
    )
  }

  if (shape === 'polygon') {
    return createRectangle(target, target, center - radius, center - radius, radius * 2, radius * 2)
  }

  return createPolygon(
    target,
    target,
    [
      { x: center - radius, y: center - radius * 0.5 },
      { x: center - radius * 0.5, y: center - radius },
      { x: center + radius * 0.6, y: center - radius },
      { x: center + radius, y: center - radius * 0.4 },
      { x: center + radius * 0.8, y: center + radius * 0.8 },
      { x: center - radius * 0.5, y: center + radius },
      { x: center - radius, y: center + radius * 0.4 },
    ],
    'freehand',
  )
}

function createHistory(shape: Shape, target: AnnotationTarget) {
  const membrane =
    target === 'membrane'
      ? createBoundary(shape, target)
      : createRectangle('membrane', 'membrane', 100, 100, 300, 300)
  const perforation =
    target === 'perforation'
      ? createBoundary(shape, target)
      : createEllipse('perforation', 'perforation', 250, 250, 15)

  const history = annotationHistoryReducer(initialAnnotationHistory, {
    type: 'add',
    annotation: membrane,
  })

  return annotationHistoryReducer(history, { type: 'add', annotation: perforation })
}

function measure(annotations: Annotation[]) {
  return calculateMeasurement(annotations, IMAGE_SIZE, IMAGE_SIZE)
}

function requireReady(annotations: Annotation[]) {
  const result = measure(annotations)

  if (result.status !== 'ready') throw new Error('Expected a valid measurement')

  return result.data
}

describe('annotation transformation history', () => {
  it.each(TRANSFORM_CASES)(
    'previews, commits, undoes and redoes resizing and moving $shape $target annotations',
    ({ shape, target }) => {
      const history = createHistory(shape, target)
      const original = history.present.find((annotation) => annotation.target === target)

      if (!original) throw new Error('Expected the annotation to transform')

      const originalSnapshot = structuredClone(history)
      const before = requireReady(history.present)
      const { width } = getAnnotationBounds(original)

      const firstResize = resizeAnnotation(
        original,
        'right',
        { x: width * 0.1, y: 0 },
        IMAGE_SIZE,
        IMAGE_SIZE,
        4,
        true,
      )
      const resized = resizeAnnotation(
        original,
        'right',
        { x: width * 0.5, y: 0 },
        IMAGE_SIZE,
        IMAGE_SIZE,
        4,
        true,
      )

      const firstPreview = getPreviewAnnotations(history.present, {
        source: history.present,
        annotation: firstResize,
      })
      const finalPreview = getPreviewAnnotations(history.present, {
        source: history.present,
        annotation: resized,
      })

      expect(firstPreview).not.toEqual(finalPreview)
      expect(history).toEqual(originalSnapshot)
      expect(getAnnotationArea(resized)).toBeCloseTo(getAnnotationArea(original) * 2.25)

      const resizedMeasurement = requireReady(finalPreview)
      const expectedPercentage =
        target === 'membrane'
          ? before.perforationPercentage / 2.25
          : before.perforationPercentage * 2.25

      expect(resizedMeasurement.perforationPercentage).toBeCloseTo(expectedPercentage)

      const committed = annotationHistoryReducer(history, {
        type: 'update',
        annotation: resized,
      })

      expect(committed.past).toHaveLength(history.past.length + 1)
      expect(committed.past.at(-1)).toBe(history.present)
      expect(committed.present).toEqual(finalPreview)
      expect(requireReady(committed.present)).toEqual(resizedMeasurement)

      const delta = constrainAnnotationTranslation(resized, { x: 5, y: -3 }, IMAGE_SIZE, IMAGE_SIZE)
      const moved = translateAnnotation(resized, delta)
      const movePreview = getPreviewAnnotations(committed.present, {
        source: committed.present,
        annotation: moved,
      })

      expect(moved).not.toEqual(resized)
      expect(getAnnotationArea(moved)).toBeCloseTo(getAnnotationArea(resized))
      expect(requireReady(movePreview).perforationPercentage).toBeCloseTo(expectedPercentage)

      const movedHistory = annotationHistoryReducer(committed, {
        type: 'update',
        annotation: moved,
      })

      expect(movedHistory.past).toHaveLength(history.past.length + 2)
      expect(movedHistory.present).toEqual(movePreview)

      const undoMove = annotationHistoryReducer(movedHistory, { type: 'undo' })
      const undoResize = annotationHistoryReducer(undoMove, { type: 'undo' })

      expect(undoMove.present).toBe(committed.present)
      expect(undoResize.present).toBe(history.present)
      expect(requireReady(undoResize.present)).toEqual(before)

      const redoResize = annotationHistoryReducer(undoResize, { type: 'redo' })
      const redoMove = annotationHistoryReducer(redoResize, { type: 'redo' })

      expect(redoResize.present).toBe(committed.present)
      expect(redoMove.present).toBe(movedHistory.present)
      expect(history).toEqual(originalSnapshot)
    },
  )

  it('preserves redo after a cancelled or unchanged transformation', () => {
    const history = createHistory('circle', 'perforation')
    const original = history.present[1]
    const moved = translateAnnotation(original, { x: 10, y: 0 })
    const committed = annotationHistoryReducer(history, { type: 'update', annotation: moved })
    const undone = annotationHistoryReducer(committed, { type: 'undo' })

    const preview = getPreviewAnnotations(undone.present, {
      source: undone.present,
      annotation: translateAnnotation(original, { x: -10, y: 0 }),
    })

    expect(preview).not.toBe(undone.present)
    expect(getPreviewAnnotations(undone.present, null)).toBe(undone.present)

    const unchanged = resizeAnnotation(original, 'right', { x: 0, y: 20 }, IMAGE_SIZE, IMAGE_SIZE)

    expect(unchanged).toBe(original)
    expect(annotationHistoryReducer(undone, { type: 'update', annotation: unchanged })).toBe(undone)
    expect(undone.future).toEqual([committed.present])
    expect(annotationHistoryReducer(undone, { type: 'redo' }).present).toBe(committed.present)
  })

  it('discards a stale preview and clears redo on a new committed edit after undo', () => {
    const history = createHistory('polygon', 'perforation')
    const original = history.present[1]
    const edited = movePolygonVertex(original, 1, { x: 10, y: 0 }, IMAGE_SIZE, IMAGE_SIZE)
    const preview = { source: history.present, annotation: edited }

    const displayed = getPreviewAnnotations(history.present, preview)
    expect(requireReady(displayed).perforatedArea).toBeGreaterThan(
      requireReady(history.present).perforatedArea,
    )

    const committed = annotationHistoryReducer(history, { type: 'update', annotation: edited })

    expect(getPreviewAnnotations(committed.present, preview)).toBe(committed.present)

    const undone = annotationHistoryReducer(committed, { type: 'undo' })
    const alternative = movePolygonVertex(original, 1, { x: -5, y: 0 }, IMAGE_SIZE, IMAGE_SIZE)
    const branch = annotationHistoryReducer(undone, { type: 'update', annotation: alternative })

    expect(branch.future).toEqual([])
    expect(annotationHistoryReducer(branch, { type: 'redo' })).toBe(branch)
    expect(requireReady(branch.present).perforatedArea).toBeLessThan(
      requireReady(history.present).perforatedArea,
    )
  })
})
