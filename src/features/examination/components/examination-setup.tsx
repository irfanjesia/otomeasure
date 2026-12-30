import { useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { ArrowRight, CheckCircle2, ClipboardPaste, ShieldCheck } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

import {
  getReadyExaminationSetup,
  getStartableExaminationSetup,
  updateSetupImage,
  updateSetupLoading,
} from '../utils/examination-setup'

import type { EarSide, ReadyExaminationSetup } from '../types/examination'
import type { ExaminationSetupData } from '../utils/examination-setup'

import { EarSideSelector } from './ear-side-selector'
import { ExaminationGuide } from './examination-guide'
import { ExaminationStepLayout } from './examination-step-layout'
import { ExaminationStepNavigation } from './examination-step-navigation'
import { ImageUploadZone } from './image-upload-zone'

interface ExaminationSetupProps {
  examination: ExaminationSetupData
  onChange: Dispatch<SetStateAction<ExaminationSetupData>>
  onStart: (examination: ReadyExaminationSetup) => void
}

export function ExaminationSetup({ examination, onChange, onStart }: ExaminationSetupProps) {
  const { earSide, images, loading } = examination

  const [pasteEar, setPasteEar] = useState<EarSide>('left')
  const [cropEar, setCropEar] = useState<EarSide | null>(null)

  const isBilateral = earSide === 'bilateral'
  const isImageLoading = loading.left || loading.right
  const ready = getReadyExaminationSetup(examination)
  const isReady = ready !== null && !isImageLoading
  const startable = cropEar === null ? getStartableExaminationSetup(examination) : null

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
                  <div className="grid grid-cols-2 gap-1 rounded-lg border bg-muted p-1 sm:max-w-sm">
                    {(['left', 'right'] as const).map((side) => (
                      <label
                        key={side}
                        className={cn(
                          'flex cursor-pointer items-center justify-center rounded-md border border-transparent px-2 py-2 text-center text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-ring',
                          pasteEar === side
                            ? 'border-primary bg-accent text-primary'
                            : 'text-muted-foreground hover:bg-background',
                        )}
                      >
                        <input
                          type="radio"
                          name="clipboard-ear"
                          value={side}
                          checked={pasteEar === side}
                          onChange={() => setPasteEar(side)}
                          className="sr-only"
                        />
                        {side === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'}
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
                      pasteEnabled={
                        cropEar === null && (isBilateral ? pasteEar === side : earSide === side)
                      }
                      isCropOpen={cropEar === side}
                      isCropDisabled={isImageLoading}
                      onCropOpenChange={(open) => {
                        setCropEar((previous) => {
                          if (open) return previous ?? side

                          return previous === side ? null : previous
                        })
                      }}
                      showPasteInstructions={!isBilateral}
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
                <div className="mt-3 space-y-2 text-xs text-muted-foreground">
                  <p>Both images are required. You can switch between ears during otoscopy.</p>

                  <p className="flex items-start gap-1.5">
                    <ClipboardPaste className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    <span className="min-w-0">
                      Paste using Ctrl / Cmd + V to{' '}
                      {pasteEar === 'left' ? 'the left ear' : 'the right ear'}. Pasting replaces the
                      image if one is already loaded.
                    </span>
                  </p>
                </div>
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
