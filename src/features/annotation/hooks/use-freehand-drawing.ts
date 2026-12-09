import { useCallback, useRef, useState } from 'react'

import {
  FREEHAND_MIN_AREA,
  FREEHAND_MIN_POINTS,
  FREEHAND_POINT_DISTANCE,
} from '../constants/annotation'
import { createAnnotationId } from '../utils/annotation-id'
import { getPointDistance, getPolygonArea } from '../utils/geometry'

import type { AnnotationTarget, PathAnnotation, Point } from '../types/annotation'

interface FreehandSession {
  pointerId: number
  scale: number
  annotation: PathAnnotation
}

export function useFreehandDrawing() {
  const sessionRef = useRef<FreehandSession | null>(null)

  const [draft, setDraft] = useState<PathAnnotation | null>(null)

  function startDrawing(point: Point, target: AnnotationTarget, pointerId: number, scale: number) {
    if (sessionRef.current) return

    const annotation: PathAnnotation = {
      id: createAnnotationId(),
      type: 'freehand',
      target,
      points: [point],
    }

    sessionRef.current = {
      pointerId,
      scale,
      annotation,
    }

    setDraft(annotation)
  }

  function appendPoint(point: Point, pointerId: number, force = false) {
    const session = sessionRef.current

    if (!session || session.pointerId !== pointerId) return

    const { annotation, scale } = session

    const lastPoint = annotation.points[annotation.points.length - 1]

    const distance = getPointDistance(lastPoint, point) * scale

    if (distance === 0) return

    if (!force && distance < FREEHAND_POINT_DISTANCE) return

    const updatedAnnotation: PathAnnotation = {
      ...annotation,
      points: [...annotation.points, point],
    }

    sessionRef.current = {
      ...session,
      annotation: updatedAnnotation,
    }

    setDraft(updatedAnnotation)
  }

  const cancelDrawing = useCallback(() => {
    sessionRef.current = null
    setDraft(null)
  }, [])

  function finishDrawing(point: Point, pointerId: number): PathAnnotation | null {
    if (sessionRef.current?.pointerId !== pointerId) return null

    appendPoint(point, pointerId, true)

    const session = sessionRef.current

    cancelDrawing()

    if (!session) return null

    const { annotation, scale } = session

    if (annotation.points.length < FREEHAND_MIN_POINTS) {
      return null
    }

    const screenArea = getPolygonArea(annotation.points) * scale ** 2

    if (screenArea < FREEHAND_MIN_AREA) {
      return null
    }

    return annotation
  }

  function isDrawingPointer(pointerId: number): boolean {
    return sessionRef.current?.pointerId === pointerId
  }

  function hasActiveDrawing(): boolean {
    return sessionRef.current !== null
  }

  return {
    draft,
    startDrawing,
    appendPoint,
    finishDrawing,
    cancelDrawing,
    isDrawingPointer,
    hasActiveDrawing,
  }
}
