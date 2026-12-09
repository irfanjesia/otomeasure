import { useEffect, useId, useImperativeHandle, useRef, useState } from 'react'
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  Ref,
} from 'react'
import type { Stage as KonvaStage } from 'konva/lib/Stage'
import { ImageOff, LoaderCircle } from 'lucide-react'
import { Group, Layer, Stage } from 'react-konva'

import { Button } from '@/components/ui/button'
import { cn } from 'cn'

import type { ExaminationImage } from '@/features/examination/types/examination'

import { useAnnotationMovement } from '../hooks/use-annotation-movement'
import { useCanvasInteraction } from '../hooks/use-canvas-interaction'
import { useContainerSize } from '../hooks/use-container-size'
import { useLocalImage } from '../hooks/use-local-image'
import { useTouchNavigation } from '../hooks/use-touch-navigation'
import { useViewport } from '../hooks/use-viewport'
import { getPointerInteraction, normalizePointerType } from '../utils/input'
import {
  createMagnifierSettings,
  getMagnifierImagePosition,
  getMagnifierPosition,
  isMagnifierPointInsideImage,
} from '../utils/magnifier'

import type {
  Annotation,
  AnnotationTarget,
  DraftHistoryActions,
  DraftHistoryState,
  DrawingTool,
  Point,
  ResizeHandle,
} from '../types/annotation'
import type { ImageEnhancementSettings } from '../types/image-enhancement'
import type { ActiveToolPointer, AnnotationInputSettings } from '../types/input'
import type { MagnifierPosition, MagnifierZoom } from '../types/magnifier'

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
  annotationInput: AnnotationInputSettings
  selectedAnnotationId: string | null
  hiddenAnnotationIds: ReadonlySet<string>
  draftHistoryRef: Ref<DraftHistoryActions>
  onDraftHistoryChange: (state: DraftHistoryState) => void
  onAnnotationComplete: (annotation: Annotation) => void
  onAnnotationUpdate: (annotation: Annotation) => void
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
  annotationInput,
  selectedAnnotationId,
  hiddenAnnotationIds,
  draftHistoryRef,
  onDraftHistoryChange,
  onAnnotationComplete,
  onAnnotationUpdate,
  onAnnotationSelect,
  onAnnotationDeselect,
  onViewportNavigationChange,
}: AnnotationCanvasProps) {
  const stageRef = useRef<KonvaStage>(null)
  const activeToolPointerRef = useRef<ActiveToolPointer | null>(null)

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

  const [vertexEditingId, setVertexEditingId] = useState<string | null>(null)
  const [cursorState, setCursorState] = useState({
    cursor: 'default',
    context: '',
  })
  const [magnifierSettings, setMagnifierSettings] = useState(createMagnifierSettings)
  const [magnifierPointer, setMagnifierPointer] = useState<MagnifierPosition | null>(null)

  const canRender = width > 0 && height > 0 && image !== null

  const magnifierImagePosition =
    canRender && magnifierPointer && Number.isFinite(transform.scale) && transform.scale > 0
      ? getMagnifierImagePosition(magnifierPointer, transform.position, transform.scale)
      : null

  const isMagnifierInsideImage =
    magnifierImagePosition !== null &&
    isMagnifierPointInsideImage(magnifierImagePosition, {
      width: examinationImage.width,
      height: examinationImage.height,
    })

  const magnifierPosition =
    magnifierSettings.enabled && canRender && magnifierPointer && isMagnifierInsideImage
      ? getMagnifierPosition(magnifierPointer, { width, height })
      : null

  const isSelectMode = activeTool === 'select'

  const selectedAnnotation =
    annotations.find(
      (annotation) =>
        annotation.id === selectedAnnotationId && !hiddenAnnotationIds.has(annotation.id),
    ) ?? null

  const isPolygonSelected = isSelectMode && selectedAnnotation?.type === 'polygon'
  const isVertexEditMode = isPolygonSelected && vertexEditingId === selectedAnnotationId

  const cursorContext = `${activeTool}:${selectedAnnotationId ?? ''}:${isVertexEditMode}`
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
    getAnnotationId,
    getResizeHandle,
    getVertexIndex,
    onSelect: onAnnotationSelect,
    onDeselect: onAnnotationDeselect,
    onUpdate: onAnnotationUpdate,
    onEscape: () => {
      setHoverCursor('default')

      if (isVertexEditMode) {
        setVertexEditingId(null)
        return
      }

      onAnnotationDeselect()
    },
  })

  function getPointerCursor(event: ReactPointerEvent<HTMLDivElement>): string {
    if (!canRender || event.pointerType === 'touch') {
      return 'default'
    }

    const bounds = event.currentTarget.getBoundingClientRect()

    if (bounds.width === 0 || bounds.height === 0) {
      return 'default'
    }

    const point: Point = {
      x: (event.clientX - bounds.left) * (width / bounds.width),
      y: (event.clientY - bounds.top) * (height / bounds.height),
    }

    if (isVertexEditMode && getVertexIndex(point) !== null) {
      return 'grab'
    }

    if (!isVertexEditMode && selectedAnnotation) {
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
      return isVertexEditMode ? 'default' : 'move'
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

  function getCanvasPointerInteraction(event: ReactPointerEvent<HTMLDivElement>) {
    return getPointerInteraction({
      inputMode: annotationInput.mode,
      pointerType: normalizePointerType(event.pointerType),
      isPenActive: activeToolPointerRef.current?.pointerType === 'pen',
      isPanMode,
    })
  }

  function handleTouchNavigationTransition(event: ReactPointerEvent<HTMLDivElement>): boolean {
    const activePointer = activeToolPointerRef.current

    if (
      annotationInput.mode !== 'standard' ||
      event.pointerType !== 'touch' ||
      !activePointer ||
      activePointer.pointerType !== 'touch' ||
      activePointer.pointerId === event.pointerId
    ) {
      return false
    }

    const position = touchNavigation.getPointerPosition(event)

    if (!position) return false

    const element = event.currentTarget

    if (!element.hasPointerCapture(activePointer.pointerId)) {
      return false
    }

    activeToolPointerRef.current = null

    if (activePointer.tool === 'select') {
      movement.cancelMovement()
      setHoverCursor('default')
    } else {
      cancelToolInteraction()
    }

    clearPolygonPreview()
    setMagnifierPointer(null)

    touchNavigation.registerPointer(activePointer.pointerId, activePointer.position, element)

    touchNavigation.registerPointer(event.pointerId, position, element)

    event.preventDefault()

    return true
  }

  function handleCanvasPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!canRender || event.button !== 0) return

    if (touchNavigation.hasActiveNavigation()) {
      if (event.pointerType === 'touch') {
        touchNavigation.handlePointerDown(event)
      }

      return
    }

    if (activeToolPointerRef.current !== null) {
      handleTouchNavigationTransition(event)

      return
    }

    const interaction = getCanvasPointerInteraction(event)

    if (interaction === 'navigation') {
      clearPolygonPreview()
      setMagnifierPointer(null)

      touchNavigation.handlePointerDown(event)

      return
    }

    if (interaction !== 'tool' || !event.isPrimary) return

    const position = touchNavigation.getPointerPosition(event)

    if (!position) return

    event.currentTarget.focus({ preventScroll: true })

    activeToolPointerRef.current = {
      pointerId: event.pointerId,
      pointerType: normalizePointerType(event.pointerType),
      tool: activeTool,
      position,
    }

    if (isSelectMode) {
      handleSelectPointerDown(event)
    } else {
      handlePointerDown(event)
    }

    if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
      activeToolPointerRef.current = null
    }
  }

  function handleCanvasPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (touchNavigation.hasActiveNavigation()) {
      if (touchNavigation.ownsPointer(event.pointerId)) {
        touchNavigation.handlePointerMove(event)
      }

      return
    }

    const activePointer = activeToolPointerRef.current

    if (activePointer && activePointer.pointerId !== event.pointerId) {
      return
    }

    const interaction = getCanvasPointerInteraction(event)

    if (interaction !== 'tool') return

    if (activePointer) {
      const position = touchNavigation.getPointerPosition(event)

      if (position) {
        activePointer.position = position
      }
    }

    if (isSelectMode) {
      handleSelectPointerMove(event)
    } else {
      handlePointerMove(event)
    }

    handleMagnifierPointerMove(event)
  }

  function handleCanvasPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (touchNavigation.ownsPointer(event.pointerId)) {
      touchNavigation.handlePointerUp(event)

      return
    }

    const activePointer = activeToolPointerRef.current

    if (!activePointer || activePointer.pointerId !== event.pointerId) {
      return
    }

    try {
      if (activePointer.tool === 'select') {
        handleSelectPointerUp(event)
      } else {
        handlePointerUp(event)
      }
    } finally {
      activeToolPointerRef.current = null
    }
  }

  function handleCanvasPointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    if (touchNavigation.ownsPointer(event.pointerId)) {
      touchNavigation.handlePointerCancel(event)
      setMagnifierPointer(null)

      return
    }

    const activePointer = activeToolPointerRef.current

    if (!activePointer || activePointer.pointerId !== event.pointerId) {
      return
    }

    activeToolPointerRef.current = null

    setMagnifierPointer(null)

    if (activePointer.tool === 'select') {
      movement.handlePointerCancel(event)
      setHoverCursor('default')
    } else {
      handlePointerCancel(event)
    }
  }

  function handleCanvasLostPointerCapture(event: ReactPointerEvent<HTMLDivElement>) {
    if (
      event.target !== event.currentTarget ||
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      return
    }

    handleCanvasPointerCancel(event)
  }

  function handleCanvasPointerLeave(event: ReactPointerEvent<HTMLDivElement>) {
    if (touchNavigation.hasActiveNavigation()) return

    const activePointer = activeToolPointerRef.current

    if (activePointer && activePointer.pointerId !== event.pointerId) {
      return
    }

    if (getCanvasPointerInteraction(event) !== 'tool') return

    if (!movement.isMoving) {
      setHoverCursor('default')
    }

    clearPolygonPreview()
    setMagnifierPointer(null)
  }

  function handleMagnifierToggle() {
    setMagnifierSettings((previous) => ({
      ...previous,
      enabled: !previous.enabled,
    }))

    setMagnifierPointer(null)
  }

  function handleMagnifierZoomChange(zoom: MagnifierZoom) {
    setMagnifierSettings((previous) => ({
      ...previous,
      zoom,
    }))
  }

  function handleMagnifierPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!magnifierSettings.enabled) return

    if (!canRender || event.pointerType === 'touch' || !event.isPrimary) {
      setMagnifierPointer(null)

      return
    }

    const bounds = event.currentTarget.getBoundingClientRect()

    if (bounds.width === 0 || bounds.height === 0) {
      setMagnifierPointer(null)

      return
    }

    const nextPosition = {
      x: (event.clientX - bounds.left) * (width / bounds.width),
      y: (event.clientY - bounds.top) * (height / bounds.height),
    }

    setMagnifierPointer((previous) => {
      if (previous?.x === nextPosition.x && previous.y === nextPosition.y) {
        return previous
      }

      return nextPosition
    })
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
      event.target !== event.currentTarget ||
      !canRender
    ) {
      return
    }

    if (event.key.toLowerCase() === 'm') {
      event.preventDefault()
      handleMagnifierToggle()
    }
  }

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

  useEffect(() => {
    onViewportNavigationChange(isViewportNavigating)
  }, [isViewportNavigating, onViewportNavigationChange])

  const selectCursor = movement.isEditingVertex
    ? 'grabbing'
    : movement.isMoving && !movement.isResizing
      ? 'move'
      : hoverCursor

  const instruction = isSelectMode
    ? movement.isEditingVertex
      ? 'Drag point · Esc to cancel'
      : movement.isResizing
        ? 'Shift + corner to keep proportions · Esc to cancel'
        : movement.isMoving
          ? 'Drag to move · Esc to cancel'
          : isVertexEditMode
            ? 'Drag boundary points · Esc to exit'
            : selectedAnnotationId
              ? 'Drag to move · Use handles to resize'
              : annotations.length === 0
                ? 'Choose a drawing tool to begin'
                : 'Click or tap an annotation to select'
    : canvasMessage

  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <p id={canvasLabelId} className="text-sm font-medium">
            Otoscopic image
          </p>

          {isPolygonSelected && (
            <div
              role="group"
              aria-label="Polygon editing mode"
              className="flex items-center gap-1 rounded-lg border bg-muted/50 p-0.5"
            >
              <Button
                variant={isVertexEditMode ? 'ghost' : 'secondary'}
                size="xs"
                disabled={movement.isMoving}
                aria-pressed={!isVertexEditMode}
                onClick={() => setVertexEditingId(null)}
              >
                Transform
              </Button>

              <Button
                variant={isVertexEditMode ? 'secondary' : 'ghost'}
                size="xs"
                disabled={movement.isMoving}
                aria-pressed={isVertexEditMode}
                onClick={() => setVertexEditingId(selectedAnnotationId)}
              >
                Edit points
              </Button>
            </div>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          {examinationImage.width} × {examinationImage.height} px
        </p>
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
          'relative h-[clamp(240px,45dvh,420px)] w-full overflow-hidden bg-[#101923] sm:h-[clamp(280px,50dvh,480px)] md:h-[clamp(320px,55dvh,600px)] lg:h-[clamp(360px,55dvh,720px)] [html:fullscreen_&]:h-[clamp(240px,65dvh,1000px)]',
          'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none focus-visible:ring-inset',
          isSelectMode && 'cursor-default touch-none',
          isPanMode && 'cursor-grab touch-none',
          isPanning && 'cursor-grabbing',
          isDrawingMode && 'touch-none',
          isDrawingMode && !drawingBlocked && 'cursor-crosshair',
          isDrawingMode && drawingBlocked && 'cursor-not-allowed',
        )}
        style={isSelectMode ? { cursor: selectCursor } : undefined}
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
                      movement.preview?.id === annotation.id ? movement.preview : annotation

                    return (
                      <AnnotationShape
                        key={annotation.id}
                        annotation={displayedAnnotation}
                        isSelected={annotation.id === selectedAnnotationId}
                        isSelectable={isSelectMode}
                        showBoundingBox={!isVertexEditMode}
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
                  (isVertexEditMode ? (
                    <AnnotationVertexHandles
                      annotation={displayedSelectedAnnotation}
                      scale={transform.scale}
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

        {canRender && instruction && (
          <div
            role="status"
            className="pointer-events-none absolute top-3 left-3 max-w-[calc(100%-24px)] rounded-md bg-black/60 px-2.5 py-1.5 text-xs text-white"
          >
            {touchNavigation.isPinching
              ? 'Pinch to zoom'
              : touchNavigation.isNavigating
                ? 'Panning image'
                : annotationInput.mode === 'pen-only'
                  ? `Pen only · ${instruction}`
                  : instruction}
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
