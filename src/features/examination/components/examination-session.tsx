import { lazy, Suspense, useState } from 'react'

import { AppLayout } from '@/components/layout/app-layout'

import { useAnnotations } from '@/features/annotation/hooks/use-annotations'
import { useMeasurement } from '@/features/annotation/hooks/use-measurement'
import { createImageEnhancementSettings } from '@/features/annotation/utils/image-enhancement'
import { createAnnotationInputSettings } from '@/features/annotation/utils/input'
import { createAudiometryInformation } from '@/features/audiometry/utils/audiometry'

import { createExaminationInformation } from '../utils/examination-information'

import type { ExaminationStep, ReadyExamination } from '../types/examination'

import { ExaminationStepContent } from './examination-step-content'
import { ExaminationStepLoading } from './examination-step-loading'

const AnnotationWorkspace = lazy(() =>
  import('@/features/annotation/components/annotation-workspace').then((module) => ({
    default: module.AnnotationWorkspace,
  })),
)

const AudiometryStep = lazy(() =>
  import('./audiometry-step').then((module) => ({
    default: module.AudiometryStep,
  })),
)

interface ExaminationSessionProps {
  examination: ReadyExamination
  onBack: () => void
}

const ExaminationSummary = lazy(() =>
  import('./examination-summary').then((module) => ({
    default: module.ExaminationSummary,
  })),
)

type SessionStep = Exclude<ExaminationStep, 'setup'>

export function ExaminationSession({ examination, onBack }: ExaminationSessionProps) {
  const [currentStep, setCurrentStep] = useState<SessionStep>('otoscopy')
  const [information, setInformation] = useState(createExaminationInformation)
  const [audiometry, setAudiometry] = useState(createAudiometryInformation)
  const [hiddenAnnotationIds, setHiddenAnnotationIds] = useState<Set<string>>(() => new Set())
  const [imageEnhancement, setImageEnhancement] = useState(createImageEnhancementSettings)
  const [annotationInput, setAnnotationInput] = useState(createAnnotationInputSettings)

  const annotationState = useAnnotations()
  const measurement = useMeasurement(
    annotationState.annotations,
    examination.image.width,
    examination.image.height,
  )

  return (
    <AppLayout workspaceMode={currentStep === 'otoscopy'}>
      <Suspense fallback={<ExaminationStepLoading step={currentStep} />}>
        <ExaminationStepContent key={currentStep}>
          {currentStep === 'otoscopy' && (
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
        </ExaminationStepContent>
      </Suspense>
    </AppLayout>
  )
}
