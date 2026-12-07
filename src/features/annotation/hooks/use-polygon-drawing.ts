import { useCallback, useRef, useState } from 'react'

import {
  POLYGON_CLOSE_DISTANCE,
  POLYGON_MIN_AREA,
  POLYGON_MIN_POINT_DISTANCE,
  POLYGON_MIN_POINTS,
} from '../constants/annotation'

import type { AnnotationTarget, PathAnnotation, Point } from '../types/annotation'

import { getPointDistance, getPolygonArea } from '../utils/geometry'

export function usePolygonDrawing() {
  const draftRef = useRef<PathAnnotation | null>(null)

  const [draft, setDraft] = useState<PathAnnotation | null>(null)
  const [previewPoint, setPreviewPoint] = useState<Point | null>(null)

  function updateDraft(annotation: PathAnnotation) {
    draftRef.current = annotation
    setDraft(annotation)
  }

  const cancelDrawing = useCallback(() => {
    draftRef.current = null
    setDraft(null)
    setPreviewPoint(null)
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

    if (!annotation || annotation.target !== target) {
      setPreviewPoint(null)

      updateDraft({
        id: crypto.randomUUID(),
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

    updateDraft({
      ...annotation,
      points: [...points, point],
    })

    return null
  }

  function removeLastPoint() {
    const annotation = draftRef.current

    if (!annotation) return

    if (annotation.points.length <= 1) {
      cancelDrawing()
      return
    }

    updateDraft({
      ...annotation,
      points: annotation.points.slice(0, -1),
    })
  }

  function hasActiveDrawing(): boolean {
    return draftRef.current !== null
  }

  return {
    draft,
    previewPoint,
    setPreviewPoint,
    addPoint,
    finishDrawing,
    removeLastPoint,
    cancelDrawing,
    hasActiveDrawing,
  }
}
