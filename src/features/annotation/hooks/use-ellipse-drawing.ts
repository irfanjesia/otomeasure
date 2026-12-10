import { useCallback, useRef, useState } from 'react'

import { ELLIPSE_MIN_AREA, ELLIPSE_MIN_RADIUS } from '../constants/annotation'
import { createAnnotationId } from '../utils/annotation-id'
import { getEllipseArea, getEllipseGeometry } from '../utils/geometry'

import type { AnnotationTarget, EllipseAnnotation, Point } from '../types/annotation'

interface EllipseSession {
  pointerId: number
  start: Point
  scale: number
  annotation: EllipseAnnotation
}

export function useEllipseDrawing() {
  const sessionRef = useRef<EllipseSession | null>(null)

  const [draft, setDraft] = useState<EllipseAnnotation | null>(null)

  function startDrawing(point: Point, target: AnnotationTarget, pointerId: number, scale: number) {
    if (sessionRef.current) return

    const annotation: EllipseAnnotation = {
      id: createAnnotationId(),
      type: 'ellipse',
      target,
      center: point,
      radiusX: 0,
      radiusY: 0,
    }

    sessionRef.current = {
      pointerId,
      start: point,
      scale,
      annotation,
    }

    setDraft(annotation)
  }

  function updateDrawing(point: Point, pointerId: number, constrainToCircle = false) {
    const session = sessionRef.current

    if (!session || session.pointerId !== pointerId) return

    const geometry = getEllipseGeometry(session.start, point, constrainToCircle)

    const annotation: EllipseAnnotation = {
      ...session.annotation,
      ...geometry,
    }

    sessionRef.current = {
      ...session,
      annotation,
    }

    setDraft(annotation)
  }

  const cancelDrawing = useCallback(() => {
    sessionRef.current = null
    setDraft(null)
  }, [])

  function finishDrawing(
    point: Point,
    pointerId: number,
    constrainToCircle = false,
  ): EllipseAnnotation | null {
    if (sessionRef.current?.pointerId !== pointerId) {
      return null
    }

    updateDrawing(point, pointerId, constrainToCircle)

    const session = sessionRef.current

    cancelDrawing()

    if (!session) return null

    const { annotation, scale } = session

    const screenRadiusX = annotation.radiusX * scale
    const screenRadiusY = annotation.radiusY * scale

    if (screenRadiusX < ELLIPSE_MIN_RADIUS || screenRadiusY < ELLIPSE_MIN_RADIUS) {
      return null
    }

    const screenArea = getEllipseArea(annotation.radiusX, annotation.radiusY) * scale ** 2

    if (screenArea < ELLIPSE_MIN_AREA) {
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
    updateDrawing,
    finishDrawing,
    cancelDrawing,
    isDrawingPointer,
    hasActiveDrawing,
  }
}
