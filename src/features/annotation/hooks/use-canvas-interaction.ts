import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { KonvaEventObject } from 'konva/lib/Node'

import type { ExaminationImage } from '@/features/examination/types/examination'

import { ZOOM_FACTOR } from '../constants/annotation'
import { getPointDistance, isPointInsideImage } from '../utils/geometry'
import { isInteractiveTarget, shouldIgnoreKeyboardEvent } from '../utils/keyboard'
import { getPointerScreenPoint, screenToImagePoint } from '../utils/viewport'
import { useEllipseDrawing } from './use-ellipse-drawing'
import { useFreehandDrawing } from './use-freehand-drawing'
import { usePolygonDrawing } from './use-polygon-drawing'

import type {
  Annotation,
  AnnotationTarget,
  DraftHistoryState,
  DrawingTool,
  Point,
  ViewportTransform,
} from '../types/annotation'
import type { useViewport } from './use-viewport'

interface UseCanvasInteractionOptions {
  examinationImage: ExaminationImage
  activeTool: DrawingTool
  activeTarget: AnnotationTarget
  constrainEllipseToCircle: boolean
  annotations: Annotation[]
  onAnnotationComplete: (annotation: Annotation) => void
  width: number
  height: number
  canRender: boolean
  viewport: ReturnType<typeof useViewport>
}

