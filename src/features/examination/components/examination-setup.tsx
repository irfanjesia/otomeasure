import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

import type { ExaminationData, ReadyExamination } from '../types/examination'

import { EarSideSelector } from './ear-side-selector'
import { ExaminationGuide } from './examination-guide'
import { ImageUploadZone } from './image-upload-zone'

interface ExaminationSetupProps {
  examination: ExaminationData
  onChange: (examination: ExaminationData) => void
  onStart: (examination: ReadyExamination) => void
}

export function ExaminationSetup({ examination, onChange, onStart }: ExaminationSetupProps) {
  const { earSide, image } = examination

  const isReady = earSide !== null && image !== null

  function handleStartExamination() {
    if (!earSide || !image) return

    onStart({
      earSide,
      image,
    })
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">New examination</h1>

        <p className="text-sm text-muted-foreground sm:text-base">
          Upload an otoscopic image to begin measuring tympanic membrane perforation.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Examination details</CardTitle>

          <p className="text-sm text-muted-foreground">
            Select the examination side and provide an otoscopic image.
          </p>
        </CardHeader>

        <CardContent className="space-y-6">
          <EarSideSelector
            value={earSide}
            onChange={(value) =>
              onChange({
                ...examination,
                earSide: value,
              })
            }
          />

          <Separator />

          <ImageUploadZone
            image={image}
            onChange={(value) =>
              onChange({
                ...examination,
                image: value,
              })
            }
          />

          {isReady && (
            <div
              role="status"
              className="flex items-center gap-3 rounded-lg border border-success/20 bg-success/5 p-4"
            >
              <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden="true" />

              <div className="space-y-1">
                <p className="text-sm font-medium text-success">Examination ready</p>

                <p className="text-xs text-muted-foreground">
                  {earSide === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'}
                  {' · Image successfully loaded'}
                </p>
              </div>
            </div>
          )}

          <Separator />

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2">
              <ShieldCheck className="size-4 shrink-0 text-success" aria-hidden="true" />

              <p className="text-xs leading-relaxed text-muted-foreground">
                Images are processed locally on your device and are not uploaded to a server.
              </p>
            </div>

            <Button
              size="lg"
              className="w-full shrink-0 sm:w-auto"
              disabled={!isReady}
              onClick={handleStartExamination}
            >
              Start examination
              <ArrowRight data-icon="inline-end" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <ExaminationGuide />
    </div>
  )
}
