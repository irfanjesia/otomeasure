import { useMemo } from 'react'

import type { Annotation } from '../types/annotation'
import type { MeasurementResult } from '../types/measurement'

import { calculateMeasurement } from '../utils/measurement'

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
