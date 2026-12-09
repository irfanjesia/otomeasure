import { useMemo } from 'react'

import { calculateMeasurement } from '../utils/measurement'

import type { Annotation } from '../types/annotation'
import type { MeasurementResult } from '../types/measurement'

export function useMeasurement(
  annotations: Annotation[],
  imageWidth: number,
  imageHeight: number,
): MeasurementResult {
  return useMemo(
    () => calculateMeasurement(annotations, imageWidth, imageHeight),
    [annotations, imageWidth, imageHeight],
  )
}
