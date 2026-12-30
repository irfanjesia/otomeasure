import { useMemo, useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Maximize, Minimize } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useFullscreen } from '@/hooks/use-fullscreen'

import { ExaminationStepLayout } from '@/features/examination/components/examination-step-layout'
import { ExaminationStepNavigation } from '@/features/examination/components/examination-step-navigation'

import type { EarSide, ReadyExamination } from '@/features/examination/types/examination'

import { DEFAULT_ANNOTATION_TARGET, DEFAULT_DRAWING_TOOL } from '../constants/annotation'
import { DEFAULT_IMAGE_ENHANCEMENT } from '../constants/image-enhancement'
import { useAnnotationHistoryShortcuts } from '../hooks/use-annotation-history-shortcuts'
import { useAnnotationSelection } from '../hooks/use-annotation-selection'
import { useAnnotationShortcuts } from '../hooks/use-annotation-shortcuts'
import { getPreviewAnnotations } from '../utils/annotation-preview'
import {
  createImageEnhancementSettings,
  hasImageEnhancement,
  updateImageEnhancementAdjustment,
} from '../utils/image-enhancement'
import { calculateMeasurement } from '../utils/measurement'
import { formatPercentage } from '../utils/measurement-format'

import type { useAnnotations } from '../hooks/use-annotations'
import type {
  AnnotationTarget,
  AnnotationTransformationPreview,
  DraftHistoryActions,
  DraftHistoryState,
  DrawingTool,
} from '../types/annotation'
import type {
  ImageEnhancementAdjustment,
  ImageEnhancementSettings,
} from '../types/image-enhancement'
import type { AnnotationInputMode, AnnotationInputSettings } from '../types/input'
import type { MeasurementResult } from '../types/measurement'

import { AnnotationCanvas } from './annotation-canvas'
import { AnnotationConfirmationDialog } from './annotation-confirmation-dialog'
import { AnnotationInputModeSelector } from './annotation-input-mode-selector'
import { AnnotationPanel } from './annotation-panel'
import { AnnotationTargetSelector } from './annotation-target-selector'
import { AnnotationToolbar } from './annotation-toolbar'
import { ImageEnhancementPanel } from './image-enhancement-panel'
import { MeasurementPanel } from './measurement-panel'
import { MeasurementSummary } from './measurement-summary'

type ConfirmationAction =
  { type: 'delete-membrane'; id: string } | { type: 'clear-all' } | { type: 'leave-examination' }

interface ConfirmationContent {
  title: string
  description: string
  confirmLabel: string
  variant: 'delete' | 'leave'
}

interface AnnotationWorkspaceProps {
  examination: ReadyExamination
  onEarChange?: (earSide: EarSide) => void
  earMeasurements?: Record<EarSide, MeasurementResult>
  annotationState: ReturnType<typeof useAnnotations>
  measurement: MeasurementResult
  hiddenAnnotationIds: Set<string>
  setHiddenAnnotationIds: Dispatch<SetStateAction<Set<string>>>
  imageEnhancement: ImageEnhancementSettings
  setImageEnhancement: Dispatch<SetStateAction<ImageEnhancementSettings>>
  annotationInput: AnnotationInputSettings
  setAnnotationInput: Dispatch<SetStateAction<AnnotationInputSettings>>
  onBack: () => void
  onNext: () => void
}

