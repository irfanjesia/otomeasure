import type { Annotation } from '../types/annotation'
import type { MeasurementIssue } from '../types/measurement'

const areaFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
})

const percentageFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatArea(area: number): string {
  if (area > 0 && area < 0.01) {
    return '<0.01 px²'
  }

  return `${areaFormatter.format(area)} px²`
}

export function formatPercentage(percentage: number): string {
  if (percentage > 0 && percentage < 0.01) {
    return '<0.01%'
  }

  if (percentage < 100 && percentage > 99.99) {
    return '>99.99%'
  }

  return `${percentageFormatter.format(percentage)}%`
}

export function getAnnotationLabel(annotationId: string, annotations: Annotation[]): string {
  const annotation = annotations.find((item) => item.id === annotationId)

  if (!annotation) return 'Unknown annotation'

  if (annotation.target === 'membrane') {
    return 'Tympanic membrane'
  }

  const perforations = annotations.filter((item) => item.target === 'perforation')

  const index = perforations.findIndex((item) => item.id === annotationId)

  return `Perforation ${String(index + 1).padStart(2, '0')}`
}

export function getMeasurementIssueAnnotationIds(issue: MeasurementIssue): string[] {
  switch (issue.type) {
    case 'invalid-annotation':
    case 'perforation-outside-membrane':
    case 'uncertain-containment':
      return [issue.annotationId]

    case 'overlapping-perforations':
    case 'uncertain-overlap':
      return issue.annotationIds

    case 'multiple-membranes':
    case 'perforated-area-exceeds-membrane':
      return []
  }
}

export function getMeasurementIssueMessage(
  issue: MeasurementIssue,
  annotations: Annotation[],
): string {
  const getLabel = (id: string) => getAnnotationLabel(id, annotations)

  switch (issue.type) {
    case 'invalid-annotation': {
      const label = getLabel(issue.annotationId)

      switch (issue.error) {
        case 'invalid-geometry':
          return `${label} does not enclose a valid measurable area.`

        case 'outside-image':
          return `${label} extends outside the image.`

        case 'self-intersection':
          return `${label} has a self-intersecting boundary.`
      }

      break
    }

    case 'multiple-membranes':
      return 'Only one tympanic membrane annotation is allowed.'

    case 'perforation-outside-membrane':
      return `${getLabel(issue.annotationId)} extends outside the tympanic membrane.`

    case 'overlapping-perforations':
      return `${getLabel(issue.annotationIds[0])} and ${getLabel(issue.annotationIds[1])} overlap or touch.`

    case 'uncertain-containment':
      return `Containment of ${getLabel(issue.annotationId)} cannot be verified near the membrane boundary.`

    case 'uncertain-overlap':
      return `The separation between ${getLabel(issue.annotationIds[0])} and ${getLabel(issue.annotationIds[1])} cannot be verified.`

    case 'perforated-area-exceeds-membrane':
      return 'The total perforated area exceeds the tympanic membrane area.'
  }

  return 'The annotation geometry could not be validated.'
}
