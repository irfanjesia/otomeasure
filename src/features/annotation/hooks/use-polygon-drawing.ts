import { useCallback, useRef, useState } from 'react'

import {
  POLYGON_CLOSE_DISTANCE,
  POLYGON_MIN_AREA,
  POLYGON_MIN_POINT_DISTANCE,
  POLYGON_MIN_POINTS,
} from '../constants/annotation'
import { createAnnotationId } from '../utils/annotation-id'
import { getPointDistance, getPolygonArea } from '../utils/geometry'

import type { AnnotationTarget, PathAnnotation, Point } from '../types/annotation'

export function usePolygonDrawing() {
  const draftRef = useRef<PathAnnotation | null>(null)
  const redoPointsRef = useRef<Point[]>([])

  const [draft, setDraft] = useState<PathAnnotation | null>(null)
  const [previewPoint, setPreviewPoint] = useState<Point | null>(null)
  const [redoPointCount, setRedoPointCount] = useState(0)

  const canUndoPoint = (draft?.points.length ?? 0) > 0

  const canRedoPoint = redoPointCount > 0

  function updateDraft(annotation: PathAnnotation) {
    draftRef.current = annotation
    setDraft(annotation)
  }

  function updateRedoPoints(points: Point[]) {
    redoPointsRef.current = points
    setRedoPointCount(points.length)
  }

  const cancelDrawing = useCallback(() => {
    draftRef.current = null
    redoPointsRef.current = []

    setDraft(null)
    setPreviewPoint(null)
    setRedoPointCount(0)
  }, [])

  function finishDrawing(scale: number): PathAnnotation | null {
    const annotation = draftRef.current

    if (!annotation || annotation.points.length < POLYGON_MIN_POINTS) {
      return null
    }

    const screenArea = getPolygonArea(annotation.points) * scale ** 2

    if (screenArea < POLYGON_MIN_AREA) {
      return null
    }

    cancelDrawing()

    return annotation
  }

  function addPoint(point: Point, target: AnnotationTarget, scale: number): PathAnnotation | null {
    const annotation = draftRef.current

    if (!annotation || annotation.target !== target || annotation.points.length === 0) {
      updateRedoPoints([])

      setPreviewPoint(null)

      updateDraft({
        id: createAnnotationId(),
        type: 'polygon',
        target,
        points: [point],
      })

      return null
    }

    const { points } = annotation

    const firstPoint = points[0]
    const lastPoint = points[points.length - 1]

    const distanceFromStart = getPointDistance(firstPoint, point) * scale

    if (points.length >= POLYGON_MIN_POINTS && distanceFromStart <= POLYGON_CLOSE_DISTANCE) {
      return finishDrawing(scale)
    }

    const distanceFromLast = getPointDistance(lastPoint, point) * scale

    if (distanceFromLast < POLYGON_MIN_POINT_DISTANCE) {
      return null
    }

    updateRedoPoints([])

    updateDraft({
      ...annotation,
      points: [...points, point],
    })

    return null
  }

  function removeLastPoint() {
    const annotation = draftRef.current

    if (!annotation || annotation.points.length === 0) {
      return
    }

    const lastPoint = annotation.points[annotation.points.length - 1]

    updateRedoPoints([lastPoint, ...redoPointsRef.current])

    updateDraft({
      ...annotation,
      points: annotation.points.slice(0, -1),
    })

    setPreviewPoint(null)
  }

  function restoreLastPoint(): boolean {
    const annotation = draftRef.current

    if (!annotation || redoPointsRef.current.length === 0) {
      return false
    }

    const [nextPoint, ...remainingPoints] = redoPointsRef.current

    updateRedoPoints(remainingPoints)

    updateDraft({
      ...annotation,
      points: [...annotation.points, nextPoint],
    })

    setPreviewPoint(null)

    return true
  }

  function hasActiveDrawing(): boolean {
    return draftRef.current !== null
  }

  function hasRedoPoints(): boolean {
    return redoPointsRef.current.length > 0
  }

  return {
    draft,
    previewPoint,
    setPreviewPoint,

    canUndoPoint,
    canRedoPoint,

    addPoint,
    finishDrawing,
    removeLastPoint,
    restoreLastPoint,
    cancelDrawing,

    hasActiveDrawing,
    hasRedoPoints,
  }
}
