import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

import type { Annotation, AnnotationTarget } from '../types/annotation'

import { AnnotationList } from './annotation-list'
import { AnnotationTargetSelector } from './annotation-target-selector'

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
      <CardHeader className="hidden px-3 lg:block">
        <CardTitle>Annotation target</CardTitle>
      </CardHeader>

      <CardContent className="space-y-3 px-3">
        <div className="hidden space-y-3 lg:block">
          <AnnotationTargetSelector
            activeTarget={activeTarget}
            onTargetChange={onTargetChange}
            hasMembrane={hasMembrane}
            perforationCount={perforationCount}
          />

          <Separator />
        </div>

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
