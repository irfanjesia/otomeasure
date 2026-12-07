import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

import type { KonvaEventObject } from 'konva/lib/Node'
import { ImageOff, LoaderCircle } from 'lucide-react'
import { Group, Image as KonvaImage, Layer, Stage } from 'react-konva'

import { Button } from '@/components/ui/button'
import { cn } from 'cn'
import type { ExaminationImage } from '@/features/examination/types/examination'

import { POLYGON_MIN_POINTS, ZOOM_FACTOR } from '../constants/annotation'
import { useContainerSize } from '../hooks/use-container-size'
import { useEllipseDrawing } from '../hooks/use-ellipse-drawing'
import { useFreehandDrawing } from '../hooks/use-freehand-drawing'
import { useLocalImage } from '../hooks/use-local-image'
import { usePolygonDrawing } from '../hooks/use-polygon-drawing'
import { useViewport } from '../hooks/use-viewport'

import type {
  Annotation,
  AnnotationTarget,
  DrawingTool,
  Point,
  ViewportTransform,
} from '../types/annotation'

import { getPointDistance, isPointInsideImage } from '../utils/geometry'
import { screenToImagePoint } from '../utils/viewport'

import { AnnotationShape } from './annotation-shape'
import { CanvasControls } from './canvas-controls'
import { PolygonDraft } from './polygon-draft'

interface AnnotationCanvasProps {
  examinationImage: ExaminationImage
  activeTool: DrawingTool
  activeTarget: AnnotationTarget
  annotations: Annotation[]
  onAnnotationComplete: (annotation: Annotation) => void
}

