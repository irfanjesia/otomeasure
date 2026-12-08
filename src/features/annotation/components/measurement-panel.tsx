import { Download, Info, TriangleAlert } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

import { ANNOTATION_COLORS } from '../constants/annotation'

import type { Annotation } from '../types/annotation'
import type { MeasurementResult } from '../types/measurement'

import {
  formatArea,
  formatPercentage,
  getAnnotationLabel,
  getMeasurementIssueAnnotationIds,
  getMeasurementIssueMessage,
} from '../utils/measurement-format'

interface MeasurementPanelProps {
  measurement: MeasurementResult
  annotations: Annotation[]
  isInteractionActive: boolean
  onAnnotationSelect: (id: string) => void
  onExport: () => void
}

export function MeasurementPanel({
  measurement,
  annotations,
  isInteractionActive,
  onAnnotationSelect,
  onExport,
}: MeasurementPanelProps) {
  const data = !isInteractionActive && measurement.status === 'ready' ? measurement.data : null

  const issues = !isInteractionActive && measurement.status === 'invalid' ? measurement.issues : []

  const statusMessage = isInteractionActive
    ? 'Finish the current annotation or edit'
    : measurement.status === 'awaiting-membrane'
      ? 'Awaiting tympanic membrane annotation'
      : measurement.status === 'awaiting-perforation'
        ? 'Awaiting perforation annotation'
        : measurement.status === 'invalid'
          ? 'Annotation correction required'
          : `${measurement.data.perforationCount} annotated ${
              measurement.data.perforationCount === 1 ? 'perforation' : 'perforations'
            }`

  return (
    <Card>
      <CardHeader>
        <CardTitle>Measurement</CardTitle>

        <p className="text-sm text-muted-foreground">Tympanic membrane analysis</p>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Total perforation</p>

          <div className="flex items-baseline gap-1">
            {data ? (
              <span className="text-4xl font-semibold tracking-tight text-primary tabular-nums">
                {formatPercentage(data.perforationPercentage)}
              </span>
            ) : (
              <span className="text-4xl font-semibold tracking-tight text-muted-foreground tabular-nums">
                —
              </span>
            )}
          </div>

          {data ? (
            <>
              <div
                role="img"
                aria-label={`Perforated area ${formatPercentage(data.perforationPercentage)}, remaining area ${formatPercentage(data.remainingPercentage)}`}
                className="h-2 overflow-hidden rounded-full"
                style={{
                  backgroundColor: ANNOTATION_COLORS.membrane,
                }}
              >
                <div
                  className="h-full transition-[width] duration-200"
                  style={{
                    width: `${data.perforationPercentage}%`,
                    backgroundColor: ANNOTATION_COLORS.perforation,
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <span
                    className="size-2 rounded-full"
                    style={{
                      backgroundColor: ANNOTATION_COLORS.perforation,
                    }}
                  />
                  Perforated
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className="size-2 rounded-full"
                    style={{
                      backgroundColor: ANNOTATION_COLORS.membrane,
                    }}
                  />
                  Remaining
                </div>
              </div>
            </>
          ) : (
            <div className="h-2 overflow-hidden rounded-full bg-muted" />
          )}

          <p role="status" className="text-xs text-muted-foreground">
            {statusMessage}
          </p>
        </div>

        {issues.length > 0 && (
          <div className="space-y-3 rounded-lg border border-destructive/20 bg-destructive/5 p-3">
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

        <Separator />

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
                    onClick={() => onAnnotationSelect(perforation.annotationId)}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{
                        backgroundColor: ANNOTATION_COLORS.perforation,
                      }}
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

        <Button className="w-full" disabled={!data} onClick={onExport} aria-haspopup="dialog">
          <Download data-icon="inline-start" />
          Export result
        </Button>
      </CardContent>
    </Card>
  )
}
