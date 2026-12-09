import { useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

import type { ExaminationData, ReadyExamination } from '../types/examination'

import { EarSideSelector } from './ear-side-selector'
import { ExaminationGuide } from './examination-guide'
import { ExaminationProgress } from './examination-progress'
import { ImageUploadZone } from './image-upload-zone'

interface ExaminationSetupProps {
  examination: ExaminationData
  onChange: Dispatch<SetStateAction<ExaminationData>>
  onStart: (examination: ReadyExamination) => void
}

export function ExaminationSetup({ examination, onChange, onStart }: ExaminationSetupProps) {
  const { earSide, image } = examination

  const [isImageLoading, setIsImageLoading] = useState(false)

  const isReady = earSide !== null && image !== null && !isImageLoading

  function handleStartExamination() {
    if (!earSide || !image || isImageLoading) return

    onStart({
      earSide,
      image,
    })
  }
  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
      <header className="space-y-2">
        <h1
          tabIndex={-1}
          data-page-heading
          className="text-2xl font-semibold tracking-tight focus:outline-none sm:text-3xl"
        >
          New examination
        </h1>

        <p className="text-sm text-muted-foreground sm:text-base">
          Upload an otoscopic image to begin measuring tympanic membrane perforation.
        </p>
      </header>

      <div className="mx-auto w-full max-w-xl">
        <ExaminationProgress currentStep="setup" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Examination details</CardTitle>

          <p className="text-sm text-muted-foreground">
            Select the examination side and provide an otoscopic image.
          </p>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid min-w-0 gap-4 md:grid-cols-[240px_minmax(0,1fr)] md:grid-rows-[auto_1fr]">
            <div className="min-w-0 md:col-start-1 md:row-start-1">
              <EarSideSelector
                value={earSide}
                onChange={(value) =>
                  onChange((previous) => ({
                    ...previous,
                    earSide: value,
                  }))
                }
              />
            </div>

            <Separator className="md:hidden" />

            <div className="min-w-0 md:col-start-2 md:row-span-2 md:row-start-1">
              <ImageUploadZone
                image={image}
                isLoading={isImageLoading}
                onLoadingChange={setIsImageLoading}
                onChange={(value) =>
                  onChange((previous) => ({
                    ...previous,
                    image: value,
                  }))
                }
              />
            </div>

            {isReady && (
              <div role="status" className="flex items-start gap-2 md:col-start-1 md:row-start-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />

                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-medium text-success">Examination ready</p>

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {earSide === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'}
                    {' · Image loaded'}
                  </p>
                </div>
              </div>
            )}
          </div>

          <Separator />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
              {isImageLoading ? 'Processing image...' : 'Start examination'}
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <ExaminationGuide />
    </div>
  )
}
