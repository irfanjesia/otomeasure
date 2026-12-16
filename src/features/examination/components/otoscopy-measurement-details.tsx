import { Info } from 'lucide-react'

import { Separator } from '@/components/ui/separator'

import { ANNOTATION_COLORS } from '@/features/annotation/constants/annotation'
import {
  formatArea,
  formatPercentage,
  getAnnotationLabel,
} from '@/features/annotation/utils/measurement-format'

import type { Annotation } from '@/features/annotation/types/annotation'
import type { MeasurementData } from '@/features/annotation/types/measurement'

interface OtoscopyMeasurementDetailsProps {
  data: MeasurementData
  annotations: Annotation[]
  hideOverview?: boolean
}

export function OtoscopyMeasurementOverview({ data }: { data: MeasurementData }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 max-[359px]:gap-2">
        <div className="flex min-w-0 flex-col justify-between gap-1 rounded-lg bg-primary/5 p-3 max-[359px]:p-2">
          <p className="text-xs text-muted-foreground">Total perforation</p>

          <p className="text-2xl font-semibold text-primary tabular-nums max-[359px]:text-xl">
            {formatPercentage(data.perforationPercentage)}
          </p>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-1 rounded-lg bg-muted p-3 max-[359px]:p-2">
          <p className="text-xs text-muted-foreground">Remaining membrane</p>

          <p className="text-2xl font-semibold tabular-nums max-[359px]:text-xl">
            {formatPercentage(data.remainingPercentage)}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <div
          role="img"
          aria-label={`Perforated area ${formatPercentage(data.perforationPercentage)}, remaining area ${formatPercentage(data.remainingPercentage)}`}
          className="h-2 overflow-hidden rounded-full"
          style={{
            backgroundColor: ANNOTATION_COLORS.membrane,
          }}
        >
          <div
            className="h-full"
            style={{
              width: `${data.perforationPercentage}%`,
              backgroundColor: ANNOTATION_COLORS.perforation,
            }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full"
              style={{
                backgroundColor: ANNOTATION_COLORS.perforation,
              }}
              aria-hidden="true"
            />

            <span className="text-xs text-muted-foreground">Perforated</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full"
              style={{
                backgroundColor: ANNOTATION_COLORS.membrane,
              }}
              aria-hidden="true"
            />

            <span className="text-xs text-muted-foreground">Remaining</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export function OtoscopyMeasurementDetails({
  data,
  annotations,
  hideOverview = false,
}: OtoscopyMeasurementDetailsProps) {
  return (
    <div className="space-y-4">
      {!hideOverview && <OtoscopyMeasurementOverview data={data} />}

      <dl className="space-y-3 text-sm">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted-foreground">Membrane area</dt>
          <dd className="text-right font-medium tabular-nums">{formatArea(data.membraneArea)}</dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted-foreground">Perforated area</dt>
          <dd className="text-right font-medium tabular-nums">{formatArea(data.perforatedArea)}</dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted-foreground">Remaining area</dt>
          <dd className="text-right font-medium tabular-nums">{formatArea(data.remainingArea)}</dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted-foreground">Number of perforations</dt>
          <dd className="font-medium tabular-nums">{data.perforationCount}</dd>
        </div>
      </dl>

      <Separator />

      <div className="space-y-3">
        <div className="space-y-1">
          <h3 className="text-sm font-medium">Perforation breakdown</h3>

          <p className="text-xs text-muted-foreground">
            Individual areas and percentages of the total membrane.
          </p>
        </div>

        <ul className="divide-y">
          {data.perforations.map((perforation) => (
            <li key={perforation.annotationId} className="flex items-center gap-3 py-2.5">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{
                  backgroundColor: ANNOTATION_COLORS.perforation,
                }}
                aria-hidden="true"
              />

              <div className="min-w-0 flex-1 space-y-0.5">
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
            </li>
          ))}
        </ul>
      </div>

      <Separator />

      <div className="flex items-start gap-2">
        <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />

        <p className="text-xs leading-relaxed text-muted-foreground">
          Measurements are based on manually outlined two-dimensional image areas, not physical
          surface areas. Hidden annotations are included.
        </p>
      </div>
    </div>
  )
}
