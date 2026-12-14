import { Pencil } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

import type { Annotation } from '@/features/annotation/types/annotation'
import type { MeasurementResult } from '@/features/annotation/types/measurement'

import type { ReadyExamination } from '../types/examination'

import { AnnotatedImagePreview } from './annotated-image-preview'
import {
  OtoscopyMeasurementDetails,
  OtoscopyMeasurementOverview,
} from './otoscopy-measurement-details'

interface OtoscopySummaryProps {
  examination: ReadyExamination
  annotations: Annotation[]
  measurement: MeasurementResult
  onEdit: () => void
  showEarTitle?: boolean
}

export function OtoscopySummary({
  examination,
  annotations,
  measurement,
  onEdit,
  showEarTitle = false,
}: OtoscopySummaryProps) {
  const data = measurement.status === 'ready' ? measurement.data : null

  const earLabel = examination.earSide === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>{showEarTitle ? earLabel : 'Otoscopic examination'}</CardTitle>

          <Button
            variant="outline"
            size="sm"
            onClick={onEdit}
            aria-label={
              showEarTitle ? `Edit ${earLabel} otoscopic examination` : 'Edit otoscopic examination'
            }
          >
            <Pencil data-icon="inline-start" aria-hidden="true" />
            Edit
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {showEarTitle && data && <OtoscopyMeasurementOverview data={data} />}

        <dl className="space-y-2 text-sm">
          {!showEarTitle && (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Examination side</dt>
              <dd className="font-medium">{earLabel}</dd>
            </div>
          )}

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
          compact={showEarTitle}
        />

        <Separator />

        {data ? (
          <OtoscopyMeasurementDetails
            data={data}
            annotations={annotations}
            hideOverview={showEarTitle}
          />
        ) : (
          <p className="text-sm text-destructive">
            A valid measurement is required before exporting.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
