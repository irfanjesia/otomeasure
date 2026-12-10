import { useId } from 'react'
import {
  ChevronDown,
  Contrast,
  Droplet,
  Eye,
  RotateCcw,
  SlidersHorizontal,
  Sun,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'

import { IMAGE_ENHANCEMENT_RANGES } from '../constants/image-enhancement'

import type {
  ImageEnhancementAdjustment,
  ImageEnhancementSettings,
} from '../types/image-enhancement'

const ADJUSTMENT_OPTIONS = [
  {
    adjustment: 'brightness',
    label: 'Brightness',
    icon: Sun,
  },
  {
    adjustment: 'contrast',
    label: 'Contrast',
    icon: Contrast,
  },
  {
    adjustment: 'saturation',
    label: 'Saturation',
    icon: Droplet,
  },
] as const

interface ImageEnhancementPanelProps {
  settings: ImageEnhancementSettings
  isEnhanced: boolean
  isShowingOriginal: boolean
  onAdjustmentChange: (adjustment: ImageEnhancementAdjustment, value: number) => void
  onGrayscaleChange: (enabled: boolean) => void
  onToggleOriginal: () => void
  onReset: () => void
}

export function ImageEnhancementPanel({
  settings,
  isEnhanced,
  isShowingOriginal,
  onAdjustmentChange,
  onGrayscaleChange,
  onToggleOriginal,
  onReset,
}: ImageEnhancementPanelProps) {
  const id = useId()

  const viewStatus = !isEnhanced
    ? 'Default settings'
    : isShowingOriginal
      ? 'Original image · Adjustments saved'
      : 'Enhanced image'

  function handleAdjustmentChange(
    adjustment: ImageEnhancementAdjustment,
    value: number | readonly number[],
  ) {
    const nextValue = typeof value === 'number' ? value : value[0]

    if (nextValue === undefined) return

    onAdjustmentChange(adjustment, nextValue)
  }

  return (
    <details className="group min-w-0 rounded-xl border bg-card">
      <summary
        aria-labelledby={`${id}-heading`}
        className="flex cursor-pointer list-none items-center gap-3 rounded-xl p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden"
      >
        <SlidersHorizontal className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />

        <div className="min-w-0 flex-1 space-y-0.5">
          <h2 id={`${id}-heading`} className="text-sm font-semibold">
            Image enhancement
          </h2>

          <p className="text-xs text-muted-foreground">{viewStatus}</p>
        </div>

        {isEnhanced && (
          <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
        )}

        <ChevronDown
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>

      <div className="space-y-4 border-t p-3">
        <p className="text-xs leading-relaxed text-muted-foreground">
          Adjust image visibility for manual annotation.
        </p>

        <div className="space-y-4">
          {ADJUSTMENT_OPTIONS.map((option) => {
            const Icon = option.icon
            const { adjustment, label } = option
            const { min, max, step } = IMAGE_ENHANCEMENT_RANGES[adjustment]

            return (
              <div key={adjustment} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Icon className="size-4 text-muted-foreground" aria-hidden="true" />

                    <span id={`${id}-${adjustment}`} className="text-xs font-medium">
                      {label}
                    </span>
                  </div>

                  <span className="text-xs text-muted-foreground tabular-nums">
                    {settings[adjustment]}%
                  </span>
                </div>

                <Slider
                  min={min}
                  max={max}
                  step={step}
                  value={[settings[adjustment]]}
                  disabled={isShowingOriginal}
                  aria-label={label}
                  onValueChange={(value) => handleAdjustmentChange(adjustment, value)}
                />
              </div>
            )
          })}
        </div>

        <Separator />

        <div className="flex items-center justify-between gap-3">
          <Label htmlFor={`${id}-grayscale`} className="text-xs">
            Grayscale
          </Label>

          <Switch
            id={`${id}-grayscale`}
            checked={settings.grayscale}
            disabled={isShowingOriginal}
            onCheckedChange={onGrayscaleChange}
          />
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Button
            variant="outline"
            size="sm"
            className="min-w-0"
            disabled={!isEnhanced}
            onClick={onToggleOriginal}
          >
            {isShowingOriginal ? (
              <SlidersHorizontal data-icon="inline-start" aria-hidden="true" />
            ) : (
              <Eye data-icon="inline-start" aria-hidden="true" />
            )}

            {isShowingOriginal ? 'Show enhanced' : 'Show original'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled={!isEnhanced}
            onClick={onReset}
            aria-label="Reset image enhancement"
          >
            <RotateCcw data-icon="inline-start" aria-hidden="true" />
            Reset
          </Button>
        </div>

        <p className="text-xs leading-relaxed text-muted-foreground">
          Adjustments affect the working view only. Measurements and exports remain unchanged.
        </p>
      </div>
    </details>
  )
}
