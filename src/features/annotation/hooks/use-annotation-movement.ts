import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

import { refineFreehandBoundary } from '../utils/freehand-refinement'
import {
  constrainAnnotationTranslation,
  getPointDistance,
  hasValidAnnotationGeometry,
  movePolygonVertex,
  resizeAnnotation,
  translateAnnotation,
} from '../utils/geometry'
import { shouldIgnoreKeyboardEvent } from '../utils/keyboard'
import { insertPolygonVertex } from '../utils/polygon-vertices'
import { getPointerScreenPoint, screenToImagePoint } from '../utils/viewport'

import type {
  Annotation,
  AnnotationTransformationPreview,
  Point,
  ResizeHandle,
  ViewportTransform,
} from '../types/annotation'
import type { FreehandRefinementAnchor } from '../utils/freehand-refinement'
import type { PolygonVertexSelection } from '../utils/polygon-vertices'

const MOVEMENT_THRESHOLD = 4

interface MovementSession {
  pointerId: number
  element: HTMLDivElement
  start: Point
  source: Annotation[]
  annotation: Annotation | null
  hitId: string | null
  resizeHandle: ResizeHandle | null
  vertexIndex: number | null
  freehandAnchor: FreehandRefinementAnchor | null
  insertionEdgeIndex: number | null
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
  isFreehandRefineMode: boolean
  preserveResizeProportions: boolean
  getAnnotationId: (point: Point) => string | null
  getResizeHandle: (point: Point) => ResizeHandle | null
  getVertexIndex: (point: Point) => number | null
  getFreehandAnchor: (point: Point) => FreehandRefinementAnchor | null
  getInsertionEdgeIndex: (point: Point) => number | null
  onSelect: (id: string) => void
  onDeselect: () => void
  onVertexSelect: (selection: PolygonVertexSelection | null) => void
  onUpdate: (annotation: Annotation) => void
  onPreviewChange: (preview: AnnotationTransformationPreview | null) => void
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
  isFreehandRefineMode,
  preserveResizeProportions,
  getAnnotationId,
  getResizeHandle,
  getVertexIndex,
  getFreehandAnchor,
  getInsertionEdgeIndex,
  onSelect,
  onDeselect,
  onVertexSelect,
  onUpdate,
  onPreviewChange,
  onEscape,
}: UseAnnotationMovementOptions) {
  const sessionRef = useRef<MovementSession | null>(null)

  const [isMoving, setIsMoving] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [isEditingVertex, setIsEditingVertex] = useState(false)
  const [isRefiningFreehand, setIsRefiningFreehand] = useState(false)
  const [isInsertingVertex, setIsInsertingVertex] = useState(false)

  const cancelMovement = useCallback(() => {
    const session = sessionRef.current

    if (!session) return

    sessionRef.current = null

    onPreviewChange(null)
    setIsMoving(false)
    setIsResizing(false)
    setIsEditingVertex(false)
    setIsRefiningFreehand(false)
    setIsInsertingVertex(false)

    if (session.element.hasPointerCapture(session.pointerId)) {
      session.element.releasePointerCapture(session.pointerId)
    }
  }, [onPreviewChange])

  useEffect(() => {
    cancelMovement()
  }, [
    enabled,
    annotations,
    hiddenAnnotationIds,
    selectedAnnotationId,
    isVertexEditMode,
    isFreehandRefineMode,
    preserveResizeProportions,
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
      if (!enabled || event.key !== 'Escape' || shouldIgnoreKeyboardEvent(event)) {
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

  function getScreenPoint(event: ReactPointerEvent<HTMLDivElement>): Point | null {
    return getPointerScreenPoint(event, width, height)
  }

  function getUpdatedAnnotation(
    session: MovementSession,
    point: Point,
    preserveAspectRatio = false,
  ): Annotation | null {
    const annotation = session.annotation

    if (!annotation || session.insertionEdgeIndex !== null) return null

    const start = screenToImagePoint(session.start, transform)
    const end = screenToImagePoint(point, transform)

    const delta: Point = {
      x: end.x - start.x,
      y: end.y - start.y,
    }

    if (delta.x === 0 && delta.y === 0) {
      return annotation
    }

    if (session.freehandAnchor !== null) {
      return refineFreehandBoundary(
        annotation,
        session.freehandAnchor,
        delta,
        transform.scale,
        imageWidth,
        imageHeight,
      )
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

    if (!point) return

    const vertexIndex = selectedAnnotationId && isVertexEditMode ? getVertexIndex(point) : null

    const insertionEdgeIndex =
      selectedAnnotationId && isVertexEditMode && vertexIndex === null
        ? getInsertionEdgeIndex(point)
        : null

    const freehandAnchor =
      selectedAnnotationId && isFreehandRefineMode ? getFreehandAnchor(point) : null

    const isBoundaryEditMode = isVertexEditMode || isFreehandRefineMode
    const resizeHandle = selectedAnnotationId && !isBoundaryEditMode ? getResizeHandle(point) : null

    const hitId =
      vertexIndex !== null ||
      insertionEdgeIndex !== null ||
      freehandAnchor !== null ||
      resizeHandle !== null
        ? selectedAnnotationId
        : getAnnotationId(point)

    const canTransform =
      !isBoundaryEditMode ||
      vertexIndex !== null ||
      insertionEdgeIndex !== null ||
      freehandAnchor !== null

    const annotation =
      canTransform && hitId !== null && hitId === selectedAnnotationId
        ? (annotations.find((item) => item.id === hitId && !hiddenAnnotationIds.has(item.id)) ??
          null)
        : null

    sessionRef.current = {
      pointerId: event.pointerId,
      element: event.currentTarget,
      start: point,
      source: annotations,
      annotation,
      hitId,
      resizeHandle,
      vertexIndex,
      freehandAnchor,
      insertionEdgeIndex,
      moved: false,
    }

    event.currentTarget.setPointerCapture(event.pointerId)

    if (annotation) {
      setIsMoving(true)
      setIsResizing(resizeHandle !== null)
      setIsEditingVertex(vertexIndex !== null)
      setIsRefiningFreehand(freehandAnchor !== null)
      setIsInsertingVertex(insertionEdgeIndex !== null)
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const session = sessionRef.current

    if (!session || session.pointerId !== event.pointerId) {
      return
    }

    if (!enabled || session.source !== annotations) {
      cancelMovement()
      return
    }

    const point = getScreenPoint(event)

    if (!point) {
      cancelMovement()

      return
    }

    if (getPointDistance(session.start, point) >= MOVEMENT_THRESHOLD) {
      session.moved = true
    }

    if (!session.moved || !session.annotation || session.insertionEdgeIndex !== null) {
      return
    }

    const annotation = getUpdatedAnnotation(
      session,
      point,
      preserveResizeProportions || event.shiftKey,
    )

    onPreviewChange(
      annotation && annotation !== session.annotation
        ? { source: session.source, annotation }
        : null,
    )
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const session = sessionRef.current

    if (!session || session.pointerId !== event.pointerId) {
      return
    }

    if (!enabled || session.source !== annotations) {
      cancelMovement()
      return
    }

    const point = getScreenPoint(event)

    if (!point) {
      cancelMovement()

      return
    }

    const hasMoved = session.moved || getPointDistance(session.start, point) >= MOVEMENT_THRESHOLD

    if (session.insertionEdgeIndex !== null) {
      const original = session.annotation
      const edgeIndex = session.insertionEdgeIndex
      const shouldInsert =
        !hasMoved && original !== null && getInsertionEdgeIndex(point) === edgeIndex

      cancelMovement()

      if (!shouldInsert || !original) return

      const inserted = insertPolygonVertex(original, edgeIndex, imageWidth, imageHeight)

      if (inserted !== original) {
        onUpdate(inserted)
        onVertexSelect({ annotation: inserted, index: edgeIndex + 1 })
      }

      return
    }

    if (!hasMoved) {
      cancelMovement()

      if (session.vertexIndex !== null && session.annotation?.type === 'polygon') {
        if (getVertexIndex(point) === session.vertexIndex) {
          onVertexSelect({ annotation: session.annotation, index: session.vertexIndex })
        }

        return
      }

      onVertexSelect(null)

      if (session.hitId) {
        onSelect(session.hitId)
      } else {
        onDeselect()
      }

      return
    }

    const annotation = getUpdatedAnnotation(
      session,
      point,
      preserveResizeProportions || event.shiftKey,
    )

    cancelMovement()

    if (
      !annotation ||
      annotation === session.annotation ||
      !hasValidAnnotationGeometry(annotation)
    ) {
      return
    }

    onUpdate(annotation)

    if (session.vertexIndex !== null) {
      onVertexSelect({ annotation, index: session.vertexIndex })
    }
  }

  function handlePointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    if (sessionRef.current?.pointerId === event.pointerId) {
      cancelMovement()
    }
  }

  return {
    isMoving,
    isResizing,
    isEditingVertex,
    isRefiningFreehand,
    isInsertingVertex,
    cancelMovement,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
  }
}
