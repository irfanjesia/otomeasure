import { useId } from 'react'
import { Contrast, Droplet, SlidersHorizontal, Sun } from 'lucide-react'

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
  onAdjustmentChange: (adjustment: ImageEnhancementAdjustment, value: number) => void
  onGrayscaleChange: (enabled: boolean) => void
}

export function ImageEnhancementPanel({
  settings,
  onAdjustmentChange,
  onGrayscaleChange,
}: ImageEnhancementPanelProps) {
  const id = useId()

  function handleAdjustmentChange(
    adjustment: ImageEnhancementAdjustment,
    value: number | readonly number[],
  ) {
    const nextValue = typeof value === 'number' ? value : value[0]

    if (nextValue === undefined) return

    onAdjustmentChange(adjustment, nextValue)
  }

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="min-w-0 space-y-4 rounded-xl border bg-card p-3"
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="size-4 text-muted-foreground" aria-hidden="true" />

          <h2 id={`${id}-heading`} className="text-sm font-semibold">
            Image enhancement
          </h2>
        </div>

        <p className="text-xs leading-relaxed text-muted-foreground">
          Adjust image visibility for manual annotation.
        </p>
      </div>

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
          onCheckedChange={onGrayscaleChange}
        />
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Adjustments affect the working view only. Measurements and exports remain unchanged.
      </p>
    </section>
  )
}
