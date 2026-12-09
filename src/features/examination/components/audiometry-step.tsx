import { ArrowLeft, ArrowRight } from 'lucide-react'

import { Button } from '@/components/ui/button'

import { AudiometryForm } from '@/features/audiometry/components/audiometry-form'
import {
  normalizeAudiometryInformation,
  validateAudiometryInformation,
} from '@/features/audiometry/utils/audiometry'

import type { AudiometryInformation } from '@/features/audiometry/types/audiometry'

import { ExaminationProgress } from './examination-progress'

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
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6">
      <header className="space-y-1">
        <h1
          tabIndex={-1}
          data-page-heading
          className="text-2xl font-semibold tracking-tight focus:outline-none"
        >
          Audiometry examination
        </h1>

        <p className="text-sm text-muted-foreground">
          Record the audiometry findings determined by the examiner.
        </p>
      </header>

      <div className="mx-auto w-full max-w-xl">
        <ExaminationProgress currentStep="audiometry" />
      </div>

      <AudiometryForm information={information} onChange={onInformationChange} />

      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft data-icon="inline-start" aria-hidden="true" />
          Back
        </Button>

        <Button disabled={!isValid} onClick={handleNext}>
          {isNotRecorded ? 'Skip audiometry' : 'Next'}
          <ArrowRight data-icon="inline-end" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}
