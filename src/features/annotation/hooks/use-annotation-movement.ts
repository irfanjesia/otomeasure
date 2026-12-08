import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

import type { Annotation, Point, ResizeHandle, ViewportTransform } from '../types/annotation'

import {
  constrainAnnotationTranslation,
  getPointDistance,
  hasValidAnnotationGeometry,
  movePolygonVertex,
  resizeAnnotation,
  translateAnnotation,
} from '../utils/geometry'

import { screenToImagePoint } from '../utils/viewport'

const MOVEMENT_THRESHOLD = 4

interface MovementSession {
  pointerId: number
  element: HTMLDivElement
  start: Point
  annotation: Annotation | null
  hitId: string | null
  resizeHandle: ResizeHandle | null
  vertexIndex: number | null
  moved: boolean
}

interface UseAnnotationMovementOptions {
  enabled: boolean
  annotations: Annotation[]
  hiddenAnnotationIds: ReadonlySet<string>
  selectedAnnotationId: string | null
  width: number
  height: number
  imageWidth: number
  imageHeight: number
  transform: ViewportTransform
  isVertexEditMode: boolean
  getAnnotationId: (point: Point) => string | null
  getResizeHandle: (point: Point) => ResizeHandle | null
  getVertexIndex: (point: Point) => number | null
  onSelect: (id: string) => void
  onDeselect: () => void
  onUpdate: (annotation: Annotation) => void
  onEscape: () => void
}

export function useAnnotationMovement({
  enabled,
  annotations,
  hiddenAnnotationIds,
  selectedAnnotationId,
  width,
  height,
  imageWidth,
  imageHeight,
  transform,
  isVertexEditMode,
  getAnnotationId,
  getResizeHandle,
  getVertexIndex,
  onSelect,
  onDeselect,
  onUpdate,
  onEscape,
}: UseAnnotationMovementOptions) {
  const sessionRef = useRef<MovementSession | null>(null)

  const [preview, setPreview] = useState<Annotation | null>(null)

  const [isMoving, setIsMoving] = useState(false)

  const [isResizing, setIsResizing] = useState(false)

  const [isEditingVertex, setIsEditingVertex] = useState(false)

  const cancelMovement = useCallback(() => {
    const session = sessionRef.current

    if (!session) return

    sessionRef.current = null

    setPreview(null)
    setIsMoving(false)
    setIsResizing(false)
    setIsEditingVertex(false)

    if (session.element.hasPointerCapture(session.pointerId)) {
      session.element.releasePointerCapture(session.pointerId)
    }
  }, [])

  useEffect(() => {
    cancelMovement()
  }, [
    enabled,
    annotations,
    hiddenAnnotationIds,
    selectedAnnotationId,
    isVertexEditMode,
    width,
    height,
    imageWidth,
    imageHeight,
    transform.scale,
    transform.position.x,
    transform.position.y,
    cancelMovement,
  ])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) {
        return
      }

      if (
        !enabled ||
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat
      ) {
        return
      }

      const target = event.target

      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest('input, textarea, select'))
      ) {
        return
      }

      if (sessionRef.current) {
        event.preventDefault()
        cancelMovement()
        return
      }

      if (selectedAnnotationId !== null) {
        event.preventDefault()
        onEscape()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [enabled, selectedAnnotationId, cancelMovement, onEscape])

  function getScreenPoint(event: ReactPointerEvent<HTMLDivElement>): Point {
    const bounds = event.currentTarget.getBoundingClientRect()

    return {
      x: (event.clientX - bounds.left) * (width / bounds.width),
      y: (event.clientY - bounds.top) * (height / bounds.height),
    }
  }

  function getUpdatedAnnotation(
    session: MovementSession,
    point: Point,
    preserveAspectRatio = false,
  ): Annotation | null {
    const annotation = session.annotation

    if (!annotation) return null

    const start = screenToImagePoint(session.start, transform)
    const end = screenToImagePoint(point, transform)

    const delta: Point = {
      x: end.x - start.x,
      y: end.y - start.y,
    }

    if (delta.x === 0 && delta.y === 0) {
      return annotation
    }

    if (session.vertexIndex !== null) {
      return movePolygonVertex(annotation, session.vertexIndex, delta, imageWidth, imageHeight)
    }

    if (session.resizeHandle) {
      return resizeAnnotation(
        annotation,
        session.resizeHandle,
        delta,
        imageWidth,
        imageHeight,
        4,
        preserveAspectRatio,
      )
    }

    const constrainedDelta = constrainAnnotationTranslation(
      annotation,
      delta,
      imageWidth,
      imageHeight,
    )

    if (constrainedDelta.x === 0 && constrainedDelta.y === 0) {
      return annotation
    }

    return translateAnnotation(annotation, constrainedDelta)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!enabled || event.button !== 0 || !event.isPrimary || sessionRef.current) {
      return
    }

    const point = getScreenPoint(event)

    const vertexIndex = selectedAnnotationId && isVertexEditMode ? getVertexIndex(point) : null

    const resizeHandle = selectedAnnotationId && !isVertexEditMode ? getResizeHandle(point) : null

    const hitId =
      vertexIndex !== null || resizeHandle !== null ? selectedAnnotationId : getAnnotationId(point)

    const canTransform = !isVertexEditMode || vertexIndex !== null

    const annotation =
      canTransform && hitId !== null && hitId === selectedAnnotationId
        ? (annotations.find((item) => item.id === hitId && !hiddenAnnotationIds.has(item.id)) ??
          null)
        : null

    sessionRef.current = {
      pointerId: event.pointerId,
      element: event.currentTarget,
      start: point,
      annotation,
      hitId,
      resizeHandle,
      vertexIndex,
      moved: false,
    }

    event.currentTarget.setPointerCapture(event.pointerId)

    if (annotation) {
      setIsMoving(true)
      setIsResizing(resizeHandle !== null)
      setIsEditingVertex(vertexIndex !== null)
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const session = sessionRef.current

    if (!session || session.pointerId !== event.pointerId) {
      return
    }

    if (!enabled) {
      cancelMovement()
      return
    }

    const point = getScreenPoint(event)

    if (getPointDistance(session.start, point) >= MOVEMENT_THRESHOLD) {
      session.moved = true
    }

    if (!session.moved || !session.annotation) {
      return
    }

    const annotation = getUpdatedAnnotation(session, point, event.shiftKey)

    setPreview(annotation)
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const session = sessionRef.current

    if (!session || session.pointerId !== event.pointerId) {
      return
    }

    if (!enabled) {
      cancelMovement()
      return
    }

    const point = getScreenPoint(event)

    const hasMoved = session.moved || getPointDistance(session.start, point) >= MOVEMENT_THRESHOLD

    if (!hasMoved) {
      cancelMovement()

      if (session.hitId) {
        onSelect(session.hitId)
      } else {
        onDeselect()
      }

      return
    }

    const annotation = getUpdatedAnnotation(session, point, event.shiftKey)

    cancelMovement()

    if (
      !annotation ||
      annotation === session.annotation ||
      !hasValidAnnotationGeometry(annotation)
    ) {
      return
    }

    onUpdate(annotation)
  }

  function handlePointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    if (sessionRef.current?.pointerId === event.pointerId) {
      cancelMovement()
    }
  }

  return {
    preview,
    isMoving,
    isResizing,
    isEditingVertex,
    cancelMovement,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
  }
}
