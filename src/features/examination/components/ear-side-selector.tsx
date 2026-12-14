import { CheckCircle2, Circle } from 'lucide-react'

import { cn } from '@/lib/utils'

import { EAR_SIDE_OPTIONS } from '../constants/examination'

import type { ExaminationSide } from '../types/examination'

interface EarSideSelectorProps {
  value: ExaminationSide
  onChange: (value: ExaminationSide) => void
}

export function EarSideSelector({ value, onChange }: EarSideSelectorProps) {
  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="text-sm font-medium">Examination side</legend>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 md:grid-cols-1">
        {EAR_SIDE_OPTIONS.map((option) => {
          const isSelected = value === option.value

          return (
            <label
              key={option.value}
              className={cn(
                'relative flex cursor-pointer items-center gap-3 rounded-lg border bg-card p-3 transition-colors',
                'hover:border-primary/50',
                'focus-within:ring-2 focus-within:ring-ring',
                isSelected && 'border-primary bg-accent',
              )}
            >
              <input
                type="radio"
                name="ear-side"
                value={option.value}
                checked={isSelected}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />

              {isSelected ? (
                <CheckCircle2 className="size-5 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <Circle className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}

              <div className="space-y-1">
                <p className="text-sm font-medium">{option.label}</p>

                <p className="text-xs text-muted-foreground">{option.description}</p>
              </div>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
