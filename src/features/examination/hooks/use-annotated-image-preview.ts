import { useEffect, useState } from 'react'

import { generateAnnotatedImage } from '@/features/export/utils/annotated-image'
import { createExaminationExportData } from '@/features/export/utils/export-data'

import type { Annotation } from '@/features/annotation/types/annotation'
import type { MeasurementResult } from '@/features/annotation/types/measurement'

import type { ReadyExamination } from '../types/examination'

interface AnnotatedImagePreviewState {
  examination: ReadyExamination
  annotations: Annotation[]
  measurement: MeasurementResult
  url: string | null
  error: string | null
}

export function useAnnotatedImagePreview(
  examination: ReadyExamination,
  annotations: Annotation[],
  measurement: MeasurementResult,
) {
  const [state, setState] = useState<AnnotatedImagePreviewState | null>(null)

  useEffect(() => {
    if (measurement.status !== 'ready') return

    let isCancelled = false
    let objectUrl: string | null = null

    async function generatePreview() {
      try {
        const data = createExaminationExportData(examination, annotations, measurement)

        if (!data) {
          throw new Error('A valid measurement is required.')
        }

        const blob = await generateAnnotatedImage(examination.image.file, data)

        if (isCancelled) return

        objectUrl = URL.createObjectURL(blob)

        setState({
          examination,
          annotations,
          measurement,
          url: objectUrl,
          error: null,
        })
      } catch {
        if (isCancelled) return

        setState({
          examination,
          annotations,
          measurement,
          url: null,
          error: 'Unable to generate the annotated image preview.',
        })
      }
    }

    void generatePreview()

    return () => {
      isCancelled = true

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [examination, annotations, measurement])

  const currentState =
    state?.examination === examination &&
    state.annotations === annotations &&
    state.measurement === measurement
      ? state
      : null

  return {
    url: currentState?.url ?? null,
    error: currentState?.error ?? null,
    isLoading: measurement.status === 'ready' && currentState === null,
  }
}
