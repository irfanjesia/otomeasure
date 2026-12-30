import { useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from 'react'
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  Ref,
} from 'react'
import type { Stage as KonvaStage } from 'konva/lib/Stage'
import { Circle, ImageOff, LoaderCircle, Lock, Minus } from 'lucide-react'
import { Group, Layer, Stage } from 'react-konva'

import { Button } from '@/components/ui/button'
import { cn } from 'cn'

import type { ExaminationImage } from '@/features/examination/types/examination'

import { useAnnotationMovement } from '../hooks/use-annotation-movement'
import { useCanvasInteraction } from '../hooks/use-canvas-interaction'
import { useCanvasMagnifier } from '../hooks/use-canvas-magnifier'
import { useCanvasPixelRatio } from '../hooks/use-canvas-pixel-ratio'
import { useCanvasPointerRouting } from '../hooks/use-canvas-pointer-routing'
import { useContainerSize } from '../hooks/use-container-size'
import { useLocalImage } from '../hooks/use-local-image'
import { useTouchNavigation } from '../hooks/use-touch-navigation'
import { useViewport } from '../hooks/use-viewport'
import { getFreehandRefinementAnchor } from '../utils/freehand-refinement'
import { isCircularAnnotation } from '../utils/geometry'
import { canScrollCanvasPage } from '../utils/input'
import { hasOpenDialog } from '../utils/keyboard'
import { removePolygonVertex, resolvePolygonVertexIndex } from '../utils/polygon-vertices'
import { getPointerScreenPoint, screenToImagePoint } from '../utils/viewport'

import type {
  Annotation,
  AnnotationTarget,
  AnnotationTransformationPreview,
  DraftHistoryActions,
  DraftHistoryState,
  DrawingTool,
  Point,
  ResizeHandle,
} from '../types/annotation'
import type { ImageEnhancementSettings } from '../types/image-enhancement'
import type { AnnotationInputSettings } from '../types/input'
import type { PolygonVertexSelection } from '../utils/polygon-vertices'

import { AnnotationMagnifier } from './annotation-magnifier'
import { AnnotationResizeHandles } from './annotation-resize-handles'
import { AnnotationShape } from './annotation-shape'
import { AnnotationVertexHandles } from './annotation-vertex-handles'
import { CanvasControls } from './canvas-controls'
import { EnhancedExaminationImage } from './enhanced-examination-image'
import { PolygonActions } from './polygon-actions'
import { PolygonDraft } from './polygon-draft'

const RESIZE_CURSORS: Record<ResizeHandle, string> = {
  'top-left': 'nwse-resize',
  top: 'ns-resize',
  'top-right': 'nesw-resize',
  right: 'ew-resize',
  'bottom-right': 'nwse-resize',
  bottom: 'ns-resize',
  'bottom-left': 'nesw-resize',
  left: 'ew-resize',
}

interface AnnotationCanvasProps {
  examinationImage: ExaminationImage
  imageEnhancement: ImageEnhancementSettings
  activeTool: DrawingTool
  activeTarget: AnnotationTarget
  annotations: Annotation[]
  annotationPreview: Annotation | null
  annotationInput: AnnotationInputSettings
  selectedAnnotationId: string | null
  hiddenAnnotationIds: ReadonlySet<string>
  draftHistoryRef: Ref<DraftHistoryActions>
  onDraftHistoryChange: (state: DraftHistoryState) => void
  onAnnotationComplete: (annotation: Annotation) => void
  onAnnotationUpdate: (annotation: Annotation) => void
  onAnnotationPreviewChange: (preview: AnnotationTransformationPreview | null) => void
  onAnnotationSelect: (id: string) => void
  onAnnotationDeselect: () => void
  onViewportNavigationChange: (isNavigating: boolean) => void
}

