import { ImageOff, LoaderCircle } from 'lucide-react'

import { ANNOTATION_COLORS } from '@/features/annotation/constants/annotation'

import type { Annotation } from '@/features/annotation/types/annotation'
import type { MeasurementResult } from '@/features/annotation/types/measurement'

import { useAnnotatedImagePreview } from '../hooks/use-annotated-image-preview'

import type { ReadyExamination } from '../types/examination'

interface AnnotatedImagePreviewProps {
  examination: ReadyExamination
  annotations: Annotation[]
  measurement: MeasurementResult
  compact?: boolean
  adaptive?: boolean
}

export function AnnotatedImagePreview({
  examination,
  annotations,
  measurement,
  compact = false,
  adaptive = false,
}: AnnotatedImagePreviewProps) {
  const { url, error, isLoading } = useAnnotatedImagePreview(examination, annotations, measurement)

  if (measurement.status !== 'ready') return null

  return (
    <figure className={adaptive ? 'space-y-3 xl:flex xl:flex-1 xl:flex-col' : 'space-y-3'}>
      <div
        className={
          adaptive
            ? 'relative flex min-h-48 items-center justify-center overflow-hidden rounded-lg bg-[#101923] xl:max-h-[480px] xl:min-h-80 xl:flex-1'
            : 'flex min-h-48 items-center justify-center overflow-hidden rounded-lg bg-[#101923]'
        }
        aria-busy={isLoading}
      >
        {isLoading ? (
          <div className="flex flex-col items-center gap-2 p-6 text-slate-400" role="status">
            <LoaderCircle className="size-6 animate-spin" aria-hidden="true" />

            <span className="text-xs">Generating image preview...</span>
          </div>
        ) : error ? (
          <div
            className="flex flex-col items-center gap-2 p-6 text-center text-slate-400"
            role="status"
          >
            <ImageOff className="size-8" aria-hidden="true" />

            <span className="text-xs">{error}</span>
          </div>
        ) : url ? (
          <img
            src={url}
            alt="Otoscopic image showing annotated tympanic membrane and perforation boundaries"
            className={
              adaptive
                ? 'max-h-80 w-full object-contain xl:absolute xl:inset-0 xl:size-full xl:max-h-none'
                : compact
                  ? 'max-h-64 w-full object-contain'
                  : 'max-h-80 w-full object-contain'
            }
            draggable={false}
          />
        ) : null}
      </div>

      <figcaption className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">Annotated image</span>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: ANNOTATION_COLORS.membrane }}
              aria-hidden="true"
            />

            <span className="text-xs text-muted-foreground">Membrane</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: ANNOTATION_COLORS.perforation }}
              aria-hidden="true"
            />

            <span className="text-xs text-muted-foreground">Perforation</span>
          </div>
        </div>
      </figcaption>
    </figure>
  )
}
