import { useEffect, useImperativeHandle, useRef } from 'react'
import type { Ref } from 'react'

import type { Stage as KonvaStage } from 'konva/lib/Stage'
import { ImageOff, LoaderCircle } from 'lucide-react'
import { Group, Image as KonvaImage, Layer, Stage } from 'react-konva'

import { cn } from 'cn'
import type { ExaminationImage } from '@/features/examination/types/examination'

import { useAnnotationMovement } from '../hooks/use-annotation-movement'
import { useCanvasInteraction } from '../hooks/use-canvas-interaction'
import { useContainerSize } from '../hooks/use-container-size'
import { useLocalImage } from '../hooks/use-local-image'
import { useViewport } from '../hooks/use-viewport'

import type {
  Annotation,
  AnnotationTarget,
  DraftHistoryActions,
  DraftHistoryState,
  DrawingTool,
  Point,
  ResizeHandle,
} from '../types/annotation'

import { AnnotationResizeHandles } from './annotation-resize-handles'
import { AnnotationShape } from './annotation-shape'
import { CanvasControls } from './canvas-controls'
import { PolygonActions } from './polygon-actions'
import { PolygonDraft } from './polygon-draft'

interface AnnotationCanvasProps {
  examinationImage: ExaminationImage
  activeTool: DrawingTool
  activeTarget: AnnotationTarget
  annotations: Annotation[]
  selectedAnnotationId: string | null
  hiddenAnnotationIds: ReadonlySet<string>
  draftHistoryRef: Ref<DraftHistoryActions>
  onDraftHistoryChange: (state: DraftHistoryState) => void
  onAnnotationComplete: (annotation: Annotation) => void
  onAnnotationUpdate: (annotation: Annotation) => void
  onAnnotationSelect: (id: string) => void
  onAnnotationDeselect: () => void
}

