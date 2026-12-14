import { lazy, Suspense, useState } from 'react'
import type { SetStateAction } from 'react'
import { useStore } from 'zustand'

import { AppLayout } from '@/components/layout/app-layout'
import { Button } from '@/components/ui/button'

import { useAnnotations } from '@/features/annotation/hooks/use-annotations'
import { useMeasurement } from '@/features/annotation/hooks/use-measurement'
import { createImageEnhancementSettings } from '@/features/annotation/utils/image-enhancement'
import { createAnnotationInputSettings } from '@/features/annotation/utils/input'

import type { ImageEnhancementSettings } from '@/features/annotation/types/image-enhancement'

import { createExaminationStore } from '../stores/examination-store'
import { createExaminationSummaryData } from '../utils/examination-summary'

import type {
  EarSide,
  ExaminationStep,
  ReadyExamination,
  ReadyExaminationSetup,
} from '../types/examination'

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
  examination: ReadyExaminationSetup
  onBack: () => void
}

const ExaminationSummary = lazy(() =>
  import('./examination-summary').then((module) => ({
    default: module.ExaminationSummary,
  })),
)

const BilateralExaminationSummary = lazy(() =>
  import('./bilateral-examination-summary').then((module) => ({
    default: module.BilateralExaminationSummary,
  })),
)

type SessionStep = Exclude<ExaminationStep, 'setup'>

export function ExaminationSession({ examination, onBack }: ExaminationSessionProps) {
  const [currentStep, setCurrentStep] = useState<SessionStep>('otoscopy')
  const [store] = useState(() => {
    const sessionStore = createExaminationStore()
    sessionStore.getState().startExamination(examination)
    return sessionStore
  })
  const [hiddenAnnotationIdsByEar, setHiddenAnnotationIdsByEar] = useState<
    Record<EarSide, Set<string>>
  >(() => ({ left: new Set(), right: new Set() }))
  const [imageEnhancementByEar, setImageEnhancementByEar] = useState(() => ({
    left: createImageEnhancementSettings(),
    right: createImageEnhancementSettings(),
  }))
  const [annotationInput, setAnnotationInput] = useState(createAnnotationInputSettings)

  const information = useStore(store, (state) => state.examination.information)
  const audiometry = useStore(store, (state) => state.examination.audiometry)
  const setInformation = useStore(store, (state) => state.setInformation)
  const setAudiometry = useStore(store, (state) => state.setAudiometry)
  const examinationSide = useStore(store, (state) => state.examinationSide)
  const activeEar = useStore(store, (state) => state.activeEar)
  const setActiveEar = useStore(store, (state) => state.setActiveEar)
  const image = useStore(store, (state) => state.examination.ears[activeEar].image)
  const history = useStore(store, (state) => state.annotationHistories[activeEar])
  const dispatchAnnotation = useStore(store, (state) => state.dispatchAnnotation)
  const annotationState = useAnnotations(history, (action) => dispatchAnnotation(activeEar, action))
  const leftEar = useStore(store, (state) => state.examination.ears.left)
  const rightEar = useStore(store, (state) => state.examination.ears.right)
  const leftMeasurement = useMeasurement(
    leftEar.annotations,
    leftEar.image?.width ?? 0,
    leftEar.image?.height ?? 0,
  )
  const rightMeasurement = useMeasurement(
    rightEar.annotations,
    rightEar.image?.width ?? 0,
    rightEar.image?.height ?? 0,
  )
  const measurements = { left: leftMeasurement, right: rightMeasurement }
  const measurement = measurements[activeEar]

  function setHiddenAnnotationIds(action: SetStateAction<Set<string>>) {
    setHiddenAnnotationIdsByEar((previous) => ({
      ...previous,
      [activeEar]: typeof action === 'function' ? action(previous[activeEar]) : action,
    }))
  }

  function setImageEnhancement(action: SetStateAction<ImageEnhancementSettings>) {
    setImageEnhancementByEar((previous) => ({
      ...previous,
      [activeEar]: typeof action === 'function' ? action(previous[activeEar]) : action,
    }))
  }

  if (!image) {
    return (
      <AppLayout>
        <div className="mx-auto flex flex-col items-center gap-3 p-6 text-center">
          <p role="alert">No image is available for the active ear.</p>
          <Button onClick={onBack}>Return to setup</Button>
        </div>
      </AppLayout>
    )
  }

  const activeExamination: ReadyExamination = { earSide: activeEar, image }
  const bilateralSummary =
    currentStep === 'summary' && examinationSide === 'bilateral'
      ? createExaminationSummaryData(
          { information, audiometry, ears: { left: leftEar, right: rightEar } },
          'bilateral',
        )
      : null

  return (
    <AppLayout workspaceMode={currentStep === 'otoscopy'}>
      <Suspense fallback={<ExaminationStepLoading step={currentStep} />}>
        <ExaminationStepContent key={currentStep}>
          {currentStep === 'otoscopy' && (
            <AnnotationWorkspace
              key={activeEar}
              examination={activeExamination}
              onEarChange={examinationSide === 'bilateral' ? setActiveEar : undefined}
              earMeasurements={examinationSide === 'bilateral' ? measurements : undefined}
              annotationState={annotationState}
              measurement={measurement}
              hiddenAnnotationIds={hiddenAnnotationIdsByEar[activeEar]}
              setHiddenAnnotationIds={setHiddenAnnotationIds}
              imageEnhancement={imageEnhancementByEar[activeEar]}
              setImageEnhancement={setImageEnhancement}
              annotationInput={annotationInput}
              setAnnotationInput={setAnnotationInput}
              onBack={onBack}
              onNext={() => {
                const canContinue =
                  examinationSide === 'bilateral'
                    ? leftMeasurement.status === 'ready' && rightMeasurement.status === 'ready'
                    : measurement.status === 'ready'

                if (canContinue) setCurrentStep('audiometry')
              }}
            />
          )}

          {currentStep === 'audiometry' && (
            <AudiometryStep
              earSide={examinationSide ?? activeEar}
              canContinue={examinationSide !== 'bilateral'}
              information={audiometry}
              onInformationChange={setAudiometry}
              onBack={() => setCurrentStep('otoscopy')}
              onNext={() => {
                if (examinationSide !== 'bilateral') setCurrentStep('summary')
              }}
            />
          )}

          {currentStep === 'summary' && examinationSide !== 'bilateral' && (
            <ExaminationSummary
              examination={activeExamination}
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

          {currentStep === 'summary' &&
            examinationSide === 'bilateral' &&
            (bilateralSummary ? (
              <BilateralExaminationSummary
                data={bilateralSummary}
                onInformationChange={setInformation}
                onBack={() => setCurrentStep('audiometry')}
                onEditOtoscopy={(ear) => {
                  setActiveEar(ear)
                  setCurrentStep('otoscopy')
                }}
                onEditAudiometry={() => setCurrentStep('audiometry')}
              />
            ) : (
              <div className="mx-auto flex flex-col items-center gap-3 p-6 text-center">
                <p role="alert">Both ear images are required to display the bilateral summary.</p>
                <Button onClick={() => setCurrentStep('otoscopy')}>Return to otoscopy</Button>
              </div>
            ))}
        </ExaminationStepContent>
      </Suspense>
    </AppLayout>
  )
}
