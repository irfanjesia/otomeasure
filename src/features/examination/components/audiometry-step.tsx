import { ArrowLeft, ArrowRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

import { ExaminationProgress } from './examination-progress'

interface AudiometryStepProps {
  onBack: () => void
  onNext: () => void
}

export function AudiometryStep({ onBack, onNext }: AudiometryStepProps) {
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

      <Card>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Audiometry findings will be available in a future update.
          </p>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft data-icon="inline-start" aria-hidden="true" />
          Back
        </Button>

        <Button onClick={onNext}>
          Skip audiometry
          <ArrowRight data-icon="inline-end" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}