export function AnnotationCanvas({
  examinationImage,
  activeTool,
  activeTarget,
  annotations,
  onAnnotationComplete,
}: AnnotationCanvasProps) {
  const { containerRef, width, height } = useContainerSize()

  const { image, isLoading, error } = useLocalImage(examinationImage.file)

  const isPanMode = activeTool === 'pan'
  const isFreehandMode = activeTool === 'freehand'
  const isPolygonMode = activeTool === 'polygon'
  const isEllipseMode = activeTool === 'ellipse'

  const isDrawingMode = isFreehandMode || isPolygonMode || isEllipseMode

  const [isPanning, setIsPanning] = useState(false)
  const [drawingMessage, setDrawingMessage] = useState<string | null>(null)

  const dragRef = useRef<{
    pointerId: number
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

  const { zoom, transform, zoomBy, zoomIn, zoomOut, panBy, resetViewport } = useViewport({
    width,
    height,
    imageWidth: examinationImage.width,
    imageHeight: examinationImage.height,
  })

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
    addPoint: addPolygonPoint,
    finishDrawing: finishPolygonDrawing,
    removeLastPoint: removeLastPolygonPoint,
    cancelDrawing: cancelPolygonDrawing,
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

  const canRender = width > 0 && height > 0 && image !== null

  const hasMembrane = annotations.some((annotation) => annotation.target === 'membrane')

  const drawingBlocked = activeTarget === 'membrane' ? hasMembrane : !hasMembrane

  const drawingBlockedMessage =
    activeTarget === 'membrane'
      ? 'The tympanic membrane is already annotated.'
      : 'Outline the tympanic membrane first.'

  const hasPolygonDraft =
    isPolygonMode && polygonDraft !== null && polygonDraft.target === activeTarget

  useEffect(() => {
    cancelDrawing()
    cancelPolygonDrawing()
    cancelEllipseDrawing()

    drawingTransformRef.current = null
    polygonPressRef.current = null
  }, [activeTool, activeTarget, cancelDrawing, cancelPolygonDrawing, cancelEllipseDrawing])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        cancelCurrentDrawing()
        handlePolygonCancel()
        return
      }

      if (!hasPolygonDraft) return

      const target = event.target

      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest('input, textarea, select'))
      ) {
        return
      }

      if (event.key === 'Enter') {
        if (target instanceof HTMLElement && target.closest('button, a, [role="button"]')) {
          return
        }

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

  function getImagePoint(event: ReactPointerEvent<HTMLDivElement>): Point {
    const bounds = event.currentTarget.getBoundingClientRect()

    return screenToImagePoint(
      {
        x: (event.clientX - bounds.left) * (width / bounds.width),
        y: (event.clientY - bounds.top) * (height / bounds.height),
      },
      transform,
    )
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
    if (!canRender || !hasPolygonDraft || drawingBlocked) return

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

    setPolygonPreviewPoint(null)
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
      event.currentTarget.setPointerCapture(event.pointerId)

      dragRef.current = {
        pointerId: event.pointerId,
        position: {
          x: event.clientX,
          y: event.clientY,
        },
      }

      setIsPanning(true)
      return
    }

    if (isPolygonMode) {
      if (drawingBlocked) return

      const point = getImagePoint(event)

      if (!isInsideImage(point)) return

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

    if (!isInsideImage(point)) return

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
      const position = {
        x: event.clientX,
        y: event.clientY,
      }

      panBy({
        x: position.x - drag.position.x,
        y: position.y - drag.position.y,
      })

      dragRef.current = {
        pointerId: event.pointerId,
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

      setPolygonPreviewPoint(isInsideImage(point) ? point : null)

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

    if (!isInsideImage(point)) {
      cancelCurrentDrawing('Keep the boundary inside the image.')
      releasePointer(event)
      return
    }

    if (isEllipsePointer) {
      updateEllipseDrawing(point, event.pointerId, event.shiftKey)

      return
    }

    appendPoint(point, event.pointerId)
  }

  function stopPanning(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId !== event.pointerId) return

    dragRef.current = null
    setIsPanning(false)

    releasePointer(event)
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
        setPolygonPreviewPoint(null)
        return
      }

      const movement = getPointDistance(polygonPress.position, {
        x: event.clientX,
        y: event.clientY,
      })

      if (polygonPress.moved || movement > 5) return

      const point = getImagePoint(event)

      if (!isInsideImage(point)) return

      const annotation = addPolygonPoint(point, activeTarget, transform.scale)

      setDrawingMessage(null)
      setPolygonPreviewPoint(null)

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

    if (!isInsideImage(point)) {
      cancelCurrentDrawing('Keep the boundary inside the image.')
      releasePointer(event)
      return
    }

    const annotation = isEllipsePointer
      ? finishEllipseDrawing(point, event.pointerId, event.shiftKey)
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

  function handlePointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    if (polygonPressRef.current?.pointerId === event.pointerId) {
      polygonPressRef.current = null
      setPolygonPreviewPoint(null)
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
              ? `${polygonDraft.points.length} points · Click start or finish`
              : 'Click or tap to place boundary points'
            : isEllipseMode
              ? 'Drag to draw · Shift for circle'
              : 'Drag to trace · Esc to cancel'))
      : null

  return (
    <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card xl:h-full">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <p className="text-sm font-medium">Otoscopic image</p>

        <p className="text-xs text-muted-foreground">
          {examinationImage.width} × {examinationImage.height} px
        </p>
      </div>

      <div
        ref={containerRef}
        className={cn(
          'relative h-[clamp(280px,45dvh,480px)] min-h-0 w-full overflow-hidden bg-[#101923] md:h-[clamp(320px,65dvh,800px)] xl:h-auto xl:flex-1',
          isPanMode && 'cursor-grab touch-none',
          isPanning && 'cursor-grabbing',
          isDrawingMode && 'touch-none',
          isDrawingMode && !drawingBlocked && 'cursor-crosshair',
          isDrawingMode && drawingBlocked && 'cursor-not-allowed',
        )}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onLostPointerCapture={handlePointerCancel}
        onPointerLeave={() => setPolygonPreviewPoint(null)}
      >
        {isLoading && (
          <div
            role="status"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white"
          >
            <LoaderCircle className="size-6 animate-spin" aria-hidden="true" />

            <p className="text-sm">Loading examination image...</p>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-white"
          >
            <ImageOff className="size-8" aria-hidden="true" />

            <p className="text-sm">{error}</p>
          </div>
        )}

        {canRender && (
          <Stage width={width} height={height} onWheel={handleWheel}>
            <Layer>
              <Group
                x={transform.position.x}
                y={transform.position.y}
                scaleX={transform.scale}
                scaleY={transform.scale}
              >
                <KonvaImage
                  image={image}
                  width={examinationImage.width}
                  height={examinationImage.height}
                  listening={false}
                />

                {annotations.map((annotation) => (
                  <AnnotationShape key={annotation.id} annotation={annotation} />
                ))}

                {draft && isFreehandMode && draft.target === activeTarget && (
                  <AnnotationShape annotation={draft} isDraft />
                )}

                {hasPolygonDraft && (
                  <PolygonDraft
                    annotation={polygonDraft}
                    previewPoint={polygonPreviewPoint}
                    scale={transform.scale}
                  />
                )}

                {ellipseDraft && isEllipseMode && ellipseDraft.target === activeTarget && (
                  <AnnotationShape annotation={ellipseDraft} isDraft />
                )}
              </Group>
            </Layer>
          </Stage>
        )}

        {canRender && canvasMessage && (
          <div
            role="status"
            className="pointer-events-none absolute top-3 left-3 max-w-[calc(100%-24px)] rounded-md bg-black/60 px-2.5 py-1.5 text-xs text-white"
          >
            {canvasMessage}
          </div>
        )}
      </div>

      {hasPolygonDraft && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t px-3 py-2">
          <p className="text-xs text-muted-foreground tabular-nums">
            {polygonDraft.points.length} {polygonDraft.points.length === 1 ? 'point' : 'points'}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" onClick={handlePolygonRemoveLastPoint}>
              Undo point
            </Button>

            <Button variant="outline" size="sm" onClick={handlePolygonCancel}>
              Cancel
            </Button>

            <Button
              size="sm"
              disabled={
                !canRender || polygonDraft.points.length < POLYGON_MIN_POINTS || drawingBlocked
              }
              onClick={handlePolygonComplete}
            >
              Finish polygon
            </Button>
          </div>
        </div>
      )}

      <CanvasControls
        zoom={zoom}
        disabled={!canRender || draft !== null || ellipseDraft !== null || isPanning}
        onZoomIn={() => {
          setPolygonPreviewPoint(null)
          zoomIn()
        }}
        onZoomOut={() => {
          setPolygonPreviewPoint(null)
          zoomOut()
        }}
        onReset={() => {
          setPolygonPreviewPoint(null)
          resetViewport()
        }}
      />
    </div>
  )
}
