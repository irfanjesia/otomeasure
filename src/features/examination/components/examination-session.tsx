import { lazy, Suspense, useEffect, useRef, useState } from 'react'

import { AppLayout } from '@/components/layout/app-layout'

import { useAnnotations } from '@/features/annotation/hooks/use-annotations'
import { useMeasurement } from '@/features/annotation/hooks/use-measurement'
import { createImageEnhancementSettings } from '@/features/annotation/utils/image-enhancement'
import { createAnnotationInputSettings } from '@/features/annotation/utils/input'
import { createAudiometryInformation } from '@/features/audiometry/utils/audiometry'

import { createExaminationInformation } from '../utils/examination-information'

import type { ExaminationStep, ReadyExamination } from '../types/examination'

import { AudiometryStep } from './audiometry-step'
import { ExaminationSummary } from './examination-summary'

const AnnotationWorkspace = lazy(() =>
  import('@/features/annotation/components/annotation-workspace').then((module) => ({
    default: module.AnnotationWorkspace,
  })),
)

interface ExaminationSessionProps {
  examination: ReadyExamination
  onBack: () => void
}

type SessionStep = Exclude<ExaminationStep, 'setup'>

export function ExaminationSession({ examination, onBack }: ExaminationSessionProps) {
  const [currentStep, setCurrentStep] = useState<SessionStep>('otoscopy')
  const [information, setInformation] = useState(createExaminationInformation)
  const [audiometry, setAudiometry] = useState(createAudiometryInformation)
  const [hiddenAnnotationIds, setHiddenAnnotationIds] = useState<Set<string>>(() => new Set())
  const [imageEnhancement, setImageEnhancement] = useState(createImageEnhancementSettings)
  const [annotationInput, setAnnotationInput] = useState(createAnnotationInputSettings)

  const sessionRef = useRef<HTMLDivElement>(null)

  const annotationState = useAnnotations()
  const measurement = useMeasurement(
    annotationState.annotations,
    examination.image.width,
    examination.image.height,
  )

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })

    sessionRef.current
      ?.querySelector<HTMLElement>('[data-page-heading]')
      ?.focus({ preventScroll: true })
  }, [currentStep])

  return (
    <AppLayout workspaceMode={currentStep === 'otoscopy'}>
      <div ref={sessionRef} className="flex min-h-0 min-w-0 flex-1 flex-col">
        {currentStep === 'otoscopy' && (
          <Suspense
            fallback={
              <div
                role="status"
                className="flex min-h-64 flex-1 items-center justify-center px-4 text-sm text-muted-foreground"
              >
                Loading examination workspace...
              </div>
            }
          >
            <AnnotationWorkspace
              examination={examination}
              annotationState={annotationState}
              measurement={measurement}
              hiddenAnnotationIds={hiddenAnnotationIds}
              setHiddenAnnotationIds={setHiddenAnnotationIds}
              imageEnhancement={imageEnhancement}
              setImageEnhancement={setImageEnhancement}
              annotationInput={annotationInput}
              setAnnotationInput={setAnnotationInput}
              onBack={onBack}
              onNext={() => setCurrentStep('audiometry')}
            />
          </Suspense>
        )}

        {currentStep === 'audiometry' && (
          <AudiometryStep
            earSide={examination.earSide}
            information={audiometry}
            onInformationChange={setAudiometry}
            onBack={() => setCurrentStep('otoscopy')}
            onNext={() => setCurrentStep('summary')}
          />
        )}

        {currentStep === 'summary' && (
          <ExaminationSummary
            examination={examination}
            information={information}
            audiometry={audiometry}
            annotations={annotationState.annotations}
            measurement={measurement}
            onInformationChange={setInformation}
            onBack={() => setCurrentStep('audiometry')}
            onEditOtoscopy={() => setCurrentStep('otoscopy')}
            onEditAudiometry={() => setCurrentStep('audiometry')}
          />
        )}
      </div>
    </AppLayout>
  )
}