export function AnnotationCanvas({
  examinationImage,
  activeTool,
  activeTarget,
  annotations,
  selectedAnnotationId,
  hiddenAnnotationIds,
  draftHistoryRef,
  onDraftHistoryChange,
  onAnnotationComplete,
  onAnnotationUpdate,
  onAnnotationSelect,
  onAnnotationDeselect,
}: AnnotationCanvasProps) {
  const stageRef = useRef<KonvaStage>(null)

  const { containerRef, width, height } = useContainerSize()

  const { image, isLoading, error } = useLocalImage(examinationImage.file)

  const viewport = useViewport({
    width,
    height,
    imageWidth: examinationImage.width,
    imageHeight: examinationImage.height,
  })

  const { zoom, transform, zoomIn, zoomOut, resetViewport } = viewport

  const canRender = width > 0 && height > 0 && image !== null

  const isSelectMode = activeTool === 'select'

  const {
    isPanMode,
    isFreehandMode,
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
    handlePointerCancel,

    handlePolygonComplete,
    handlePolygonCancel,

    handleDraftUndo,
    handleDraftRedo,

    clearPolygonPreview,
  } = useCanvasInteraction({
    examinationImage,
    activeTool,
    activeTarget,
    annotations,
    onAnnotationComplete,
    width,
    height,
    canRender,
    viewport,
  })

  function getAnnotationId(point: Point): string | null {
    const hit = stageRef.current?.getIntersection(point)

    if (!hit) return null

    const annotationGroup = hit.getAncestors().find((node) => node.name() === 'annotation-object')

    return annotationGroup?.id() ?? null
  }

  function getResizeHandle(point: Point): ResizeHandle | null {
    const hit = stageRef.current?.getIntersection(point)

    if (!hit || hit.name() !== 'annotation-resize-handle') {
      return null
    }

    return hit.id() as ResizeHandle
  }

  const movement = useAnnotationMovement({
    enabled: canRender && isSelectMode,
    annotations,
    hiddenAnnotationIds,
    selectedAnnotationId,
    width,
    height,
    imageWidth: examinationImage.width,
    imageHeight: examinationImage.height,
    transform,
    getAnnotationId,
    getResizeHandle,
    onSelect: onAnnotationSelect,
    onDeselect: onAnnotationDeselect,
    onUpdate: onAnnotationUpdate,
  })

  const selectedAnnotation =
    annotations.find(
      (annotation) =>
        annotation.id === selectedAnnotationId && !hiddenAnnotationIds.has(annotation.id),
    ) ?? null

  const displayedSelectedAnnotation =
    selectedAnnotation !== null && movement.preview?.id === selectedAnnotation.id
      ? movement.preview
      : selectedAnnotation

  useImperativeHandle(draftHistoryRef, () => ({
    undo: () => {
      if (movement.isMoving) {
        movement.cancelMovement()
        return
      }

      handleDraftUndo()
    },

    redo: () => {
      if (movement.isMoving) return

      handleDraftRedo()
    },
  }))

  const isDraftHistoryActive = movement.isMoving || draftHistory.isActive

  const canUndoDraft = movement.isMoving || draftHistory.canUndo

  const canRedoDraft = !movement.isMoving && draftHistory.canRedo

  useEffect(() => {
    onDraftHistoryChange({
      isActive: isDraftHistoryActive,
      canUndo: canUndoDraft,
      canRedo: canRedoDraft,
    })
  }, [isDraftHistoryActive, canUndoDraft, canRedoDraft, onDraftHistoryChange])

  const instruction = isSelectMode
    ? movement.isResizing
      ? 'Drag to resize · Esc to cancel'
      : movement.isMoving
        ? 'Drag to move · Esc to cancel'
        : selectedAnnotationId
          ? 'Drag to move · Use handles to resize'
          : 'Click or tap an annotation to select'
    : canvasMessage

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
          isSelectMode && 'cursor-default touch-none',
          movement.isMoving && !movement.isResizing && 'cursor-move',
          movement.isResizing && 'cursor-crosshair',
          isPanMode && 'cursor-grab touch-none',
          isPanning && 'cursor-grabbing',
          isDrawingMode && 'touch-none',
          isDrawingMode && !drawingBlocked && 'cursor-crosshair',
          isDrawingMode && drawingBlocked && 'cursor-not-allowed',
        )}
        onPointerDown={isSelectMode ? movement.handlePointerDown : handlePointerDown}
        onPointerMove={isSelectMode ? movement.handlePointerMove : handlePointerMove}
        onPointerUp={isSelectMode ? movement.handlePointerUp : handlePointerUp}
        onPointerCancel={isSelectMode ? movement.handlePointerCancel : handlePointerCancel}
        onLostPointerCapture={isSelectMode ? movement.handlePointerCancel : handlePointerCancel}
        onPointerLeave={clearPolygonPreview}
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
          <Stage
            ref={stageRef}
            width={width}
            height={height}
            onWheel={(event) => {
              if (movement.isMoving) {
                if (!event.evt.ctrlKey && !event.evt.metaKey) {
                  event.evt.preventDefault()
                }

                return
              }

              handleWheel(event)
            }}
          >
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

                {annotations
                  .filter((annotation) => !hiddenAnnotationIds.has(annotation.id))
                  .map((annotation) => {
                    const displayedAnnotation =
                      movement.preview?.id === annotation.id ? movement.preview : annotation

                    return (
                      <AnnotationShape
                        key={annotation.id}
                        annotation={displayedAnnotation}
                        isSelected={annotation.id === selectedAnnotationId}
                        isSelectable={isSelectMode}
                        scale={transform.scale}
                      />
                    )
                  })}

                {draft && isFreehandMode && draft.target === activeTarget && (
                  <AnnotationShape annotation={draft} isDraft />
                )}

                {hasPolygonDraft && polygonDraft && (
                  <PolygonDraft
                    annotation={polygonDraft}
                    previewPoint={polygonPreviewPoint}
                    scale={transform.scale}
                  />
                )}

                {ellipseDraft && isEllipseMode && ellipseDraft.target === activeTarget && (
                  <AnnotationShape annotation={ellipseDraft} isDraft />
                )}

                {isSelectMode && displayedSelectedAnnotation && (
                  <AnnotationResizeHandles
                    annotation={displayedSelectedAnnotation}
                    scale={transform.scale}
                  />
                )}
              </Group>
            </Layer>
          </Stage>
        )}

        {canRender && instruction && (
          <div
            role="status"
            className="pointer-events-none absolute top-3 left-3 max-w-[calc(100%-24px)] rounded-md bg-black/60 px-2.5 py-1.5 text-xs text-white"
          >
            {instruction}
          </div>
        )}
      </div>

      {hasPolygonSession && polygonDraft && (
        <PolygonActions
          pointCount={polygonDraft.points.length}
          disabled={!canRender || drawingBlocked}
          onUndoPoint={handleDraftUndo}
          onCancel={handlePolygonCancel}
          onFinish={handlePolygonComplete}
        />
      )}

      <CanvasControls
        zoom={zoom}
        disabled={
          !canRender || draft !== null || ellipseDraft !== null || isPanning || movement.isMoving
        }
        onZoomIn={() => {
          clearPolygonPreview()
          zoomIn()
        }}
        onZoomOut={() => {
          clearPolygonPreview()
          zoomOut()
        }}
        onReset={() => {
          clearPolygonPreview()
          resetViewport()
        }}
      />
    </div>
  )
}
