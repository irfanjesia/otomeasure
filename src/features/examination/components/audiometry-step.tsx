import { ArrowLeft, ArrowRight } from 'lucide-react'

import { Button } from '@/components/ui/button'

import { AudiometryForm } from '@/features/audiometry/components/audiometry-form'
import {
  normalizeAudiometryInformation,
  validateAudiometryInformation,
} from '@/features/audiometry/utils/audiometry'

import type { AudiometryInformation } from '@/features/audiometry/types/audiometry'

import type { ExaminationSide } from '../types/examination'

import { ExaminationStepLayout } from './examination-step-layout'
import { ExaminationStepNavigation } from './examination-step-navigation'

interface AudiometryStepProps {
  earSide: ExaminationSide
  canContinue?: boolean
  information: AudiometryInformation
  onInformationChange: (information: AudiometryInformation) => void
  onBack: () => void
  onNext: () => void
}

export function AudiometryStep({
  earSide,
  canContinue = true,
  information,
  onInformationChange,
  onBack,
  onNext,
}: AudiometryStepProps) {
  const errors = validateAudiometryInformation(information, earSide)
  const isValid = Object.keys(errors).length === 0

  const isNotRecorded = information.status === 'not-recorded' && information.notes.trim() === ''

  function handleNext() {
    if (!isValid || !canContinue) return

    onInformationChange(normalizeAudiometryInformation(information, earSide))

    onNext()
  }

  return (
    <ExaminationStepLayout
      currentStep="audiometry"
      title="Audiometry examination"
      description={
        earSide === 'bilateral'
          ? 'Record available audiometry findings for either or both ears as determined by the examiner.'
          : `Record audiometry findings for the ${earSide} ear as determined by the examiner.`
      }
      navigation={
        <ExaminationStepNavigation
          backAction={
            <Button variant="outline" onClick={onBack}>
              <ArrowLeft data-icon="inline-start" aria-hidden="true" />
              Back
            </Button>
          }
          primaryAction={
            <Button disabled={!isValid || !canContinue} onClick={handleNext}>
              {isNotRecorded ? 'Skip audiometry' : 'Next'}
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Button>
          }
        />
      }
    >
      <AudiometryForm earSide={earSide} information={information} onChange={onInformationChange} />

      {!canContinue && (
        <p role="status" className="text-sm text-muted-foreground">
          Complete the required otoscopy measurements before continuing to the summary.
        </p>
      )}
    </ExaminationStepLayout>
  )
}