export function useCanvasInteraction({
  examinationImage,
  activeTool,
  activeTarget,
  constrainEllipseToCircle,
  annotations,
  onAnnotationComplete,
  width,
  height,
  canRender,
  viewport,
}: UseCanvasInteractionOptions) {
  const { transform, zoomBy, panBy } = viewport

  const isPanMode = activeTool === 'pan'
  const isFreehandMode = activeTool === 'freehand'
  const isPolygonMode = activeTool === 'polygon'
  const isEllipseMode = activeTool === 'ellipse'

  const isDrawingMode = isFreehandMode || isPolygonMode || isEllipseMode

  const [isPanning, setIsPanning] = useState(false)
  const [drawingMessage, setDrawingMessage] = useState<string | null>(null)

  const dragRef = useRef<{
    pointerId: number
    element: HTMLDivElement
    position: Point
  } | null>(null)
  const drawingTransformRef = useRef<{
    transform: ViewportTransform
    target: AnnotationTarget
    width: number
    height: number
  } | null>(null)
  const polygonPressRef = useRef<{
    pointerId: number
    position: Point
    target: AnnotationTarget
    transform: ViewportTransform
    width: number
    height: number
    moved: boolean
  } | null>(null)

  const {
    draft,
    startDrawing,
    appendPoint,
    finishDrawing,
    cancelDrawing,
    isDrawingPointer,
    hasActiveDrawing,
  } = useFreehandDrawing()
  const {
    draft: polygonDraft,
    previewPoint: polygonPreviewPoint,
    setPreviewPoint: setPolygonPreviewPoint,

    canUndoPoint: canUndoPolygonPoint,
    canRedoPoint: canRedoPolygonPoint,

    addPoint: addPolygonPoint,
    finishDrawing: finishPolygonDrawing,
    removeLastPoint: removeLastPolygonPoint,
    restoreLastPoint: restoreLastPolygonPoint,
    cancelDrawing: cancelPolygonDrawing,
    hasActiveDrawing: hasActivePolygonDrawing,
  } = usePolygonDrawing()
  const {
    draft: ellipseDraft,
    startDrawing: startEllipseDrawing,
    updateDrawing: updateEllipseDrawing,
    finishDrawing: finishEllipseDrawing,
    cancelDrawing: cancelEllipseDrawing,
    isDrawingPointer: isEllipseDrawingPointer,
    hasActiveDrawing: hasActiveEllipseDrawing,
  } = useEllipseDrawing()

  const hasMembrane = annotations.some((annotation) => annotation.target === 'membrane')

  const drawingBlocked = activeTarget === 'membrane' ? hasMembrane : !hasMembrane

  const drawingBlockedMessage =
    activeTarget === 'membrane'
      ? 'The tympanic membrane is already annotated.'
      : 'Outline the tympanic membrane first.'

  const hasPolygonSession =
    isPolygonMode && polygonDraft !== null && polygonDraft.target === activeTarget

  const hasPolygonDraft = hasPolygonSession && polygonDraft.points.length > 0

  const hasContinuousDraft =
    (isFreehandMode && draft !== null && draft.target === activeTarget) ||
    (isEllipseMode && ellipseDraft !== null && ellipseDraft.target === activeTarget)

  const draftHistory: DraftHistoryState = {
    isActive: hasPolygonSession || hasContinuousDraft,

    canUndo: (hasPolygonSession && canUndoPolygonPoint) || hasContinuousDraft,

    canRedo: hasPolygonSession && canRedoPolygonPoint,
  }

  const cancelPanning = useCallback(() => {
    const drag = dragRef.current

    if (!drag) return

    dragRef.current = null

    setIsPanning(false)

    if (drag.element.hasPointerCapture(drag.pointerId)) {
      drag.element.releasePointerCapture(drag.pointerId)
    }
  }, [])

  useEffect(() => {
    cancelPanning()
    cancelDrawing()
    cancelPolygonDrawing()
    cancelEllipseDrawing()

    drawingTransformRef.current = null
    polygonPressRef.current = null
  }, [
    activeTool,
    activeTarget,
    constrainEllipseToCircle,
    cancelPanning,
    cancelDrawing,
    cancelPolygonDrawing,
    cancelEllipseDrawing,
  ])

  useEffect(() => {
    cancelPanning()
  }, [width, height, canRender, cancelPanning])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (shouldIgnoreKeyboardEvent(event)) return

      if (event.key === 'Escape' && dragRef.current) {
        event.preventDefault()
        cancelPanning()
        return
      }

      if (!isDrawingMode) return

      if (event.key === 'Escape') {
        event.preventDefault()
        cancelCurrentDrawing()
        handlePolygonCancel()
        return
      }

      if (!hasPolygonDraft) return

      if (event.ctrlKey || event.metaKey || event.altKey) {
        return
      }

      if (event.key === 'Enter') {
        if (isInteractiveTarget(event.target)) return

        event.preventDefault()
        handlePolygonComplete()
      }

      if (event.key === 'Backspace') {
        event.preventDefault()
        handlePolygonRemoveLastPoint()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  })

  function getScreenPoint(event: ReactPointerEvent<HTMLDivElement>): Point | null {
    return getPointerScreenPoint(event, width, height)
  }

  function getImagePoint(event: ReactPointerEvent<HTMLDivElement>): Point | null {
    const point = getScreenPoint(event)

    return point ? screenToImagePoint(point, transform) : null
  }

  function isInsideImage(point: Point): boolean {
    return isPointInsideImage(point, examinationImage.width, examinationImage.height)
  }

  function isDrawingContextValid(): boolean {
    const session = drawingTransformRef.current

    return (
      session !== null &&
      canRender &&
      (isFreehandMode || isEllipseMode) &&
      !drawingBlocked &&
      session.target === activeTarget &&
      session.width === width &&
      session.height === height &&
      session.transform.scale === transform.scale &&
      session.transform.position.x === transform.position.x &&
      session.transform.position.y === transform.position.y
    )
  }

  function releasePointer(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function cancelCurrentDrawing(message: string | null = null) {
    cancelDrawing()
    cancelEllipseDrawing()

    drawingTransformRef.current = null

    setDrawingMessage(message)
  }

  function handlePolygonComplete() {
    if (!canRender || !hasPolygonDraft || drawingBlocked) {
      return
    }

    const annotation = finishPolygonDrawing(transform.scale)

    if (!annotation) {
      setDrawingMessage('Add at least three points enclosing a valid area.')
      return
    }

    polygonPressRef.current = null

    onAnnotationComplete(annotation)
    setDrawingMessage(null)
  }

  function handlePolygonCancel() {
    cancelPolygonDrawing()

    polygonPressRef.current = null

    setDrawingMessage(null)
  }

  function handlePolygonRemoveLastPoint() {
    removeLastPolygonPoint()
    setPolygonPreviewPoint(null)
    setDrawingMessage(null)
  }

  function handlePolygonRestoreLastPoint() {
    restoreLastPolygonPoint()
    setPolygonPreviewPoint(null)
    setDrawingMessage(null)
  }

  function handleDraftUndo() {
    if (isPolygonMode && hasActivePolygonDrawing()) {
      polygonPressRef.current = null

      handlePolygonRemoveLastPoint()

      return
    }

    if (hasActiveDrawing() || hasActiveEllipseDrawing()) {
      cancelCurrentDrawing()
    }
  }

  function handleDraftRedo() {
    if (isPolygonMode && hasActivePolygonDrawing()) {
      polygonPressRef.current = null

      handlePolygonRestoreLastPoint()
    }
  }

  function clearPolygonPreview() {
    setPolygonPreviewPoint(null)
  }

  function handleWheel(event: KonvaEventObject<WheelEvent>) {
    // Preserve the browser's own zoom shortcuts.
    if (event.evt.ctrlKey || event.evt.metaKey) return

    event.evt.preventDefault()

    if (
      hasActiveDrawing() ||
      hasActiveEllipseDrawing() ||
      dragRef.current ||
      polygonPressRef.current
    ) {
      return
    }

    const stage = event.target.getStage()
    const pointer = stage?.getPointerPosition()

    if (!pointer || event.evt.deltaY === 0) return

    const factor = event.evt.deltaY < 0 ? ZOOM_FACTOR : 1 / ZOOM_FACTOR

    clearPolygonPreview()

    zoomBy(factor, pointer)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!canRender || event.button !== 0 || !event.isPrimary) {
      return
    }

    if (
      dragRef.current ||
      hasActiveDrawing() ||
      hasActiveEllipseDrawing() ||
      polygonPressRef.current
    ) {
      return
    }

    setDrawingMessage(null)

    if (isPanMode) {
      const position = getScreenPoint(event)

      if (!position) return

      event.currentTarget.setPointerCapture(event.pointerId)

      dragRef.current = {
        pointerId: event.pointerId,
        element: event.currentTarget,
        position,
      }

      setIsPanning(true)

      return
    }

    if (isPolygonMode) {
      if (drawingBlocked) return

      const point = getImagePoint(event)

      if (!point || !isInsideImage(point)) return

      event.currentTarget.setPointerCapture(event.pointerId)

      polygonPressRef.current = {
        pointerId: event.pointerId,
        position: {
          x: event.clientX,
          y: event.clientY,
        },
        target: activeTarget,
        transform,
        width,
        height,
        moved: false,
      }

      return
    }

    if ((!isFreehandMode && !isEllipseMode) || drawingBlocked) {
      return
    }

    const point = getImagePoint(event)

    if (!point || !isInsideImage(point)) return

    event.currentTarget.setPointerCapture(event.pointerId)

    drawingTransformRef.current = {
      transform,
      target: activeTarget,
      width,
      height,
    }

    if (isEllipseMode) {
      startEllipseDrawing(point, activeTarget, event.pointerId, transform.scale)

      return
    }

    startDrawing(point, activeTarget, event.pointerId, transform.scale)
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current

    if (drag && drag.pointerId === event.pointerId) {
      const position = getScreenPoint(event)

      if (!position) {
        cancelPanning()

        return
      }

      panBy({
        x: position.x - drag.position.x,
        y: position.y - drag.position.y,
      })

      dragRef.current = {
        ...drag,
        position,
      }

      return
    }

    if (isPolygonMode) {
      if (!event.isPrimary) return

      const press = polygonPressRef.current

      if (press?.pointerId === event.pointerId) {
        const movement = getPointDistance(press.position, {
          x: event.clientX,
          y: event.clientY,
        })

        if (movement > 5) {
          press.moved = true
        }
      }

      if (drawingBlocked || !hasPolygonDraft || event.pointerType === 'touch') {
        return
      }

      const point = getImagePoint(event)

      setPolygonPreviewPoint(point && isInsideImage(point) ? point : null)

      return
    }

    const isEllipsePointer = isEllipseDrawingPointer(event.pointerId)

    if (!isDrawingPointer(event.pointerId) && !isEllipsePointer) {
      return
    }

    if (!isDrawingContextValid()) {
      cancelCurrentDrawing('Drawing cancelled. Please try again.')

      releasePointer(event)

      return
    }

    const point = getImagePoint(event)

    if (!point || !isInsideImage(point)) {
      cancelCurrentDrawing('Keep the boundary inside the image.')

      releasePointer(event)

      return
    }

    if (isEllipsePointer) {
      updateEllipseDrawing(point, event.pointerId, constrainEllipseToCircle || event.shiftKey)

      return
    }

    appendPoint(point, event.pointerId)
  }

  function stopPanning(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId !== event.pointerId) {
      return
    }

    cancelPanning()
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId === event.pointerId) {
      stopPanning(event)
      return
    }

    const polygonPress = polygonPressRef.current

    if (polygonPress?.pointerId === event.pointerId) {
      polygonPressRef.current = null

      releasePointer(event)

      if (!canRender || !isPolygonMode || drawingBlocked || polygonPress.target !== activeTarget) {
        return
      }

      if (
        polygonPress.width !== width ||
        polygonPress.height !== height ||
        polygonPress.transform.scale !== transform.scale ||
        polygonPress.transform.position.x !== transform.position.x ||
        polygonPress.transform.position.y !== transform.position.y
      ) {
        clearPolygonPreview()
        return
      }

      const movement = getPointDistance(polygonPress.position, {
        x: event.clientX,
        y: event.clientY,
      })

      if (polygonPress.moved || movement > 5) return

      const point = getImagePoint(event)

      if (!point || !isInsideImage(point)) return

      const annotation = addPolygonPoint(point, activeTarget, transform.scale)

      setDrawingMessage(null)

      clearPolygonPreview()

      if (annotation) {
        onAnnotationComplete(annotation)
      }

      return
    }

    const isEllipsePointer = isEllipseDrawingPointer(event.pointerId)

    if (!isDrawingPointer(event.pointerId) && !isEllipsePointer) {
      releasePointer(event)
      return
    }

    if (!isDrawingContextValid()) {
      cancelCurrentDrawing('Drawing cancelled. Please try again.')

      releasePointer(event)

      return
    }

    const point = getImagePoint(event)

    if (!point || !isInsideImage(point)) {
      cancelCurrentDrawing('Keep the boundary inside the image.')

      releasePointer(event)

      return
    }

    const annotation = isEllipsePointer
      ? finishEllipseDrawing(point, event.pointerId, constrainEllipseToCircle || event.shiftKey)
      : finishDrawing(point, event.pointerId)

    drawingTransformRef.current = null

    releasePointer(event)

    if (annotation) {
      onAnnotationComplete(annotation)

      setDrawingMessage(null)
    } else {
      setDrawingMessage(
        isEllipsePointer ? 'Draw a larger ellipse.' : 'Draw a larger closed boundary.',
      )
    }
  }

  function cancelToolInteraction() {
    polygonPressRef.current = null
    dragRef.current = null

    clearPolygonPreview()
    cancelCurrentDrawing()
    setIsPanning(false)
  }

  function handlePointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    if (polygonPressRef.current?.pointerId === event.pointerId) {
      polygonPressRef.current = null

      clearPolygonPreview()
    }

    if (isDrawingPointer(event.pointerId) || isEllipseDrawingPointer(event.pointerId)) {
      cancelCurrentDrawing()
    }

    stopPanning(event)

    releasePointer(event)
  }

  const canvasMessage = isPanMode
    ? 'Drag to pan'
    : isDrawingMode
      ? drawingBlocked
        ? drawingBlockedMessage
        : (drawingMessage ??
          (isPolygonMode
            ? hasPolygonDraft
              ? `${polygonDraft.points.length} points · ${
                  polygonDraft.points.length >= 3 ? 'Click start or finish' : 'Add more points'
                }`
              : hasPolygonSession
                ? 'Redo to restore points or start a new boundary'
                : 'Click or tap to place boundary points'
            : isEllipseMode
              ? constrainEllipseToCircle
                ? 'Drag to draw circle'
                : 'Drag to draw · Shift for circle'
              : 'Drag to trace · Esc to cancel'))
      : null

  return {
    isPanMode,
    isFreehandMode,
    isPolygonMode,
    isEllipseMode,
    isDrawingMode,
    isPanning,
    drawingBlocked,
    canvasMessage,

    draft,
    polygonDraft,
    polygonPreviewPoint,
    ellipseDraft,
    hasPolygonDraft,
    hasPolygonSession,

    draftHistory,

    handleWheel,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    cancelToolInteraction,
    handlePointerCancel,

    handlePolygonComplete,
    handlePolygonCancel,
    handlePolygonRemoveLastPoint,

    handleDraftUndo,
    handleDraftRedo,

    clearPolygonPreview,
  }
}
