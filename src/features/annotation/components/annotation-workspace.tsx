import { useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { ReadyExamination } from '@/features/examination/types/examination'

import { DEFAULT_ANNOTATION_TARGET, DEFAULT_DRAWING_TOOL } from '../constants/annotation'

import { useAnnotations } from '../hooks/use-annotations'
import { useAnnotationHistoryShortcuts } from '../hooks/use-annotation-history-shortcuts'
import { useAnnotationSelection } from '../hooks/use-annotation-selection'
import { useAnnotationShortcuts } from '../hooks/use-annotation-shortcuts'

import type {
  AnnotationTarget,
  DraftHistoryActions,
  DraftHistoryState,
  DrawingTool,
} from '../types/annotation'

import { AnnotationCanvas } from './annotation-canvas'
import { AnnotationPanel } from './annotation-panel'
import { AnnotationToolbar } from './annotation-toolbar'
import { MeasurementPanel } from './measurement-panel'

interface AnnotationWorkspaceProps {
  examination: ReadyExamination
  onBack: () => void
}

export function AnnotationWorkspace({ examination, onBack }: AnnotationWorkspaceProps) {
  const { earSide, image } = examination

  const [activeTool, setActiveTool] = useState<DrawingTool>(DEFAULT_DRAWING_TOOL)

  const [activeTarget, setActiveTarget] = useState<AnnotationTarget>(DEFAULT_ANNOTATION_TARGET)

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
  } = useAnnotations()

  const draftHistoryRef = useRef<DraftHistoryActions>(null)

  const [draftHistory, setDraftHistory] = useState<DraftHistoryState>({
    isActive: false,
    canUndo: false,
    canRedo: false,
  })

  const canPerformUndo = draftHistory.isActive ? draftHistory.canUndo : canUndo

  const canPerformRedo = draftHistory.isActive ? draftHistory.canRedo : canRedo

  const [hiddenAnnotationIds, setHiddenAnnotationIds] = useState<Set<string>>(() => new Set())

  const { selectedAnnotationId, selectAnnotation, clearSelection } =
    useAnnotationSelection(annotations)

  function handleAnnotationSelect(id: string) {
    if (hiddenAnnotationIds.has(id)) return

    selectAnnotation(id)
    setActiveTool('select')
  }

  function handleToolChange(tool: DrawingTool) {
    setActiveTool(tool)

    if (tool === 'freehand' || tool === 'polygon' || tool === 'ellipse') {
      clearSelection()
    }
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

  function handleDeleteAnnotation(id: string) {
    const annotation = annotations.find((item) => item.id === id)

    if (!annotation) return

    if (annotation.target === 'membrane') {
      const message =
        perforations.length > 0
          ? `Deleting the tympanic membrane will also delete ${perforations.length} ${
              perforations.length === 1 ? 'perforation' : 'perforations'
            }. Continue?`
          : 'Delete the tympanic membrane annotation?'

      if (!window.confirm(message)) return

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

  function handleClearAnnotations() {
    if (annotations.length === 0) return

    if (!window.confirm('Clear all annotations from this examination?')) {
      return
    }

    clearSelection()
    setHiddenAnnotationIds(new Set())
    setActiveTool('select')
    setActiveTarget('membrane')

    clearAnnotations()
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

  function handleBack() {
    const hasAnnotationHistory =
      annotations.length > 0 || canUndo || canRedo || draftHistory.isActive

    if (
      hasAnnotationHistory &&
      !window.confirm(
        'Returning to examination setup will discard your annotations and history. Continue?',
      )
    ) {
      return
    }

    onBack()
  }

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

  return (
    <div className="mx-auto flex w-full max-w-screen-2xl flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 xl:min-h-0 xl:flex-1 xl:py-4">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={handleBack}
            aria-label="Back to examination setup"
          >
            <ArrowLeft />
          </Button>

          <div className="min-w-0 space-y-1">
            <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
              Examination workspace
            </h1>

            <p className="truncate text-sm text-muted-foreground">{image.file.name}</p>
          </div>
        </div>

        <div className="rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm font-medium text-primary">
          {earSide === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'}
        </div>
      </header>

      <div className="grid min-h-0 min-w-0 grid-cols-1 items-start gap-4 xl:flex-1 xl:grid-cols-[auto_minmax(0,1fr)_300px] xl:grid-rows-[minmax(0,1fr)]">
        <AnnotationToolbar
          activeTool={activeTool}
          onToolChange={handleToolChange}
          canUndo={canPerformUndo}
          canRedo={canPerformRedo}
          onUndo={handleUndo}
          onRedo={handleRedo}
        />

        <div className="min-h-0 min-w-0 xl:h-full">
          <AnnotationCanvas
            examinationImage={image}
            activeTool={activeTool}
            activeTarget={activeTarget}
            annotations={annotations}
            selectedAnnotationId={selectedAnnotationId}
            hiddenAnnotationIds={hiddenAnnotationIds}
            draftHistoryRef={draftHistoryRef}
            onDraftHistoryChange={setDraftHistory}
            onAnnotationComplete={addAnnotation}
            onAnnotationUpdate={updateAnnotation}
            onAnnotationSelect={handleAnnotationSelect}
            onAnnotationDeselect={clearSelection}
          />
        </div>

        <div className="grid min-h-0 min-w-0 grid-cols-1 items-start gap-4 md:grid-cols-2 xl:flex xl:h-full xl:scrollbar-thin xl:flex-col xl:items-stretch xl:overflow-y-auto xl:pr-1 xl:*:shrink-0">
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

          <MeasurementPanel />
        </div>
      </div>
    </div>
  )
}
