import { MousePointer2, PenTool } from 'lucide-react'

import { Button } from '@/components/ui/button'

import { ANNOTATION_INPUT_MODE_LABELS } from '../constants/input'

import type { AnnotationInputMode } from '../types/input'

interface AnnotationInputModeSelectorProps {
  mode: AnnotationInputMode
  disabled?: boolean
  onModeChange: (mode: AnnotationInputMode) => void
}

const INPUT_MODE_OPTIONS = [
  {
    mode: 'standard',
    icon: MousePointer2,
  },
  {
    mode: 'pen-only',
    icon: PenTool,
  },
] as const

export function AnnotationInputModeSelector({
  mode,
  disabled = false,
  onModeChange,
}: AnnotationInputModeSelectorProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className="text-xs font-medium">Input mode</span>

      <div
        role="group"
        aria-label="Annotation input mode"
        className="flex items-center gap-0.5 rounded-lg border bg-muted/50 p-0.5"
      >
        {INPUT_MODE_OPTIONS.map(({ mode: option, icon: Icon }) => (
          <Button
            key={option}
            type="button"
            variant={mode === option ? 'secondary' : 'ghost'}
            size="sm"
            className="h-11 lg:h-7"
            disabled={disabled}
            aria-pressed={mode === option}
            onClick={() => onModeChange(option)}
          >
            <Icon data-icon="inline-start" aria-hidden="true" />
            {ANNOTATION_INPUT_MODE_LABELS[option]}
          </Button>
        ))}
      </div>
    </div>
  )
}
