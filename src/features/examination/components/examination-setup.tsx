import { useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

import type { ExaminationData, ReadyExamination } from '../types/examination'

import { EarSideSelector } from './ear-side-selector'
import { ExaminationGuide } from './examination-guide'
import { ExaminationStepLayout } from './examination-step-layout'
import { ExaminationStepNavigation } from './examination-step-navigation'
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
    <ExaminationStepLayout
      currentStep="setup"
      title="New examination"
      description="Upload an otoscopic image to begin measuring tympanic membrane perforation."
      className="max-w-5xl"
      navigation={
        <ExaminationStepNavigation
          primaryAction={
            <Button disabled={!isReady} onClick={handleStartExamination}>
              {isImageLoading ? 'Processing image...' : 'Start examination'}
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Button>
          }
        />
      }
    >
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

          <div className="flex items-start gap-2">
            <ShieldCheck className="size-4 shrink-0 text-success" aria-hidden="true" />

            <p className="text-xs leading-relaxed text-muted-foreground">
              Images are processed locally on your device and are not uploaded to a server.
            </p>
          </div>
        </CardContent>
      </Card>

      <ExaminationGuide />
    </ExaminationStepLayout>
  )
}
