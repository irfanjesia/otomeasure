import { Info, TriangleAlert } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

import { ANNOTATION_COLORS } from '../constants/annotation'
import {
  formatArea,
  formatPercentage,
  getAnnotationLabel,
  getMeasurementIssueAnnotationIds,
  getMeasurementIssueMessage,
} from '../utils/measurement-format'

import type { Annotation } from '../types/annotation'
import type { MeasurementResult } from '../types/measurement'

interface MeasurementPanelProps {
  measurement: MeasurementResult
  annotations: Annotation[]
  isInteractionActive: boolean
  isPreview: boolean
  onAnnotationSelect: (id: string) => void
}

export function MeasurementPanel({
  measurement,
  annotations,
  isInteractionActive,
  isPreview,
  onAnnotationSelect,
}: MeasurementPanelProps) {
  const data = !isInteractionActive && measurement.status === 'ready' ? measurement.data : null
  const issues = !isInteractionActive && measurement.status === 'invalid' ? measurement.issues : []

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isPreview ? 'Measurement preview' : 'Measurement details'}</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {issues.length > 0 && (
          <div
            role="group"
            aria-label="Invalid annotations"
            className="space-y-3 rounded-lg border border-destructive/20 bg-destructive/5 p-3"
          >
            <div className="flex items-center gap-2 text-destructive">
              <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />

              <p className="text-sm font-medium">Invalid annotations</p>
            </div>

            <div className="space-y-3">
              {issues.map((issue, index) => {
                const annotationIds = getMeasurementIssueAnnotationIds(issue)

                return (
                  <div key={`${issue.type}-${index}`} className="space-y-2">
                    <p className="text-xs leading-relaxed text-destructive">
                      {getMeasurementIssueMessage(issue, annotations)}
                    </p>

                    {annotationIds.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {annotationIds.map((id) => (
                          <Button
                            key={id}
                            variant="outline"
                            size="xs"
                            aria-label={`Select ${getAnnotationLabel(id, annotations)} for correction`}
                            onClick={() => onAnnotationSelect(id)}
                            className="text-xs"
                          >
                            {getAnnotationLabel(id, annotations)}
                          </Button>
                        ))}
                      </div>
                    )}

                    {index < issues.length - 1 && <Separator />}
                  </div>
                )
              })}
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              Adjust the affected boundaries to calculate a valid measurement.
            </p>
          </div>
        )}

        <dl className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Membrane area</dt>

            <dd className="text-right font-medium tabular-nums">
              {data ? formatArea(data.membraneArea) : '—'}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Perforation area</dt>

            <dd className="text-right font-medium tabular-nums">
              {data ? formatArea(data.perforatedArea) : '—'}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Remaining area</dt>

            <dd className="text-right font-medium tabular-nums">
              {data ? formatArea(data.remainingArea) : '—'}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Remaining percentage</dt>

            <dd className="text-right font-medium tabular-nums">
              {data ? formatPercentage(data.remainingPercentage) : '—'}
            </dd>
          </div>
        </dl>

        {data && (
          <>
            <Separator />

            <div className="space-y-3">
              <p className="text-sm font-medium">Perforation breakdown</p>

              <div className="space-y-1">
                {data.perforations.map((perforation) => (
                  <button
                    key={perforation.annotationId}
                    type="button"
                    aria-label={`Select ${getAnnotationLabel(perforation.annotationId, annotations)}, area ${formatArea(perforation.area)}, ${formatPercentage(perforation.percentage)} of membrane`}
                    onClick={() => onAnnotationSelect(perforation.annotationId)}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{
                        backgroundColor: ANNOTATION_COLORS.perforation,
                      }}
                      aria-hidden="true"
                    />

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">
                        {getAnnotationLabel(perforation.annotationId, annotations)}
                      </p>

                      <p className="text-xs text-muted-foreground tabular-nums">
                        {formatArea(perforation.area)}
                      </p>
                    </div>

                    <span className="shrink-0 text-sm font-medium tabular-nums">
                      {formatPercentage(perforation.percentage)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        <Separator />

        <div className="flex items-start gap-2">
          <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />

          <p className="text-xs leading-relaxed text-muted-foreground">
            Measurements are based on manually outlined two-dimensional image areas, not physical
            surface areas. Hidden annotations are included.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