export function AnnotationCanvas({
  examinationImage,
  imageEnhancement,
  activeTool,
  activeTarget,
  annotations,
  annotationPreview,
  annotationInput,
  selectedAnnotationId,
  hiddenAnnotationIds,
  draftHistoryRef,
  onDraftHistoryChange,
  onAnnotationComplete,
  onAnnotationUpdate,
  onAnnotationPreviewChange,
  onAnnotationSelect,
  onAnnotationDeselect,
  onViewportNavigationChange,
}: AnnotationCanvasProps) {
  const stageRef = useRef<KonvaStage>(null)

  const canvasLabelId = useId()
  const canvasDescriptionId = useId()

  const { containerRef, width, height } = useContainerSize()
  const { image, isLoading, error } = useLocalImage(examinationImage.file)
  const viewport = useViewport({
    width,
    height,
    imageWidth: examinationImage.width,
    imageHeight: examinationImage.height,
  })

  const { zoom, transform, panBy, zoomBy, zoomIn, zoomOut, resetViewport } = viewport

  const touchNavigation = useTouchNavigation({
    width,
    height,
    onPan: panBy,
    onZoom: zoomBy,
  })

  const [boundaryEditingId, setBoundaryEditingId] = useState<string | null>(null)
  const [vertexSelection, setVertexSelection] = useState<PolygonVertexSelection | null>(null)
  const [constrainEllipseToCircle, setConstrainEllipseToCircle] = useState(false)
  const [preserveResizeProportions, setPreserveResizeProportions] = useState(false)
  const [cursorState, setCursorState] = useState({
    cursor: 'default',
    context: '',
  })

  const canRender = width > 0 && height > 0 && image !== null

  useCanvasPixelRatio(stageRef, canRender)

  const {
    magnifierSettings,
    magnifierPointer,
    magnifierPosition,

    clearMagnifierPointer,
    handleMagnifierToggle,
    handleMagnifierZoomChange,
    handleMagnifierPointerMove,
  } = useCanvasMagnifier({
    canRender,
    width,
    height,
    imageWidth: examinationImage.width,
    imageHeight: examinationImage.height,
    transform,
  })

  const isSelectMode = activeTool === 'select'

  const selectedAnnotation =
    annotations.find(
      (annotation) =>
        annotation.id === selectedAnnotationId && !hiddenAnnotationIds.has(annotation.id),
    ) ?? null

  const allowPageScroll = canScrollCanvasPage(
    annotationInput.mode,
    activeTool,
    selectedAnnotation !== null,
  )

  const isPolygonSelected = isSelectMode && selectedAnnotation?.type === 'polygon'
  const isFreehandSelected = isSelectMode && selectedAnnotation?.type === 'freehand'
  const isVertexEditMode = isPolygonSelected && boundaryEditingId === selectedAnnotationId
  const isFreehandRefineMode = isFreehandSelected && boundaryEditingId === selectedAnnotationId
  const isBoundaryEditMode = isVertexEditMode || isFreehandRefineMode
  const isCircleSelected = selectedAnnotation !== null && isCircularAnnotation(selectedAnnotation)

  const selectedVertexIndex = isVertexEditMode
    ? resolvePolygonVertexIndex(selectedAnnotation, vertexSelection)
    : null

  // A vertex index belongs to an exact boundary snapshot, not just its annotation ID.
  if (vertexSelection !== null && selectedVertexIndex === null) {
    setVertexSelection(null)
  }

  const removalCandidate = useMemo(() => {
    if (selectedAnnotation === null || selectedVertexIndex === null) return null

    const updated = removePolygonVertex(
      selectedAnnotation,
      selectedVertexIndex,
      examinationImage.width,
      examinationImage.height,
    )

    return updated === selectedAnnotation ? null : updated
  }, [selectedAnnotation, selectedVertexIndex, examinationImage.width, examinationImage.height])

  const cursorContext = `${activeTool}:${selectedAnnotationId ?? ''}:${isBoundaryEditMode}`
  const hoverCursor = cursorState.context === cursorContext ? cursorState.cursor : 'default'

  function setHoverCursor(cursor: string) {
    setCursorState((previous) => {
      if (previous.cursor === cursor && previous.context === cursorContext) {
        return previous
      }

      return {
        cursor,
        context: cursorContext,
      }
    })
  }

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
    cancelToolInteraction,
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
    constrainEllipseToCircle,
    annotations,
    onAnnotationComplete,
    width,
    height,
    canRender,
    viewport,
  })

  const isViewportNavigating = isPanning || touchNavigation.isNavigating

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

  function getVertexIndex(point: Point): number | null {
    const hit = stageRef.current?.getIntersection(point)

    if (!hit || hit.name() !== 'annotation-vertex-handle') {
      return null
    }

    const index = Number(hit.id())

    if (
      selectedAnnotation?.type !== 'polygon' ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= selectedAnnotation.points.length
    ) {
      return null
    }

    return index
  }

  function getInsertionEdgeIndex(point: Point): number | null {
    const hit = stageRef.current?.getIntersection(point)

    if (!hit || hit.name() !== 'annotation-insertion-handle') {
      return null
    }

    const index = Number(hit.id())

    if (
      selectedAnnotation?.type !== 'polygon' ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= selectedAnnotation.points.length
    ) {
      return null
    }

    return index
  }

  function getFreehandAnchor(point: Point) {
    if (!isFreehandRefineMode || !selectedAnnotation) return null

    return getFreehandRefinementAnchor(
      selectedAnnotation,
      screenToImagePoint(point, transform),
      transform.scale,
    )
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
    isVertexEditMode,
    isFreehandRefineMode,
    preserveResizeProportions,
    getAnnotationId,
    getResizeHandle,
    getVertexIndex,
    getFreehandAnchor,
    getInsertionEdgeIndex,
    onSelect: onAnnotationSelect,
    onDeselect: onAnnotationDeselect,
    onVertexSelect: setVertexSelection,
    onUpdate: onAnnotationUpdate,
    onPreviewChange: onAnnotationPreviewChange,
    onEscape: () => {
      setHoverCursor('default')

      if (isBoundaryEditMode) {
        if (selectedVertexIndex !== null) {
          setVertexSelection(null)
          return
        }

        setBoundaryEditingId(null)
        return
      }

      onAnnotationDeselect()
    },
  })

  function getPointerCursor(event: ReactPointerEvent<HTMLDivElement>): string {
    if (!canRender || event.pointerType === 'touch') {
      return 'default'
    }

    const point = getPointerScreenPoint(event, width, height)

    if (!point) return 'default'

    if (isFreehandRefineMode && getFreehandAnchor(point) !== null) {
      return 'grab'
    }

    if (isVertexEditMode && getVertexIndex(point) !== null) {
      return 'grab'
    }

    if (isVertexEditMode && getInsertionEdgeIndex(point) !== null) {
      return 'pointer'
    }

    if (!isBoundaryEditMode && selectedAnnotation) {
      const resizeHandle = getResizeHandle(point)

      if (resizeHandle) {
        return RESIZE_CURSORS[resizeHandle]
      }
    }

    const annotationId = getAnnotationId(point)

    if (annotationId === null) {
      return 'default'
    }

    if (annotationId === selectedAnnotationId) {
      return isBoundaryEditMode ? 'default' : 'move'
    }

    return 'pointer'
  }

  function handleSelectPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button === 0 && event.isPrimary && !movement.isMoving) {
      setHoverCursor(getPointerCursor(event))
    }

    movement.handlePointerDown(event)
  }

  function handleSelectPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    movement.handlePointerMove(event)

    if (movement.isMoving) return

    setHoverCursor(getPointerCursor(event))
  }

  function handleSelectPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    movement.handlePointerUp(event)

    setHoverCursor('default')
  }

  const {
    handleCanvasPointerDown,
    handleCanvasPointerMove,
    handleCanvasPointerUp,
    handleCanvasPointerCancel,
    handleCanvasLostPointerCapture,
    handleCanvasPointerLeave,
  } = useCanvasPointerRouting({
    canRender,
    activeTool,
    annotationInput,
    isSelectMode,
    isPanMode,

    touchNavigation,
    movement,

    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,

    handleSelectPointerDown,
    handleSelectPointerMove,
    handleSelectPointerUp,

    handleMagnifierPointerMove,
    clearMagnifierPointer,
    clearPolygonPreview,
    cancelToolInteraction,
    setHoverCursor,
  })

  function handleRemoveSelectedVertex() {
    if (
      !canRender ||
      !removalCandidate ||
      movement.isMoving ||
      isViewportNavigating ||
      hasOpenDialog()
    ) {
      return
    }

    onAnnotationUpdate(removalCandidate)
    setVertexSelection(null)
  }

  function handleCanvasKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (
      event.defaultPrevented ||
      event.repeat ||
      event.nativeEvent.isComposing ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey ||
      event.target !== event.currentTarget
    ) {
      return
    }

    if (isBoundaryEditMode && (event.key === 'Delete' || event.key === 'Backspace')) {
      // Do not let the workspace's object deletion shortcut remove the entire boundary.
      event.preventDefault()
      if (isVertexEditMode) handleRemoveSelectedVertex()
      return
    }

    if (canRender && event.key.toLowerCase() === 'm') {
      event.preventDefault()
      handleMagnifierToggle()
    }
  }

  const displayedSelectedAnnotation =
    selectedAnnotation !== null && annotationPreview?.id === selectedAnnotation.id
      ? annotationPreview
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

  useEffect(() => {
    onViewportNavigationChange(isViewportNavigating)
  }, [isViewportNavigating, onViewportNavigationChange])

  const selectCursor = movement.isInsertingVertex
    ? 'pointer'
    : movement.isEditingVertex || movement.isRefiningFreehand
      ? 'grabbing'
      : movement.isMoving && !movement.isResizing
        ? 'move'
        : hoverCursor

  const vertexInstruction =
    selectedVertexIndex === null
      ? 'Tap or drag points · Tap + to add'
      : removalCandidate !== null
        ? 'Drag or remove selected point · Esc to clear'
        : selectedAnnotation?.type === 'polygon' && selectedAnnotation.points.length <= 3
          ? 'Minimum 3 points · Drag to adjust'
          : 'Point cannot be removed safely · Drag to adjust'

  const instruction = isSelectMode
    ? movement.isEditingVertex || movement.isRefiningFreehand
      ? movement.isRefiningFreehand
        ? 'Drag boundary · Esc to cancel'
        : 'Drag point · Esc to cancel'
      : movement.isResizing
        ? isCircleSelected
          ? 'Circle proportions locked · Esc to cancel'
          : preserveResizeProportions
            ? 'Proportions locked · Esc to cancel'
            : 'Shift + drag to keep proportions · Esc to cancel'
        : movement.isMoving
          ? movement.isInsertingVertex
            ? 'Release + to add point'
            : 'Drag to move · Esc to cancel'
          : isVertexEditMode
            ? vertexInstruction
            : isFreehandRefineMode
              ? 'Drag along the boundary · Esc to exit'
              : selectedAnnotationId
                ? isCircleSelected
                  ? 'Drag to move · Circle proportions locked'
                  : 'Drag to move · Use handles to resize'
                : annotations.length === 0
                  ? 'Choose a drawing tool to begin'
                  : 'Click or tap an annotation to select'
    : canvasMessage

  const instructionMessage =
    canRender && instruction
      ? touchNavigation.isPinching
        ? 'Pinch to zoom'
        : touchNavigation.isNavigating
          ? 'Panning image'
          : annotationInput.mode === 'pen-only'
            ? `Pen only · ${instruction}`
            : instruction
      : ''

  return (
    <div className="@container flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card">
      <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b px-3 py-2 @min-[560px]:grid-cols-[auto_minmax(0,1fr)_auto]">
        <p id={canvasLabelId} className="text-sm font-medium">
          Otoscopic image
        </p>

        <p className="col-start-2 row-start-1 text-right text-xs whitespace-nowrap text-muted-foreground @min-[560px]:col-start-3">
          {examinationImage.width} × {examinationImage.height} px
        </p>

        {(isPolygonSelected ||
          isFreehandSelected ||
          isEllipseMode ||
          (isSelectMode && selectedAnnotation && !isBoundaryEditMode && !isCircleSelected)) && (
          <div className="col-span-2 row-start-2 flex min-w-0 flex-wrap items-center gap-1.5 @min-[560px]:col-span-1 @min-[560px]:col-start-2 @min-[560px]:row-start-1">
            {(isPolygonSelected || isFreehandSelected) && (
              <div
                role="group"
                aria-label={isPolygonSelected ? 'Polygon editing mode' : 'Freehand editing mode'}
                className="flex flex-1 items-center gap-1 rounded-lg border bg-muted/50 p-0.5 @min-[560px]:flex-none"
              >
                <Button
                  variant={isBoundaryEditMode ? 'ghost' : 'secondary'}
                  size="xs"
                  className="h-11 flex-1 @min-[560px]:flex-none lg:pointer-fine:h-6"
                  disabled={movement.isMoving}
                  aria-pressed={!isBoundaryEditMode}
                  onClick={() => setBoundaryEditingId(null)}
                >
                  Transform
                </Button>

                <Button
                  variant={isBoundaryEditMode ? 'secondary' : 'ghost'}
                  size="xs"
                  className="h-11 flex-1 @min-[560px]:flex-none lg:pointer-fine:h-6"
                  disabled={movement.isMoving}
                  aria-pressed={isBoundaryEditMode}
                  onClick={() => setBoundaryEditingId(selectedAnnotationId)}
                >
                  {isPolygonSelected ? 'Edit points' : 'Refine boundary'}
                </Button>
              </div>
            )}

            {isVertexEditMode && (
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-11 flex-1 @min-[560px]:flex-none lg:pointer-fine:h-7"
                disabled={
                  !canRender ||
                  removalCandidate === null ||
                  movement.isMoving ||
                  isViewportNavigating
                }
                aria-label="Remove selected point"
                aria-keyshortcuts="Delete Backspace"
                onClick={handleRemoveSelectedVertex}
              >
                <Minus data-icon="inline-start" aria-hidden="true" />
                Remove point
              </Button>
            )}

            {isEllipseMode && (
              <Button
                type="button"
                variant={constrainEllipseToCircle ? 'secondary' : 'outline'}
                size="sm"
                className="h-11 flex-1 @min-[560px]:flex-none lg:pointer-fine:h-7"
                disabled={
                  !canRender || drawingBlocked || ellipseDraft !== null || isViewportNavigating
                }
                aria-pressed={constrainEllipseToCircle}
                onClick={() => setConstrainEllipseToCircle((previous) => !previous)}
              >
                <Circle data-icon="inline-start" aria-hidden="true" />
                Circle mode
              </Button>
            )}

            {isSelectMode && selectedAnnotation && !isBoundaryEditMode && !isCircleSelected && (
              <Button
                type="button"
                variant={preserveResizeProportions ? 'secondary' : 'outline'}
                size="xs"
                className="h-11 flex-1 @min-[560px]:flex-none lg:pointer-fine:h-7"
                disabled={!canRender || movement.isMoving || isViewportNavigating}
                aria-label="Lock proportions"
                aria-pressed={preserveResizeProportions}
                title="Lock proportions"
                onClick={() => setPreserveResizeProportions((previous) => !previous)}
              >
                <Lock data-icon="inline-start" aria-hidden="true" />
                <span className="@min-[360px]:hidden">Lock ratio</span>
                <span className="hidden @min-[360px]:inline">Lock proportions</span>
              </Button>
            )}
          </div>
        )}
      </div>

      <p id={canvasDescriptionId} className="sr-only">
        Interactive image annotation canvas. Drawing and editing boundaries require pointer input.
        Use the annotation toolbar to select a tool. Existing annotations can be selected and
        managed from the annotation objects panel. Focus this canvas to use drawing and viewing
        keyboard shortcuts.
        {annotationInput.mode === 'pen-only'
          ? ' Pen-only input mode selected.'
          : ' Standard input mode selected.'}
      </p>

      <div
        ref={containerRef}
        role="region"
        aria-labelledby={canvasLabelId}
        aria-describedby={canvasDescriptionId}
        aria-busy={isLoading}
        tabIndex={0}
        data-annotation-canvas
        className={cn(
          'relative max-h-[clamp(240px,65dvh,640px)] min-h-60 w-full shrink-0 overflow-hidden bg-[#101923] [contain:size] sm:max-h-[clamp(280px,65dvh,640px)] sm:min-h-70 md:max-h-[clamp(320px,65dvh,640px)] md:min-h-80 lg:max-h-[clamp(360px,calc(100dvh-320px),900px)] lg:min-h-90 [html:fullscreen_&]:h-[clamp(240px,calc(100dvh-200px),1200px)] [html:fullscreen_&]:max-h-none [html:fullscreen_&]:min-h-0',
          'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none focus-visible:ring-inset',
          allowPageScroll ? 'touch-pan-y' : 'touch-none',
          isSelectMode && 'cursor-default',
          isPanMode && 'cursor-grab',
          isPanning && 'cursor-grabbing',
          isDrawingMode && !drawingBlocked && 'cursor-crosshair',
          isDrawingMode && drawingBlocked && 'cursor-not-allowed',
        )}
        style={{
          aspectRatio: `${examinationImage.width} / ${examinationImage.height}`,
          cursor: isSelectMode ? selectCursor : undefined,
        }}
        onKeyDown={handleCanvasKeyDown}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerCancel}
        onLostPointerCapture={handleCanvasLostPointerCapture}
        onPointerLeave={handleCanvasPointerLeave}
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
              if (movement.isMoving || touchNavigation.hasActiveNavigation()) {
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
                <EnhancedExaminationImage
                  image={image}
                  width={examinationImage.width}
                  height={examinationImage.height}
                  settings={imageEnhancement}
                />

                {annotations
                  .filter((annotation) => !hiddenAnnotationIds.has(annotation.id))
                  .map((annotation) => {
                    const displayedAnnotation =
                      annotationPreview?.id === annotation.id ? annotationPreview : annotation

                    return (
                      <AnnotationShape
                        key={annotation.id}
                        annotation={displayedAnnotation}
                        isSelected={annotation.id === selectedAnnotationId}
                        isSelectable={isSelectMode}
                        allowPageScroll={allowPageScroll}
                        showBoundingBox={!isBoundaryEditMode}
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

                {isSelectMode &&
                  displayedSelectedAnnotation &&
                  !isFreehandRefineMode &&
                  (isVertexEditMode ? (
                    <AnnotationVertexHandles
                      annotation={displayedSelectedAnnotation}
                      scale={transform.scale}
                      selectedVertexIndex={selectedVertexIndex}
                    />
                  ) : (
                    <AnnotationResizeHandles
                      annotation={displayedSelectedAnnotation}
                      scale={transform.scale}
                    />
                  ))}
              </Group>
            </Layer>
          </Stage>
        )}

        {magnifierPosition && magnifierPointer && !isViewportNavigating && (
          <AnnotationMagnifier
            stageRef={stageRef}
            pointer={magnifierPointer}
            position={magnifierPosition}
            zoom={magnifierSettings.zoom}
          />
        )}

        <div role="status" aria-atomic="true" className="sr-only">
          {instructionMessage}
        </div>

        {instructionMessage && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-3 max-w-[calc(100%-24px)] rounded-md bg-black/60 px-2.5 py-1.5 text-xs text-white"
          >
            {instructionMessage}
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
          !canRender ||
          draft !== null ||
          ellipseDraft !== null ||
          isViewportNavigating ||
          movement.isMoving
        }
        magnifierDisabled={!canRender}
        magnifierSettings={magnifierSettings}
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
        onMagnifierToggle={handleMagnifierToggle}
        onMagnifierZoomChange={handleMagnifierZoomChange}
      />
    </div>
  )
}
