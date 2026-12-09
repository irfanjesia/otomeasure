import { doSegmentsIntersect, isPointOnSegment, normalizeBoundary } from './geometry-validation'

import type { Annotation, Point } from '../types/annotation'

const ELLIPSE_SEGMENTS = 256
const PARAMETER_EPSILON = 1e-12

type PointLocation = 'inside' | 'outside' | 'boundary'

interface BoundaryApproximation {
  inner: Point[]
  outer: Point[]
}

export type AnnotationRelationshipIssue =
  | {
      type: 'perforation-outside-membrane'
      annotationId: string
    }
  | {
      type: 'overlapping-perforations'
      annotationIds: [string, string]
    }
  | {
      type: 'uncertain-containment'
      annotationId: string
    }
  | {
      type: 'uncertain-overlap'
      annotationIds: [string, string]
    }

function subtract(first: Point, second: Point): Point {
  return {
    x: first.x - second.x,
    y: first.y - second.y,
  }
}

function cross(first: Point, second: Point): number {
  return first.x * second.y - first.y * second.x
}

function interpolate(start: Point, end: Point, parameter: number): Point {
  return {
    x: start.x + (end.x - start.x) * parameter,
    y: start.y + (end.y - start.y) * parameter,
  }
}

function getBoundaryApproximation(annotation: Annotation): BoundaryApproximation {
  if (annotation.type !== 'ellipse') {
    const boundary = normalizeBoundary(annotation.points)

    return {
      inner: boundary,
      outer: boundary,
    }
  }

  const { center, radiusX, radiusY } = annotation

  const outerScale = 1 / Math.cos(Math.PI / ELLIPSE_SEGMENTS)

  const inner: Point[] = []
  const outer: Point[] = []

  for (let index = 0; index < ELLIPSE_SEGMENTS; index++) {
    const angle = (index / ELLIPSE_SEGMENTS) * Math.PI * 2

    const x = radiusX * Math.cos(angle)
    const y = radiusY * Math.sin(angle)

    inner.push({
      x: center.x + x,
      y: center.y + y,
    })

    outer.push({
      x: center.x + x * outerScale,
      y: center.y + y * outerScale,
    })
  }

  return { inner, outer }
}

export function getPointLocation(point: Point, boundary: Point[]): PointLocation {
  if (boundary.length < 3) return 'outside'

  let inside = false

  for (let index = 0; index < boundary.length; index++) {
    const start = boundary[index]
    const end = boundary[(index + 1) % boundary.length]

    if (isPointOnSegment(point, start, end)) {
      return 'boundary'
    }

    const crossesHorizontalRay = start.y > point.y !== end.y > point.y

    if (!crossesHorizontalRay) continue

    const intersectionX = start.x + ((point.y - start.y) * (end.x - start.x)) / (end.y - start.y)

    if (point.x < intersectionX) {
      inside = !inside
    }
  }

  return inside ? 'inside' : 'outside'
}

function getSegmentIntersectionParameters(start: Point, end: Point, boundary: Point[]): number[] {
  const direction = subtract(end, start)

  const lengthSquared = direction.x * direction.x + direction.y * direction.y

  if (lengthSquared === 0) {
    return [0, 1]
  }

  const parameters = [0, 1]

  function addParameter(parameter: number) {
    if (!Number.isFinite(parameter)) return

    if (parameter >= -PARAMETER_EPSILON && parameter <= 1 + PARAMETER_EPSILON) {
      parameters.push(Math.max(0, Math.min(1, parameter)))
    }
  }

  function addPointParameter(point: Point) {
    if (!isPointOnSegment(point, start, end)) return

    const offset = subtract(point, start)

    addParameter((offset.x * direction.x + offset.y * direction.y) / lengthSquared)
  }

  for (let index = 0; index < boundary.length; index++) {
    const edgeStart = boundary[index]
    const edgeEnd = boundary[(index + 1) % boundary.length]

    if (!doSegmentsIntersect(start, end, edgeStart, edgeEnd)) {
      continue
    }

    const edgeDirection = subtract(edgeEnd, edgeStart)

    const denominator = cross(direction, edgeDirection)

    if (denominator !== 0) {
      const offset = subtract(edgeStart, start)

      addParameter(cross(offset, edgeDirection) / denominator)
    }

    addPointParameter(edgeStart)
    addPointParameter(edgeEnd)
  }

  return parameters.sort((first, second) => first - second)
}

