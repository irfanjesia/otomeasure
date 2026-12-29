import { Card, CardContent } from '@/components/ui/card'

import { ANNOTATION_COLORS } from '../constants/annotation'
import { formatPercentage } from '../utils/measurement-format'

import type { MeasurementResult } from '../types/measurement'

interface MeasurementSummaryProps {
  measurement: MeasurementResult
  isInteractionActive: boolean
  isPreview: boolean
}

export function MeasurementSummary({
  measurement,
  isInteractionActive,
  isPreview,
}: MeasurementSummaryProps) {
  const data = !isInteractionActive && measurement.status === 'ready' ? measurement.data : null

  const statusMessage = isInteractionActive
    ? 'Finish the current annotation or edit'
    : measurement.status === 'awaiting-membrane'
      ? 'Outline the tympanic membrane'
      : measurement.status === 'awaiting-perforation'
        ? 'Outline a perforation'
        : measurement.status === 'invalid'
          ? 'Annotation correction required'
          : `${measurement.data.perforationCount} annotated ${
              measurement.data.perforationCount === 1 ? 'perforation' : 'perforations'
            }`

  const announcement = isPreview
    ? 'Editing measurement preview. Release to apply or cancel the edit.'
    : data
      ? `Total perforation: ${formatPercentage(data.perforationPercentage)}. ${statusMessage}.`
      : isInteractionActive
        ? ''
        : statusMessage

  return (
    <Card className="gap-0 py-3">
      <CardContent className="space-y-2 px-3">
        <p role="status" aria-atomic="true" className="sr-only">
          {announcement}
        </p>

        <p className="text-xs font-medium text-muted-foreground">Total perforation</p>

        <p
          className={`text-3xl font-semibold tracking-tight tabular-nums ${
            data ? 'text-primary' : 'text-muted-foreground'
          }`}
        >
          {data ? formatPercentage(data.perforationPercentage) : '—'}
        </p>

        {data ? (
          <div
            role="img"
            aria-label={`Perforated area ${formatPercentage(data.perforationPercentage)}, remaining area ${formatPercentage(data.remainingPercentage)}`}
            className="h-1.5 overflow-hidden rounded-full"
            style={{
              backgroundColor: ANNOTATION_COLORS.membrane,
            }}
          >
            <div
              className="h-full transition-[width] duration-200 motion-reduce:transition-none"
              style={{
                width: `${data.perforationPercentage}%`,
                backgroundColor: ANNOTATION_COLORS.perforation,
              }}
            />
          </div>
        ) : (
          <div className="h-1.5 rounded-full bg-muted" />
        )}

        <p
          className={
            !isInteractionActive && measurement.status === 'invalid'
              ? 'text-xs text-destructive'
              : 'text-xs text-muted-foreground'
          }
        >
          {isPreview ? `Preview · ${statusMessage}` : statusMessage}
        </p>
      </CardContent>
    </Card>
  )
}
