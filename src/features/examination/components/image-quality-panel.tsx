import { ChevronDown, Info, LoaderCircle, TriangleAlert } from 'lucide-react'

import { cn } from '@/lib/utils'

import { useImageQuality } from '../hooks/use-image-quality'
import { getImageQualityAdvisories } from '../utils/image-quality-advisories'

import type { ExaminationImageSource } from '../types/examination'
import type { ImageQualityMetrics } from '../types/image-quality'

interface ImageQualityPanelProps {
  image: ExaminationImageSource
}

function formatMetric(value: number | null, suffix = ''): string {
  return value === null ? 'Unavailable' : `${value.toFixed(1)}${suffix}`
}

function formatFraction(value: number | null): string {
  return value === null ? 'Unavailable' : `${(value * 100).toFixed(1)}%`
}

function ImageQualityMetricList({ metrics }: { metrics: ImageQualityMetrics }) {
  const values = [
    {
      label: 'Resolution',
      value: `${metrics.sourceWidth} × ${metrics.sourceHeight} px`,
    },
    { label: 'Brightness', value: formatMetric(metrics.meanBrightness, ' / 255') },
    { label: 'Contrast', value: formatMetric(metrics.contrast) },
    { label: 'Dark pixels', value: formatFraction(metrics.darkPixelFraction) },
    { label: 'Bright pixels', value: formatFraction(metrics.brightPixelFraction) },
    { label: 'Edge detail', value: formatMetric(metrics.laplacianVariance) },
  ]

  const opaqueFraction = metrics.opaquePixelCount / (metrics.sampleWidth * metrics.sampleHeight)

  return (
    <div className="space-y-2">
      <dl className="grid min-w-0 gap-3 @min-[300px]:grid-cols-2 @min-[560px]:grid-cols-3">
        {values.map(({ label, value }) => (
          <div key={label} className="min-w-0 space-y-0.5">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-sm font-medium wrap-break-word tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Sample: {metrics.sampleWidth} × {metrics.sampleHeight} px · {formatFraction(opaqueFraction)}{' '}
        opaque. Dark and bright pixel fractions estimate exposure; edge detail is a relative
        estimate of sharpness, not a calibrated blur measurement.
      </p>
    </div>
  )
}

export function ImageQualityPanel({ image }: ImageQualityPanelProps) {
  const { metrics, isLoading } = useImageQuality(image)
  const advisories = metrics ? getImageQualityAdvisories(metrics) : []
  const hasAdvisories = advisories.length > 0

  const status = isLoading
    ? 'Assessing image...'
    : !metrics
      ? 'Assessment unavailable'
      : advisories.length === 1
        ? advisories[0].title
        : hasAdvisories
          ? `${advisories.length} advisories · Review details`
          : 'No general quality advisories'

  return (
    <details className="group min-w-0 rounded-lg border bg-card">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        {isLoading ? (
          <LoaderCircle
            className="size-4 shrink-0 text-muted-foreground motion-safe:animate-spin"
            aria-hidden="true"
          />
        ) : hasAdvisories ? (
          <TriangleAlert className="size-4 shrink-0 text-warning" aria-hidden="true" />
        ) : (
          <Info className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        )}

        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-sm font-medium">Image quality</p>
          <p
            role="status"
            className={cn('text-xs', hasAdvisories ? 'text-warning' : 'text-muted-foreground')}
          >
            {status}
          </p>
        </div>

        <ChevronDown
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>

      <div className="space-y-3 border-t p-3">
        <p className="text-xs leading-relaxed text-muted-foreground">
          General image estimates only. These advisories do not establish clinical suitability or
          prevent you from continuing the examination.
        </p>

        {hasAdvisories && (
          <ul className="space-y-2 rounded-md border border-warning/25 bg-warning/5 p-2">
            {advisories.map((advisory) => (
              <li key={advisory.code} className="space-y-0.5">
                <p className="text-xs font-medium text-warning">{advisory.title}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {advisory.description}
                </p>
              </li>
            ))}
          </ul>
        )}

        {metrics && <ImageQualityMetricList metrics={metrics} />}

        {!metrics && !isLoading && (
          <p className="text-xs text-muted-foreground">
            Unable to calculate the image quality metrics. You can still review the image manually.
          </p>
        )}
      </div>
    </details>
  )
}
