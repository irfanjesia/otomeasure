import { ArrowLeft, ArrowRight } from 'lucide-react'

import { Button } from '@/components/ui/button'

import { AudiometryForm } from '@/features/audiometry/components/audiometry-form'
import {
  normalizeAudiometryInformation,
  validateAudiometryInformation,
} from '@/features/audiometry/utils/audiometry'

import type { AudiometryInformation } from '@/features/audiometry/types/audiometry'

import { ExaminationStepLayout } from './examination-step-layout'
import { ExaminationStepNavigation } from './examination-step-navigation'

interface AudiometryStepProps {
  information: AudiometryInformation
  onInformationChange: (information: AudiometryInformation) => void
  onBack: () => void
  onNext: () => void
}

export function AudiometryStep({
  information,
  onInformationChange,
  onBack,
  onNext,
}: AudiometryStepProps) {
  const errors = validateAudiometryInformation(information)
  const isValid = Object.keys(errors).length === 0

  const isNotRecorded = information.status === 'not-recorded' && information.notes.trim() === ''

  function handleNext() {
    if (!isValid) return

    onInformationChange(normalizeAudiometryInformation(information))

    onNext()
  }

  return (
    <ExaminationStepLayout
      currentStep="audiometry"
      title="Audiometry examination"
      description="Record the audiometry findings determined by the examiner."
      className="max-w-3xl"
      navigation={
        <ExaminationStepNavigation
          backAction={
            <Button variant="outline" onClick={onBack}>
              <ArrowLeft data-icon="inline-start" aria-hidden="true" />
              Back
            </Button>
          }
          primaryAction={
            <Button disabled={!isValid} onClick={handleNext}>
              {isNotRecorded ? 'Skip audiometry' : 'Next'}
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Button>
          }
        />
      }
    >
      <AudiometryForm information={information} onChange={onInformationChange} />
    </ExaminationStepLayout>
  )
}