function isSegmentInsideBoundary(start: Point, end: Point, boundary: Point[]): boolean {
  const parameters = getSegmentIntersectionParameters(start, end, boundary)

  for (let index = 0; index < parameters.length - 1; index++) {
    const first = parameters[index]
    const second = parameters[index + 1]

    if (second - first <= PARAMETER_EPSILON) continue

    const midpoint = interpolate(start, end, (first + second) / 2)

    if (getPointLocation(midpoint, boundary) === 'outside') {
      return false
    }
  }

  return true
}

export function isBoundaryContained(inner: Point[], outer: Point[]): boolean {
  if (inner.length < 3 || outer.length < 3) {
    return false
  }

  for (const point of inner) {
    if (getPointLocation(point, outer) === 'outside') {
      return false
    }
  }

  for (let index = 0; index < inner.length; index++) {
    const start = inner[index]
    const end = inner[(index + 1) % inner.length]

    if (!isSegmentInsideBoundary(start, end, outer)) {
      return false
    }
  }

  return true
}

export function doBoundariesOverlap(first: Point[], second: Point[]): boolean {
  if (first.length < 3 || second.length < 3) {
    return false
  }

  for (let firstIndex = 0; firstIndex < first.length; firstIndex++) {
    const firstStart = first[firstIndex]
    const firstEnd = first[(firstIndex + 1) % first.length]

    for (let secondIndex = 0; secondIndex < second.length; secondIndex++) {
      const secondStart = second[secondIndex]
      const secondEnd = second[(secondIndex + 1) % second.length]

      if (doSegmentsIntersect(firstStart, firstEnd, secondStart, secondEnd)) {
        return true
      }
    }
  }

  // Boundaries can overlap without intersecting edges
  // when one is completely contained inside the other.
  return (
    getPointLocation(first[0], second) !== 'outside' ||
    getPointLocation(second[0], first) !== 'outside'
  )
}

export function validateAnnotationRelationships(
  membrane: Annotation,
  perforations: Annotation[],
): AnnotationRelationshipIssue[] {
  const issues: AnnotationRelationshipIssue[] = []

  const membraneBoundary = getBoundaryApproximation(membrane)

  const perforationBoundaries = perforations.map((annotation) => ({
    id: annotation.id,
    boundary: getBoundaryApproximation(annotation),
  }))

  for (const perforation of perforationBoundaries) {
    const { id, boundary } = perforation

    const isDefinitelyContained = isBoundaryContained(boundary.outer, membraneBoundary.inner)

    if (isDefinitelyContained) continue

    const isPossiblyContained = isBoundaryContained(boundary.inner, membraneBoundary.outer)

    issues.push({
      type: isPossiblyContained ? 'uncertain-containment' : 'perforation-outside-membrane',
      annotationId: id,
    })
  }

  for (let firstIndex = 0; firstIndex < perforationBoundaries.length; firstIndex++) {
    const first = perforationBoundaries[firstIndex]

    for (
      let secondIndex = firstIndex + 1;
      secondIndex < perforationBoundaries.length;
      secondIndex++
    ) {
      const second = perforationBoundaries[secondIndex]

      const annotationIds: [string, string] = [first.id, second.id]

      if (doBoundariesOverlap(first.boundary.inner, second.boundary.inner)) {
        issues.push({
          type: 'overlapping-perforations',
          annotationIds,
        })

        continue
      }

      if (doBoundariesOverlap(first.boundary.outer, second.boundary.outer)) {
        issues.push({
          type: 'uncertain-overlap',
          annotationIds,
        })
      }
    }
  }

  return issues
}
