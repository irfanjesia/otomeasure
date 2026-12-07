import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

import type { Annotation, Point, ViewportTransform } from '../types/annotation'

import {
  constrainAnnotationTranslation,
  getPointDistance,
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
  getAnnotationId: (point: Point) => string | null
  onSelect: (id: string) => void
  onDeselect: () => void
  onUpdate: (annotation: Annotation) => void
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
  getAnnotationId,
  onSelect,
  onDeselect,
  onUpdate,
}: UseAnnotationMovementOptions) {
  const sessionRef = useRef<MovementSession | null>(null)

  const [preview, setPreview] = useState<Annotation | null>(null)

  const [isMoving, setIsMoving] = useState(false)

  const cancelMovement = useCallback(() => {
    const session = sessionRef.current

    if (!session) return

    sessionRef.current = null

    setPreview(null)
    setIsMoving(false)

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
      if (event.key === 'Escape' && sessionRef.current) {
        cancelMovement()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [cancelMovement])

  function getScreenPoint(event: ReactPointerEvent<HTMLDivElement>): Point {
    const bounds = event.currentTarget.getBoundingClientRect()

    return {
      x: (event.clientX - bounds.left) * (width / bounds.width),
      y: (event.clientY - bounds.top) * (height / bounds.height),
    }
  }

  function getTranslation(session: MovementSession, point: Point): Point {
    if (!session.annotation) {
      return { x: 0, y: 0 }
    }

    const start = screenToImagePoint(session.start, transform)

    const end = screenToImagePoint(point, transform)

    return constrainAnnotationTranslation(
      session.annotation,
      {
        x: end.x - start.x,
        y: end.y - start.y,
      },
      imageWidth,
      imageHeight,
    )
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!enabled || event.button !== 0 || !event.isPrimary || sessionRef.current) {
      return
    }

    const point = getScreenPoint(event)

    const hitId = getAnnotationId(point)

    const annotation =
      hitId !== null && hitId === selectedAnnotationId
        ? (annotations.find((item) => item.id === hitId && !hiddenAnnotationIds.has(item.id)) ??
          null)
        : null

    sessionRef.current = {
      pointerId: event.pointerId,
      element: event.currentTarget,
      start: point,
      annotation,
      hitId,
      moved: false,
    }

    event.currentTarget.setPointerCapture(event.pointerId)

    if (annotation) {
      setIsMoving(true)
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

    const delta = getTranslation(session, point)

    setPreview(translateAnnotation(session.annotation, delta))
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

    if (!session.annotation) {
      cancelMovement()
      return
    }

    const delta = getTranslation(session, point)

    const annotation = translateAnnotation(session.annotation, delta)

    cancelMovement()

    if (delta.x === 0 && delta.y === 0) {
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
    cancelMovement,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
  }
}
