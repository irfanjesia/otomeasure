import { Pencil } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

import { formatArea, formatPercentage } from '@/features/annotation/utils/measurement-format'

import type { Annotation } from '@/features/annotation/types/annotation'
import type { MeasurementResult } from '@/features/annotation/types/measurement'

import type { ReadyExamination } from '../types/examination'

import { AnnotatedImagePreview } from './annotated-image-preview'

interface OtoscopySummaryProps {
  examination: ReadyExamination
  annotations: Annotation[]
  measurement: MeasurementResult
  onEdit: () => void
}

export function OtoscopySummary({
  examination,
  annotations,
  measurement,
  onEdit,
}: OtoscopySummaryProps) {
  const data = measurement.status === 'ready' ? measurement.data : null

  const earLabel = examination.earSide === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Otoscopic examination</CardTitle>

          <Button
            variant="outline"
            size="sm"
            onClick={onEdit}
            aria-label="Edit otoscopic examination"
          >
            <Pencil data-icon="inline-start" aria-hidden="true" />
            Edit
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <dl className="space-y-2 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Examination side</dt>
            <dd className="font-medium">{earLabel}</dd>
          </div>

          <div className="flex items-start justify-between gap-3">
            <dt className="shrink-0 text-muted-foreground">Image</dt>
            <dd className="min-w-0 text-right font-medium break-all">
              {examination.image.file.name}
            </dd>
          </div>
        </dl>

        <AnnotatedImagePreview
          examination={examination}
          annotations={annotations}
          measurement={measurement}
        />

        <Separator />

        {data ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1 rounded-lg bg-primary/5 p-3">
                <p className="text-xs text-muted-foreground">Total perforation</p>

                <p className="text-2xl font-semibold text-primary tabular-nums">
                  {formatPercentage(data.perforationPercentage)}
                </p>
              </div>

              <div className="space-y-1 rounded-lg bg-muted p-3">
                <p className="text-xs text-muted-foreground">Remaining membrane</p>

                <p className="text-2xl font-semibold tabular-nums">
                  {formatPercentage(data.remainingPercentage)}
                </p>
              </div>
            </div>

            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Membrane area</dt>
                <dd className="font-medium tabular-nums">{formatArea(data.membraneArea)}</dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Perforated area</dt>
                <dd className="font-medium tabular-nums">{formatArea(data.perforatedArea)}</dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Remaining area</dt>
                <dd className="font-medium tabular-nums">{formatArea(data.remainingArea)}</dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Number of perforations</dt>
                <dd className="font-medium tabular-nums">{data.perforationCount}</dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="text-sm text-destructive">
            A valid measurement is required before exporting.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
