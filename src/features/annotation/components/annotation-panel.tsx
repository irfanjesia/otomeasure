import { cn } from 'cn'
import { Info } from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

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
  },
  {
    value: 'perforation',
    label: 'Perforation',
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
    <Card className="gap-3 py-3">
      <CardHeader className="px-3">
        <CardTitle>Annotation target</CardTitle>
      </CardHeader>

      <CardContent className="space-y-3 px-3">
        <div className="space-y-2">
          {ANNOTATION_TARGETS.map(({ value, label }) => {
            const isActive = activeTarget === value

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
                aria-pressed={isActive}
                onClick={() => onTargetChange(value)}
                className={cn(
                  'flex w-full cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors',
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
                  <p className="text-sm font-medium">{label}</p>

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

        {!hasMembrane && (
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />

            <p className="text-xs leading-relaxed text-muted-foreground">
              Outline the entire membrane, including the perforated area, first.
            </p>
          </div>
        )}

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
