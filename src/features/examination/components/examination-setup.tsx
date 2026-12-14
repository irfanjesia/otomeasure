import { useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

import {
  getReadyExaminationSetup,
  getStartableExaminationSetup,
  updateSetupImage,
  updateSetupLoading,
} from '../utils/examination-setup'

import type { EarSide, ReadyExamination } from '../types/examination'
import type { ExaminationSetupData } from '../utils/examination-setup'

import { EarSideSelector } from './ear-side-selector'
import { ExaminationGuide } from './examination-guide'
import { ExaminationStepLayout } from './examination-step-layout'
import { ExaminationStepNavigation } from './examination-step-navigation'
import { ImageUploadZone } from './image-upload-zone'

interface ExaminationSetupProps {
  examination: ExaminationSetupData
  onChange: Dispatch<SetStateAction<ExaminationSetupData>>
  onStart: (examination: ReadyExamination) => void
}

export function ExaminationSetup({ examination, onChange, onStart }: ExaminationSetupProps) {
  const { earSide, images, loading } = examination

  const [pasteEar, setPasteEar] = useState<EarSide>('left')

  const isBilateral = earSide === 'bilateral'
  const isImageLoading = loading.left || loading.right
  const ready = getReadyExaminationSetup(examination)
  const isReady = ready !== null && !isImageLoading
  const startable = getStartableExaminationSetup(examination)

  function handleStartExamination() {
    if (!startable) return

    onStart(startable)
  }

  return (
    <ExaminationStepLayout
      currentStep="setup"
      title="New examination"
      description="Upload otoscopic images to begin measuring tympanic membrane perforation."
      navigation={
        <ExaminationStepNavigation
          primaryAction={
            <Button disabled={!startable} onClick={handleStartExamination}>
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
            Select the examination side and provide otoscopic images.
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
              {isBilateral && (
                <fieldset className="mb-3 space-y-2">
                  <legend className="text-sm font-medium">Clipboard destination</legend>
                  <div className="flex flex-wrap gap-3">
                    {(['left', 'right'] as const).map((side) => (
                      <label key={side} className="flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          name="clipboard-ear"
                          checked={pasteEar === side}
                          onChange={() => setPasteEar(side)}
                        />
                        {side === 'left' ? 'Left ear' : 'Right ear'}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              <div className="grid min-w-0 gap-4 xl:grid-cols-2">
                {(['left', 'right'] as const).map((side) => (
                  <div
                    key={side}
                    hidden={!isBilateral && earSide !== side}
                    className={isBilateral ? 'min-w-0' : 'min-w-0 xl:col-span-2'}
                  >
                    <ImageUploadZone
                      label={side === 'left' ? 'Left ear image (AS)' : 'Right ear image (AD)'}
                      pasteEnabled={isBilateral ? pasteEar === side : earSide === side}
                      image={images[side]}
                      isLoading={loading[side]}
                      onLoadingChange={(value) =>
                        onChange((previous) => updateSetupLoading(previous, side, value))
                      }
                      onChange={(value) =>
                        onChange((previous) => updateSetupImage(previous, side, value))
                      }
                    />
                  </div>
                ))}
              </div>

              {isBilateral && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Both images are required. Starting a bilateral examination will be enabled when
                  bilateral session navigation is available.
                </p>
              )}
            </div>

            {isReady && (
              <div role="status" className="flex items-start gap-2 md:col-start-1 md:row-start-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />

                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-medium text-success">
                    {isBilateral ? 'Images ready' : 'Examination ready'}
                  </p>

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {isBilateral
                      ? 'Both ear images loaded'
                      : `${earSide === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'} · Image loaded`}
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