export function AnnotationWorkspace({
  examination,
  onEarChange,
  earMeasurements,
  annotationState,
  measurement,
  hiddenAnnotationIds,
  setHiddenAnnotationIds,
  imageEnhancement,
  setImageEnhancement,
  annotationInput,
  setAnnotationInput,
  onBack,
  onNext,
}: AnnotationWorkspaceProps) {
  const { earSide, image } = examination

  const [activeTool, setActiveTool] = useState<DrawingTool>(DEFAULT_DRAWING_TOOL)
  const [activeTarget, setActiveTarget] = useState<AnnotationTarget>(DEFAULT_ANNOTATION_TARGET)
  const [confirmationAction, setConfirmationAction] = useState<ConfirmationAction | null>(null)
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false)
  const [isShowingOriginal, setIsShowingOriginal] = useState(false)
  const [isViewportNavigating, setIsViewportNavigating] = useState(false)
  const [annotationPreview, setAnnotationPreview] =
    useState<AnnotationTransformationPreview | null>(null)
  const [draftHistory, setDraftHistory] = useState<DraftHistoryState>({
    isActive: false,
    canUndo: false,
    canRedo: false,
  })

  const {
    annotations,
    membrane,
    perforations,

    canUndo,
    canRedo,

    addAnnotation,
    updateAnnotation,
    removeAnnotation,
    clearAnnotations,

    undo,
    redo,
  } = annotationState

  const draftHistoryRef = useRef<DraftHistoryActions>(null)
  const confirmedActionRef = useRef<ConfirmationAction | null>(null)

  const canPerformUndo = draftHistory.isActive ? draftHistory.canUndo : canUndo
  const canPerformRedo = draftHistory.isActive ? draftHistory.canRedo : canRedo

  const { selectedAnnotationId, selectAnnotation, clearSelection } =
    useAnnotationSelection(annotations)

  const activePreview =
    activeTool === 'select' &&
    annotationPreview !== null &&
    annotationPreview.annotation.id === selectedAnnotationId &&
    !hiddenAnnotationIds.has(annotationPreview.annotation.id)
      ? annotationPreview
      : null

  const displayedAnnotations = useMemo(
    () => getPreviewAnnotations(annotations, activePreview),
    [annotations, activePreview],
  )

  const isPreview = displayedAnnotations !== annotations

  const displayedMeasurement = useMemo(
    () =>
      displayedAnnotations === annotations
        ? measurement
        : calculateMeasurement(displayedAnnotations, image.width, image.height),
    [annotations, displayedAnnotations, measurement, image.width, image.height],
  )

  const isDrawingActive = draftHistory.isActive && activeTool !== 'select'

  const {
    isSupported: isFullscreenSupported,
    isFullscreen,
    error: fullscreenError,
    clearError: clearFullscreenError,
    exitFullscreen,
    toggleFullscreen,
  } = useFullscreen<HTMLDivElement>({
    targetDocument: true,
  })

  function openConfirmation(action: ConfirmationAction) {
    if (confirmationAction !== null) return

    setConfirmationAction(action)
    setIsConfirmationOpen(true)
  }

  function handleAnnotationSelect(id: string) {
    if (hiddenAnnotationIds.has(id)) return

    selectAnnotation(id)
    setActiveTool('select')
  }

  function handleMeasurementAnnotationSelect(id: string) {
    if (!annotations.some((annotation) => annotation.id === id)) {
      return
    }

    if (hiddenAnnotationIds.has(id)) {
      setHiddenAnnotationIds((previous) => {
        const next = new Set(previous)

        next.delete(id)

        return next
      })
    }

    selectAnnotation(id)
    setActiveTool('select')
  }

  function handleToolChange(tool: DrawingTool) {
    setActiveTool(tool)

    if (tool === 'freehand' || tool === 'polygon' || tool === 'ellipse') {
      clearSelection()
    }
  }

  function handleInputModeChange(mode: AnnotationInputMode) {
    if (draftHistory.isActive || isViewportNavigating || confirmationAction !== null) {
      return
    }

    setAnnotationInput((previous) => {
      if (previous.mode === mode) {
        return previous
      }

      return {
        ...previous,
        mode,
      }
    })
  }

  function handleToggleVisibility(id: string) {
    if (!annotations.some((annotation) => annotation.id === id)) {
      return
    }

    const isCurrentlyHidden = hiddenAnnotationIds.has(id)

    setHiddenAnnotationIds((previous) => {
      const next = new Set(previous)

      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }

      return next
    })

    if (!isCurrentlyHidden && selectedAnnotationId === id) {
      clearSelection()
    }
  }

  function deleteAnnotation(id: string) {
    const annotation = annotations.find((item) => item.id === id)

    if (!annotation) return

    if (annotation.target === 'membrane') {
      clearSelection()
      setHiddenAnnotationIds(new Set())
      setActiveTarget('membrane')
    } else {
      if (selectedAnnotationId === id) {
        clearSelection()
      }

      setHiddenAnnotationIds((previous) => {
        const next = new Set(previous)

        next.delete(id)

        return next
      })
    }

    setActiveTool('select')

    removeAnnotation(id)
  }

  function handleDeleteAnnotation(id: string) {
    const annotation = annotations.find((item) => item.id === id)

    if (!annotation) return

    if (annotation.target === 'membrane') {
      openConfirmation({
        type: 'delete-membrane',
        id,
      })

      return
    }

    deleteAnnotation(id)
  }

  function clearAllAnnotations() {
    clearSelection()
    setHiddenAnnotationIds(new Set())
    setActiveTool('select')
    setActiveTarget('membrane')

    clearAnnotations()
  }

  function handleClearAnnotations() {
    if (annotations.length === 0) return

    openConfirmation({
      type: 'clear-all',
    })
  }

  function prepareHistoryAction() {
    clearSelection()
    setActiveTool('select')

    const currentAnnotationIds = new Set(annotations.map((annotation) => annotation.id))

    setHiddenAnnotationIds((previous) => {
      return new Set([...previous].filter((id) => currentAnnotationIds.has(id)))
    })
  }

  function handleUndo() {
    if (draftHistory.isActive) {
      if (draftHistory.canUndo) {
        draftHistoryRef.current?.undo()
      }

      return
    }

    if (!canUndo) return

    prepareHistoryAction()
    undo()
  }

  function handleRedo() {
    if (draftHistory.isActive) {
      if (draftHistory.canRedo) {
        draftHistoryRef.current?.redo()
      }

      return
    }

    if (!canRedo) return

    prepareHistoryAction()
    redo()
  }

  async function handleToggleFullscreen() {
    await toggleFullscreen()
  }

  async function leaveWorkspace(onLeave: () => void) {
    if (isFullscreen) {
      const success = await exitFullscreen()

      if (!success) return
    }

    onLeave()
  }

  function handleNext() {
    if (isNextDisabled) {
      return
    }

    void leaveWorkspace(onNext)
  }

  function handleBack() {
    const hasAnnotationHistory =
      earMeasurements !== undefined ||
      annotations.length > 0 ||
      canUndo ||
      canRedo ||
      draftHistory.isActive

    if (hasAnnotationHistory) {
      openConfirmation({
        type: 'leave-examination',
      })

      return
    }

    void leaveWorkspace(onBack)
  }

  function handleConfirmationCancel() {
    setIsConfirmationOpen(false)
  }

  function handleConfirmationConfirm() {
    if (!confirmationAction || !isConfirmationOpen) return

    confirmedActionRef.current = confirmationAction

    setIsConfirmationOpen(false)
  }

  function handleConfirmationCloseComplete() {
    const action = confirmedActionRef.current

    confirmedActionRef.current = null

    setConfirmationAction(null)

    if (!action) return

    switch (action.type) {
      case 'delete-membrane':
        deleteAnnotation(action.id)
        break

      case 'clear-all':
        clearAllAnnotations()
        break

      case 'leave-examination':
        void leaveWorkspace(onBack)
        break
    }
  }

  function getConfirmationContent(): ConfirmationContent | null {
    if (!confirmationAction) return null

    switch (confirmationAction.type) {
      case 'delete-membrane':
        return {
          title: 'Delete tympanic membrane?',
          description:
            perforations.length > 0
              ? `This will also delete ${perforations.length} associated ${
                  perforations.length === 1 ? 'perforation' : 'perforations'
                }. You can undo this action.`
              : 'The tympanic membrane annotation will be removed. You can undo this action.',
          confirmLabel: 'Delete membrane',
          variant: 'delete',
        }

      case 'clear-all':
        return {
          title: 'Clear all annotations?',
          description:
            'All annotations will be removed from this examination. You can undo this action.',
          confirmLabel: 'Clear all',
          variant: 'delete',
        }

      case 'leave-examination':
        return {
          title: 'Return to examination setup?',
          description:
            'Your annotations and editing history will be discarded. This action cannot be undone.',
          confirmLabel: 'Leave examination',
          variant: 'leave',
        }
    }
  }

  function handleImageEnhancementChange(adjustment: ImageEnhancementAdjustment, value: number) {
    setImageEnhancement((previousSettings) =>
      updateImageEnhancementAdjustment(previousSettings, adjustment, value),
    )
  }

  function handleGrayscaleChange(enabled: boolean) {
    setImageEnhancement((previousSettings) => ({
      ...previousSettings,
      grayscale: enabled,
    }))
  }

  function handleToggleOriginalImage() {
    if (!isImageEnhanced) return

    setIsShowingOriginal((previousValue) => !previousValue)
  }

  function handleResetImageEnhancement() {
    setImageEnhancement(createImageEnhancementSettings())
    setIsShowingOriginal(false)
  }

  const confirmationContent = getConfirmationContent()
  const isImageEnhanced = hasImageEnhancement(imageEnhancement)

  const displayedImageEnhancement = isShowingOriginal ? DEFAULT_IMAGE_ENHANCEMENT : imageEnhancement

  useAnnotationHistoryShortcuts({
    canUndo: canPerformUndo,
    canRedo: canPerformRedo,
    onUndo: handleUndo,
    onRedo: handleRedo,
  })

  useAnnotationShortcuts({
    selectedAnnotationId,
    isInteractionActive: draftHistory.isActive,
    onToolChange: handleToolChange,
    onAnnotationDelete: handleDeleteAnnotation,
  })

  const isEarChangeDisabled =
    draftHistory.isActive || isViewportNavigating || confirmationAction !== null

  const areEarMeasurementsReady = earMeasurements
    ? earMeasurements.left.status === 'ready' && earMeasurements.right.status === 'ready'
    : measurement.status === 'ready'

  const isNextDisabled =
    draftHistory.isActive ||
    isViewportNavigating ||
    !areEarMeasurementsReady ||
    confirmationAction !== null

  return (
    <ExaminationStepLayout
      currentStep="otoscopy"
      title="Examination workspace"
      className="[html:fullscreen_&]:max-w-none"
      contentClassName="gap-4"
      showProgress={!isFullscreen}
      header={
        <header className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
          <h1
            tabIndex={-1}
            data-page-heading
            className="col-start-1 row-start-1 text-2xl font-semibold tracking-tight focus:outline-none sm:text-3xl"
          >
            Examination workspace
          </h1>

          <div className="col-span-2 row-start-2 flex min-w-0 items-center gap-2 sm:col-span-1">
            <p
              className="min-w-0 flex-1 truncate text-sm text-muted-foreground sm:text-base"
              title={image.file.name}
            >
              {image.file.name}
            </p>

            <div className="shrink-0 rounded-lg border border-primary/20 bg-primary/5 px-2 py-1 text-xs font-medium text-primary sm:hidden">
              {earSide === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'}
            </div>
          </div>

          <div className="col-start-2 row-start-1 flex items-center gap-2 sm:row-span-2">
            <div className="hidden rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm font-medium text-primary sm:block">
              {earSide === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'}
            </div>

            {isFullscreenSupported && (
              <Button
                variant="outline"
                size="icon"
                onClick={handleToggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              >
                {isFullscreen ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
              </Button>
            )}
          </div>
        </header>
      }
      navigation={
        <ExaminationStepNavigation
          backAction={
            <Button
              variant="outline"
              disabled={isViewportNavigating || confirmationAction !== null}
              onClick={handleBack}
              aria-label="Back to examination setup"
            >
              <ArrowLeft data-icon="inline-start" aria-hidden="true" />
              Back
            </Button>
          }
          primaryAction={
            <Button
              disabled={isNextDisabled}
              onClick={handleNext}
              aria-label="Continue to audiometry examination"
            >
              Next
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Button>
          }
        />
      }
    >
      {fullscreenError && (
        <div
          role="alert"
          className="flex shrink-0 items-center justify-between gap-3 rounded-lg border border-destructive/20 bg-destructive/5 p-3"
        >
          <p className="text-xs text-destructive">{fullscreenError}</p>

          <Button variant="ghost" size="sm" onClick={clearFullscreenError}>
            Dismiss
          </Button>
        </div>
      )}

      {onEarChange && (
        <div className="space-y-2 rounded-lg border bg-card p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">Examined ear</p>
            <span className="text-xs text-muted-foreground">
              {earMeasurements
                ? `${Object.values(earMeasurements).filter((result) => result.status === 'ready').length}/2 measurements ready`
                : 'Bilateral (AU)'}
            </span>
          </div>

          <div role="group" aria-label="Select examined ear" className="grid grid-cols-2 gap-2">
            {(['left', 'right'] as const).map((side) => (
              <Button
                key={side}
                variant="outline"
                aria-pressed={earSide === side}
                disabled={isEarChangeDisabled}
                onClick={() => {
                  if (!isEarChangeDisabled && side !== earSide) {
                    onEarChange(side)
                  }
                }}
                className="h-auto min-w-0 justify-start py-2 text-left whitespace-normal aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-foreground"
              >
                {earSide === side ? (
                  <CheckCircle2 className="size-5 shrink-0 text-primary" aria-hidden="true" />
                ) : (
                  <Circle className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                )}
                <span className="flex min-w-0 flex-col gap-1">
                  <span>{side === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'}</span>
                  {earMeasurements && (
                    <span className="text-xs font-normal text-muted-foreground tabular-nums">
                      {getEarMeasurementLabel(earMeasurements[side])}
                    </span>
                  )}
                </span>
              </Button>
            ))}
          </div>

          {earMeasurements && (
            <p className="text-xs text-muted-foreground">
              {areEarMeasurementsReady
                ? 'Both ear measurements are ready. Continue to audiometry when ready.'
                : 'Complete both ear measurements to continue to audiometry.'}
            </p>
          )}

          {isEarChangeDisabled && (
            <p role="status" className="text-xs text-muted-foreground">
              Finish or cancel the current interaction before switching ears.
            </p>
          )}
        </div>
      )}

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border bg-card px-3 py-2">
        <AnnotationInputModeSelector
          mode={annotationInput.mode}
          disabled={draftHistory.isActive || isViewportNavigating || confirmationAction !== null}
          onModeChange={handleInputModeChange}
        />

        <p className="text-xs text-muted-foreground">
          {annotationInput.mode === 'pen-only'
            ? 'Use a stylus to annotate, one finger to pan, and two fingers to zoom.'
            : 'Use a mouse, stylus, or finger to annotate. Pinch with two fingers to zoom.'}
        </p>
      </div>

      <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[auto_minmax(0,1fr)_280px] lg:gap-3 xl:grid-cols-[auto_minmax(0,1fr)_300px] xl:gap-4">
        <div className="sticky top-18 z-10 self-start [html:fullscreen_&]:top-4">
          <AnnotationToolbar
            activeTool={activeTool}
            onToolChange={handleToolChange}
            canUndo={canPerformUndo}
            canRedo={canPerformRedo}
            onUndo={handleUndo}
            onRedo={handleRedo}
          />
        </div>

        <div className="rounded-xl border bg-card p-3 lg:hidden">
          <p className="mb-2 text-sm font-medium">Annotation target</p>

          <AnnotationTargetSelector
            activeTarget={activeTarget}
            onTargetChange={setActiveTarget}
            hasMembrane={membrane !== null}
            perforationCount={perforations.length}
            layout="horizontal"
          />
        </div>

        <div className="min-w-0 lg:sticky lg:top-18 lg:self-start [html:fullscreen_&]:lg:top-4">
          <AnnotationCanvas
            examinationImage={image}
            imageEnhancement={displayedImageEnhancement}
            activeTool={activeTool}
            activeTarget={activeTarget}
            annotations={annotations}
            annotationPreview={isPreview ? (activePreview?.annotation ?? null) : null}
            annotationInput={annotationInput}
            selectedAnnotationId={selectedAnnotationId}
            hiddenAnnotationIds={hiddenAnnotationIds}
            draftHistoryRef={draftHistoryRef}
            onDraftHistoryChange={setDraftHistory}
            onAnnotationComplete={addAnnotation}
            onAnnotationUpdate={updateAnnotation}
            onAnnotationPreviewChange={setAnnotationPreview}
            onAnnotationSelect={handleAnnotationSelect}
            onAnnotationDeselect={clearSelection}
            onViewportNavigationChange={setIsViewportNavigating}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="shrink-0">
            <MeasurementSummary
              measurement={displayedMeasurement}
              isInteractionActive={isDrawingActive}
              isPreview={isPreview}
            />
          </div>

          <div className="grid min-w-0 grid-cols-1 items-start gap-3 md:grid-cols-2 lg:flex lg:flex-col lg:items-stretch">
            <div className="min-w-0 md:col-span-2">
              <ImageEnhancementPanel
                settings={imageEnhancement}
                isEnhanced={isImageEnhanced}
                isShowingOriginal={isShowingOriginal}
                onAdjustmentChange={handleImageEnhancementChange}
                onGrayscaleChange={handleGrayscaleChange}
                onToggleOriginal={handleToggleOriginalImage}
                onReset={handleResetImageEnhancement}
              />
            </div>

            <AnnotationPanel
              activeTarget={activeTarget}
              onTargetChange={setActiveTarget}
              hasMembrane={membrane !== null}
              perforationCount={perforations.length}
              annotations={annotations}
              selectedAnnotationId={selectedAnnotationId}
              hiddenAnnotationIds={hiddenAnnotationIds}
              onAnnotationSelect={handleAnnotationSelect}
              onAnnotationDeselect={clearSelection}
              onAnnotationToggleVisibility={handleToggleVisibility}
              onAnnotationDelete={handleDeleteAnnotation}
              onAnnotationsClear={handleClearAnnotations}
            />

            <MeasurementPanel
              measurement={displayedMeasurement}
              annotations={displayedAnnotations}
              isInteractionActive={isDrawingActive}
              isPreview={isPreview}
              onAnnotationSelect={handleMeasurementAnnotationSelect}
            />
          </div>
        </div>
      </div>

      <AnnotationConfirmationDialog
        open={isConfirmationOpen}
        title={confirmationContent?.title ?? ''}
        description={confirmationContent?.description ?? ''}
        confirmLabel={confirmationContent?.confirmLabel ?? ''}
        variant={confirmationContent?.variant}
        onCancel={handleConfirmationCancel}
        onConfirm={handleConfirmationConfirm}
        onCloseComplete={handleConfirmationCloseComplete}
      />
    </ExaminationStepLayout>
  )
}

function getEarMeasurementLabel(measurement: MeasurementResult): string {
  switch (measurement.status) {
    case 'ready':
      return formatPercentage(measurement.data.perforationPercentage)
    case 'invalid':
      return 'Correction required'
    case 'awaiting-membrane':
      return 'Awaiting membrane annotation'
    case 'awaiting-perforation':
      return 'Awaiting perforation annotation'
  }
}
