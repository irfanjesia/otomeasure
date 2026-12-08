import type { Annotation } from '../types/annotation'

import type {
  MeasurementIssue,
  MeasurementResult,
  PerforationMeasurement,
} from '../types/measurement'

import { validateAnnotationRelationships } from './annotation-relationships'
import { getAnnotationArea } from './geometry'
import { validateAnnotationGeometry } from './geometry-validation'

const AREA_RELATIVE_EPSILON = 1e-10

export function calculateMeasurement(
  annotations: Annotation[],
  imageWidth: number,
  imageHeight: number,
): MeasurementResult {
  const membranes = annotations.filter((annotation) => annotation.target === 'membrane')

  const perforations = annotations.filter((annotation) => annotation.target === 'perforation')

  if (membranes.length === 0) {
    return {
      status: 'awaiting-membrane',
    }
  }

  if (membranes.length > 1) {
    return {
      status: 'invalid',
      issues: [
        {
          type: 'multiple-membranes',
        },
      ],
    }
  }

  const membrane = membranes[0]

  const issues: MeasurementIssue[] = []

  // Validate each annotation independently.
  for (const annotation of annotations) {
    const validation = validateAnnotationGeometry(annotation, imageWidth, imageHeight)

    if (!validation.isValid) {
      issues.push({
        type: 'invalid-annotation',
        annotationId: annotation.id,
        error: validation.error,
      })
    }
  }

  if (issues.length > 0) {
    return {
      status: 'invalid',
      issues,
    }
  }

  if (perforations.length === 0) {
    return {
      status: 'awaiting-perforation',
    }
  }

  // Validate containment and relationships between annotations.
  const relationshipIssues = validateAnnotationRelationships(membrane, perforations)

  if (relationshipIssues.length > 0) {
    return {
      status: 'invalid',
      issues: relationshipIssues,
    }
  }

  const membraneArea = getAnnotationArea(membrane)

  const perforationAreas = perforations.map((annotation) => ({
    annotationId: annotation.id,
    area: getAnnotationArea(annotation),
  }))

  const totalPerforationArea = perforationAreas.reduce(
    (total, perforation) => total + perforation.area,
    0,
  )

  const areaTolerance = membraneArea * AREA_RELATIVE_EPSILON

  if (
    !Number.isFinite(totalPerforationArea) ||
    totalPerforationArea > membraneArea + areaTolerance
  ) {
    return {
      status: 'invalid',
      issues: [
        {
          type: 'perforated-area-exceeds-membrane',
        },
      ],
    }
  }

  // Correct negligible floating-point overshoot only.
  const perforatedArea = Math.min(totalPerforationArea, membraneArea)

  const remainingArea = membraneArea - perforatedArea

  const perforationPercentage = (perforatedArea / membraneArea) * 100

  const remainingPercentage = 100 - perforationPercentage

  const perforationMeasurements: PerforationMeasurement[] = perforationAreas.map(
    ({ annotationId, area }) => ({
      annotationId,
      area,
      percentage: (area / membraneArea) * 100,
    }),
  )

  return {
    status: 'ready',
    data: {
      membraneArea,
      perforatedArea,
      remainingArea,
      perforationPercentage,
      remainingPercentage,
      perforationCount: perforations.length,
      perforations: perforationMeasurements,
    },
  }
}
