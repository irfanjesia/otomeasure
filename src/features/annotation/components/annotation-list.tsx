import { Eye, EyeOff, Layers, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from 'cn'

import { ANNOTATION_COLORS } from '../constants/annotation'

import type { Annotation } from '../types/annotation'

interface AnnotationListProps {
  annotations: Annotation[]
  selectedAnnotationId: string | null
  hiddenAnnotationIds: ReadonlySet<string>
  onSelect: (id: string) => void
  onDeselect: () => void
  onToggleVisibility: (id: string) => void
  onDelete: (id: string) => void
  onClearAll: () => void
}

const ANNOTATION_TYPE_LABELS = {
  freehand: 'Freehand',
  polygon: 'Polygon',
  ellipse: 'Ellipse',
} as const

export function AnnotationList({
  annotations,
  selectedAnnotationId,
  hiddenAnnotationIds,
  onSelect,
  onDeselect,
  onToggleVisibility,
  onDelete,
  onClearAll,
}: AnnotationListProps) {
  const membrane = annotations.find((annotation) => annotation.target === 'membrane')

  const perforations = annotations.filter((annotation) => annotation.target === 'perforation')

  const items = [
    ...(membrane
      ? [
          {
            annotation: membrane,
            label: 'Tympanic membrane',
          },
        ]
      : []),
    ...perforations.map((annotation, index) => ({
      annotation,
      label: `Perforation ${String(index + 1).padStart(2, '0')}`,
    })),
  ]

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">Annotation objects</p>

        <span className="text-xs text-muted-foreground tabular-nums">
          {annotations.length} {annotations.length === 1 ? 'object' : 'objects'}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-3 py-5 text-center">
          <Layers className="size-5 text-muted-foreground" aria-hidden="true" />

          <p className="text-xs font-medium">No annotations yet</p>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Draw a boundary to add an annotation object.
          </p>
        </div>
      ) : (
        <div role="list" aria-label="Annotation objects" className="space-y-1.5">
          {items.map(({ annotation, label }) => {
            const isSelected = selectedAnnotationId === annotation.id

            const isHidden = hiddenAnnotationIds.has(annotation.id)

            const visibilityLabel = isHidden ? `Show ${label}` : `Hide ${label}`

            return (
              <div
                key={annotation.id}
                role="listitem"
                className={cn(
                  'flex items-center gap-1 rounded-lg border pr-1.5 transition-colors',
                  isSelected ? 'border-primary bg-primary/5' : 'border-border',
                )}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  disabled={isHidden}
                  onClick={() => onSelect(annotation.id)}
                  className={cn(
                    'flex min-w-0 flex-1 items-center gap-2.5 rounded-md px-3 py-2 text-left transition-colors',
                    'focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                    isHidden ? 'cursor-default opacity-50' : 'cursor-pointer hover:bg-muted',
                  )}
                >
                  <span
                    className="size-3 shrink-0 rounded-full"
                    style={{
                      backgroundColor: ANNOTATION_COLORS[annotation.target],
                    }}
                    aria-hidden="true"
                  />

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm font-medium">{label}</p>

                    <p className="text-xs text-muted-foreground">
                      {ANNOTATION_TYPE_LABELS[annotation.type]}
                      {isHidden && ' · Hidden'}
                    </p>
                  </div>
                </button>

                <div className="flex shrink-0 items-center">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground hover:text-foreground"
                    aria-label={visibilityLabel}
                    title={visibilityLabel}
                    onClick={() => onToggleVisibility(annotation.id)}
                  >
                    {isHidden ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Delete ${label}`}
                    title={`Delete ${label}`}
                    onClick={() => onDelete(annotation.id)}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {selectedAnnotationId !== null && (
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">1 object selected</p>

          <Button variant="ghost" size="xs" aria-label="Deselect annotation" onClick={onDeselect}>
            Deselect
          </Button>
        </div>
      )}

      {annotations.length > 0 && (
        <div className="flex items-center justify-between gap-2 border-t pt-2">
          <p className="text-xs text-muted-foreground">
            {annotations.filter((annotation) => hiddenAnnotationIds.has(annotation.id)).length}{' '}
            hidden
          </p>

          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label="Clear all annotations"
            onClick={onClearAll}
          >
            <Trash2 aria-hidden="true" />
            Clear all
          </Button>
        </div>
      )}
    </div>
  )
}
