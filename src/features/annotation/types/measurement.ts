import type { AnnotationRelationshipIssue } from '../utils/annotation-relationships'
import type { GeometryValidationError } from '../utils/geometry-validation'

export interface PerforationMeasurement {
  annotationId: string
  area: number
  percentage: number
}

export interface MeasurementData {
  membraneArea: number
  perforatedArea: number
  remainingArea: number
  perforationPercentage: number
  remainingPercentage: number
  perforationCount: number
  perforations: PerforationMeasurement[]
}

export type MeasurementIssue =
  | {
      type: 'invalid-annotation'
      annotationId: string
      error: GeometryValidationError
    }
  | {
      type: 'multiple-membranes'
    }
  | {
      type: 'perforated-area-exceeds-membrane'
    }
  | AnnotationRelationshipIssue

export type MeasurementResult =
  | {
      status: 'awaiting-membrane'
    }
  | {
      status: 'awaiting-perforation'
    }
  | {
      status: 'invalid'
      issues: MeasurementIssue[]
    }
  | {
      status: 'ready'
      data: MeasurementData
    }
