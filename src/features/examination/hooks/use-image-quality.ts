import { useEffect, useState } from 'react'

import { assessExaminationImageQuality } from '../utils/image-quality'

import type { ExaminationImageSource } from '../types/examination'
import type { ImageQualityMetrics } from '../types/image-quality'

interface ImageQualityState {
  file: File
  width: number
  height: number
  metrics: ImageQualityMetrics | null
}

export function useImageQuality(image: ExaminationImageSource) {
  const { file, width, height } = image

  const [state, setState] = useState<ImageQualityState | null>(null)

  useEffect(() => {
    let isCancelled = false

    async function assessImage() {
      try {
        const metrics = await assessExaminationImageQuality({ file, width, height })

        if (!isCancelled) {
          setState({ file, width, height, metrics })
        }
      } catch {
        if (!isCancelled) {
          setState({ file, width, height, metrics: null })
        }
      }
    }

    void assessImage()

    return () => {
      isCancelled = true
    }
  }, [file, width, height])

  // Never display a result for a previous file, even before effect cleanup runs.
  const currentState =
    state?.file === file && state.width === width && state.height === height ? state : null

  return {
    metrics: currentState?.metrics ?? null,
    isLoading: currentState === null,
  }
}
