import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

import type { KonvaEventObject } from 'konva/lib/Node'
import { ImageOff, LoaderCircle } from 'lucide-react'
import { Group, Image as KonvaImage, Layer, Stage } from 'react-konva'

import { cn } from 'cn'
import type { ExaminationImage } from '@/features/examination/types/examination'

import { ZOOM_FACTOR } from '../constants/annotation'
import { useContainerSize } from '../hooks/use-container-size'
import { useLocalImage } from '../hooks/use-local-image'
import { useViewport } from '../hooks/use-viewport'
import type { Annotation, DrawingTool, Point } from '../types/annotation'
import { AnnotationShape } from './annotation-shape'
import { CanvasControls } from './canvas-controls'

interface AnnotationCanvasProps {
  examinationImage: ExaminationImage
  activeTool: DrawingTool
  annotations: Annotation[]
}

export function AnnotationCanvas({
  examinationImage,
  activeTool,
  annotations,
}: AnnotationCanvasProps) {
  const { containerRef, width, height } = useContainerSize()

  const { image, isLoading, error } = useLocalImage(examinationImage.file)

  const isPanMode = activeTool === 'pan'

  const [isPanning, setIsPanning] = useState(false)

  const dragRef = useRef<{
    pointerId: number
    position: Point
  } | null>(null)

  const { zoom, transform, zoomBy, zoomIn, zoomOut, panBy, resetViewport } = useViewport({
    width,
    height,
    imageWidth: examinationImage.width,
    imageHeight: examinationImage.height,
  })

  const canRender = width > 0 && height > 0 && image !== null

  function handleWheel(event: KonvaEventObject<WheelEvent>) {
    event.evt.preventDefault()

    const stage = event.target.getStage()
    const pointer = stage?.getPointerPosition()

    if (!pointer || event.evt.deltaY === 0) return

    const factor = event.evt.deltaY < 0 ? ZOOM_FACTOR : 1 / ZOOM_FACTOR

    zoomBy(factor, pointer)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!canRender || !isPanMode || event.button !== 0) return

    if (dragRef.current) return

    event.currentTarget.setPointerCapture(event.pointerId)

    dragRef.current = {
      pointerId: event.pointerId,
      position: {
        x: event.clientX,
        y: event.clientY,
      },
    }

    setIsPanning(true)
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current

    if (!drag || drag.pointerId !== event.pointerId) return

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
  }

  function stopPanning(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId !== event.pointerId) return

    dragRef.current = null

    setIsPanning(false)

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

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
        )}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopPanning}
        onPointerCancel={stopPanning}
        onLostPointerCapture={stopPanning}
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
              </Group>
            </Layer>
          </Stage>
        )}

        {canRender && isPanMode && (
          <div className="pointer-events-none absolute top-3 left-3 rounded-md bg-black/40 px-2.5 py-1.5 text-xs text-white">
            Drag to pan
          </div>
        )}
      </div>

      <CanvasControls
        zoom={zoom}
        disabled={!canRender}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onReset={resetViewport}
      />
    </div>
  )
}
