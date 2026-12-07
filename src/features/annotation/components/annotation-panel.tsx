import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { cn } from 'cn'

import { ANNOTATION_COLORS } from '../constants/annotation'
import type { Annotation, AnnotationTarget } from '../types/annotation'

import { AnnotationList } from './annotation-list'

interface AnnotationPanelProps {
  activeTarget: AnnotationTarget
  onTargetChange: (target: AnnotationTarget) => void
  hasMembrane: boolean
  perforationCount: number
  annotations: Annotation[]
  selectedAnnotationId: string | null
  hiddenAnnotationIds: ReadonlySet<string>
  onAnnotationSelect: (id: string) => void
  onAnnotationDeselect: () => void
  onAnnotationToggleVisibility: (id: string) => void
  onAnnotationDelete: (id: string) => void
  onAnnotationsClear: () => void
}

const ANNOTATION_TARGETS = [
  {
    value: 'membrane',
    label: 'Tympanic membrane',
    description: 'Total reference area',
  },
  {
    value: 'perforation',
    label: 'Perforation',
    description: 'Perforated area',
  },
] as const

export function AnnotationPanel({
  activeTarget,
  onTargetChange,
  hasMembrane,
  perforationCount,
  annotations,
  selectedAnnotationId,
  hiddenAnnotationIds,
  onAnnotationSelect,
  onAnnotationDeselect,
  onAnnotationToggleVisibility,
  onAnnotationDelete,
  onAnnotationsClear,
}: AnnotationPanelProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Annotations</CardTitle>

        <p className="text-sm text-muted-foreground">Select an area to annotate.</p>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-2">
          {ANNOTATION_TARGETS.map(({ value, label, description }) => {
            const isActive = activeTarget === value

            const isAnnotated = value === 'membrane' ? hasMembrane : perforationCount > 0

            const status = isAnnotated
              ? value === 'membrane'
                ? 'Annotated'
                : `${perforationCount} ${perforationCount === 1 ? 'annotation' : 'annotations'}`
              : 'Not annotated'

            return (
              <button
                key={value}
                type="button"
                aria-pressed={isActive}
                onClick={() => onTargetChange(value)}
                className={cn(
                  'flex w-full cursor-pointer items-start gap-3 rounded-lg border p-3 text-left transition-colors',
                  'focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                  isActive ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted',
                )}
              >
                <span
                  className="mt-1 size-3 shrink-0 rounded-full"
                  style={{
                    backgroundColor: ANNOTATION_COLORS[value],
                  }}
                  aria-hidden="true"
                />

                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-medium">{label}</p>

                  <p className="text-xs text-muted-foreground">{description}</p>

                  <p
                    className={cn(
                      'text-xs',
                      isAnnotated ? 'text-success' : 'text-muted-foreground',
                    )}
                  >
                    {status}
                  </p>
                </div>
              </button>
            )
          })}
        </div>

        <p className="text-xs leading-relaxed text-muted-foreground">
          Outline the entire tympanic membrane, including the perforated area, before outlining the
          perforation.
        </p>

        <Separator />

        <AnnotationList
          annotations={annotations}
          selectedAnnotationId={selectedAnnotationId}
          hiddenAnnotationIds={hiddenAnnotationIds}
          onSelect={onAnnotationSelect}
          onDeselect={onAnnotationDeselect}
          onToggleVisibility={onAnnotationToggleVisibility}
          onDelete={onAnnotationDelete}
          onClearAll={onAnnotationsClear}
        />
      </CardContent>
    </Card>
  )
}
