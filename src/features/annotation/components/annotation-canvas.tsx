import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

import type { KonvaEventObject } from 'konva/lib/Node'
import { ImageOff, LoaderCircle } from 'lucide-react'
import { Group, Image as KonvaImage, Layer, Stage } from 'react-konva'

import { cn } from 'cn'
import type { ExaminationImage } from '@/features/examination/types/examination'

import { ZOOM_FACTOR } from '../constants/annotation'
import { useContainerSize } from '../hooks/use-container-size'
import { useFreehandDrawing } from '../hooks/use-freehand-drawing'
import { useLocalImage } from '../hooks/use-local-image'
import { useViewport } from '../hooks/use-viewport'

import type {
  Annotation,
  AnnotationTarget,
  DrawingTool,
  Point,
  ViewportTransform,
} from '../types/annotation'

import { isPointInsideImage } from '../utils/geometry'
import { screenToImagePoint } from '../utils/viewport'

import { AnnotationShape } from './annotation-shape'
import { CanvasControls } from './canvas-controls'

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

  const canRender = width > 0 && height > 0 && image !== null

  const hasMembrane = annotations.some((annotation) => annotation.target === 'membrane')

  const drawingBlocked = activeTarget === 'membrane' ? hasMembrane : !hasMembrane

  const drawingBlockedMessage =
    activeTarget === 'membrane'
      ? 'The tympanic membrane is already annotated.'
      : 'Outline the tympanic membrane first.'

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return

      cancelDrawing()
      drawingTransformRef.current = null
      setDrawingMessage(null)
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [cancelDrawing])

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
      isFreehandMode &&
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
    drawingTransformRef.current = null
    setDrawingMessage(message)
  }

  function handleWheel(event: KonvaEventObject<WheelEvent>) {
    // Preserve the browser's own zoom shortcuts.
    if (event.evt.ctrlKey || event.evt.metaKey) return

    event.evt.preventDefault()

    if (hasActiveDrawing() || dragRef.current) return

    const stage = event.target.getStage()
    const pointer = stage?.getPointerPosition()

    if (!pointer || event.evt.deltaY === 0) return

    const factor = event.evt.deltaY < 0 ? ZOOM_FACTOR : 1 / ZOOM_FACTOR

    zoomBy(factor, pointer)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!canRender || event.button !== 0 || !event.isPrimary) {
      return
    }

    if (dragRef.current || hasActiveDrawing()) return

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

    if (!isFreehandMode || drawingBlocked) return

    const point = getImagePoint(event)

    if (!isInsideImage(point)) return

    event.currentTarget.setPointerCapture(event.pointerId)

    drawingTransformRef.current = {
      transform,
      target: activeTarget,
      width,
      height,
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

    if (!isDrawingPointer(event.pointerId)) return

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

    if (!isDrawingPointer(event.pointerId)) {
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

    const annotation = finishDrawing(point, event.pointerId)

    drawingTransformRef.current = null

    releasePointer(event)

    if (annotation) {
      onAnnotationComplete(annotation)
      setDrawingMessage(null)
    } else {
      setDrawingMessage('Draw a larger closed boundary.')
    }
  }

  function handlePointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    if (isDrawingPointer(event.pointerId)) {
      cancelCurrentDrawing()
    }

    stopPanning(event)
    releasePointer(event)
  }

  const canvasMessage = isPanMode
    ? 'Drag to pan'
    : isFreehandMode
      ? drawingBlocked
        ? drawingBlockedMessage
        : (drawingMessage ?? 'Drag to trace · Esc to cancel')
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
          isFreehandMode && 'touch-none',
          isFreehandMode && !drawingBlocked && 'cursor-crosshair',
          isFreehandMode && drawingBlocked && 'cursor-not-allowed',
        )}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onLostPointerCapture={handlePointerCancel}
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

      <CanvasControls
        zoom={zoom}
        disabled={!canRender || draft !== null || isPanning}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onReset={resetViewport}
      />
    </div>
  )
}
