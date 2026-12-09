import { useId } from 'react'
import { Info } from 'lucide-react'

import { cn } from 'cn'

import { ANNOTATION_COLORS } from '../constants/annotation'

import type { AnnotationTarget } from '../types/annotation'

interface AnnotationTargetSelectorProps {
  activeTarget: AnnotationTarget
  onTargetChange: (target: AnnotationTarget) => void
  hasMembrane: boolean
  perforationCount: number
  layout?: 'vertical' | 'horizontal'
}

const ANNOTATION_TARGETS = [
  {
    value: 'membrane',
    label: 'Tympanic membrane',
    shortLabel: 'Membrane',
  },
  {
    value: 'perforation',
    label: 'Perforation',
    shortLabel: 'Perforation',
  },
] as const

export function AnnotationTargetSelector({
  activeTarget,
  onTargetChange,
  hasMembrane,
  perforationCount,
  layout = 'vertical',
}: AnnotationTargetSelectorProps) {
  const selectorId = useId()

  return (
    <div className="space-y-3">
      <div
        role="group"
        aria-label="Annotation target"
        className={cn('grid gap-2', layout === 'horizontal' ? 'grid-cols-2' : 'grid-cols-1')}
      >
        {ANNOTATION_TARGETS.map(({ value, label, shortLabel }) => {
          const isActive = activeTarget === value

          const statusId = `${selectorId}-${value}-status`

          const isAnnotated = value === 'membrane' ? hasMembrane : perforationCount > 0

          const status =
            value === 'membrane'
              ? hasMembrane
                ? 'Annotated'
                : 'Not annotated'
              : `${perforationCount} ${perforationCount === 1 ? 'annotation' : 'annotations'}`

          return (
            <button
              key={value}
              type="button"
              aria-label={label}
              aria-describedby={statusId}
              aria-pressed={isActive}
              onClick={() => onTargetChange(value)}
              className={cn(
                'flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors',
                'focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                isActive ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted',
              )}
            >
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: ANNOTATION_COLORS[value],
                }}
                aria-hidden="true"
              />

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">
                  {layout === 'horizontal' ? shortLabel : label}
                </p>

                <p
                  id={statusId}
                  className={cn('text-xs', isAnnotated ? 'text-success' : 'text-muted-foreground')}
                >
                  {status}
                </p>
              </div>
            </button>
          )
        })}
      </div>

      {!hasMembrane && (
        <div className="flex items-start gap-2">
          <Info className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />

          <p className="text-xs leading-relaxed text-muted-foreground">
            Outline the entire membrane, including the perforated area, first.
          </p>
        </div>
      )}
    </div>
  )
}
