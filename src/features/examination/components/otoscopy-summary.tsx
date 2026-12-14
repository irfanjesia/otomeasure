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
  horizontal?: boolean
}

export function OtoscopySummary({
  examination,
  annotations,
  measurement,
  onEdit,
  showEarTitle = false,
  horizontal = false,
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

      <CardContent
        className={
          horizontal
            ? 'grid min-w-0 gap-4 xl:grid-cols-2 xl:grid-rows-[auto_1fr] xl:items-start xl:gap-x-6 2xl:gap-x-8'
            : 'space-y-4'
        }
      >
        {(showEarTitle || horizontal) && data && (
          <div className={horizontal ? 'min-w-0 xl:col-start-2 xl:row-start-1' : 'min-w-0'}>
            <OtoscopyMeasurementOverview data={data} />
          </div>
        )}

        <div
          className={
            horizontal
              ? 'min-w-0 space-y-4 xl:col-start-1 xl:row-span-2 xl:row-start-1 xl:flex xl:flex-col xl:self-stretch'
              : 'space-y-4'
          }
        >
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
            compact={showEarTitle && !horizontal}
            adaptive={horizontal}
          />
        </div>

        {!horizontal && <Separator />}

        <div className={horizontal ? 'min-w-0 xl:col-start-2 xl:row-start-2' : 'min-w-0'}>
          {data ? (
            <OtoscopyMeasurementDetails
              data={data}
              annotations={annotations}
              hideOverview={showEarTitle || horizontal}
            />
          ) : (
            <p className="text-sm text-destructive">
              A valid measurement is required before exporting.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
