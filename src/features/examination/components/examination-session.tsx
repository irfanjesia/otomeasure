import { useEffect, useRef, useState } from 'react'

import { AppLayout } from '@/components/layout/app-layout'

import { AnnotationWorkspace } from '@/features/annotation/components/annotation-workspace'
import { useAnnotations } from '@/features/annotation/hooks/use-annotations'
import { useMeasurement } from '@/features/annotation/hooks/use-measurement'
import { createAudiometryInformation } from '@/features/audiometry/utils/audiometry'

import { createExaminationInformation } from '../utils/examination-information'

import type { ExaminationStep, ReadyExamination } from '../types/examination'

import { AudiometryStep } from './audiometry-step'
import { ExaminationSummary } from './examination-summary'

interface ExaminationSessionProps {
  examination: ReadyExamination
  onBack: () => void
}

type SessionStep = Exclude<ExaminationStep, 'setup'>

export function ExaminationSession({ examination, onBack }: ExaminationSessionProps) {
  const [currentStep, setCurrentStep] = useState<SessionStep>('otoscopy')

  const [information, setInformation] = useState(createExaminationInformation)

  const [audiometry, setAudiometry] = useState(createAudiometryInformation)

  const annotationState = useAnnotations()

  const measurement = useMeasurement(
    annotationState.annotations,
    examination.image.width,
    examination.image.height,
  )

  const [hiddenAnnotationIds, setHiddenAnnotationIds] = useState<Set<string>>(() => new Set())

  const sessionRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    sessionRef.current?.querySelector<HTMLElement>('[data-page-heading]')?.focus()
  }, [currentStep])

  return (
    <AppLayout workspaceMode={currentStep === 'otoscopy'}>
      <div ref={sessionRef} className="flex min-h-0 min-w-0 flex-1 flex-col">
        {currentStep === 'otoscopy' && (
          <AnnotationWorkspace
            examination={examination}
            annotationState={annotationState}
            measurement={measurement}
            hiddenAnnotationIds={hiddenAnnotationIds}
            setHiddenAnnotationIds={setHiddenAnnotationIds}
            onBack={onBack}
            onNext={() => setCurrentStep('audiometry')}
          />
        )}

        {currentStep === 'audiometry' && (
          <AudiometryStep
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
