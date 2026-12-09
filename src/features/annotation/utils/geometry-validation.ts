import { getAnnotationBounds, hasValidAnnotationGeometry } from './geometry'

import type { Annotation, Point } from '../types/annotation'

const GEOMETRY_EPSILON = 1e-6

export type GeometryValidationError = 'invalid-geometry' | 'outside-image' | 'self-intersection'

export type GeometryValidationResult =
  | { isValid: true }
  | {
      isValid: false
      error: GeometryValidationError
    }

function arePointsEqual(first: Point, second: Point): boolean {
  return (
    Math.abs(first.x - second.x) <= GEOMETRY_EPSILON &&
    Math.abs(first.y - second.y) <= GEOMETRY_EPSILON
  )
}

export function normalizeBoundary(points: Point[]): Point[] {
  const normalized: Point[] = []

  for (const point of points) {
    const previous = normalized[normalized.length - 1]

    if (!previous || !arePointsEqual(previous, point)) {
      normalized.push(point)
    }
  }

  if (normalized.length > 1 && arePointsEqual(normalized[0], normalized[normalized.length - 1])) {
    normalized.pop()
  }

  return normalized
}

function getOrientation(first: Point, second: Point, third: Point): number {
  const dx = second.x - first.x
  const dy = second.y - first.y

  const cross = dx * (third.y - first.y) - dy * (third.x - first.x)

  const tolerance = GEOMETRY_EPSILON * Math.hypot(dx, dy)

  if (Math.abs(cross) <= tolerance) {
    return 0
  }

  return cross > 0 ? 1 : -1
}

export function isPointOnSegment(point: Point, start: Point, end: Point): boolean {
  return (
    point.x >= Math.min(start.x, end.x) - GEOMETRY_EPSILON &&
    point.x <= Math.max(start.x, end.x) + GEOMETRY_EPSILON &&
    point.y >= Math.min(start.y, end.y) - GEOMETRY_EPSILON &&
    point.y <= Math.max(start.y, end.y) + GEOMETRY_EPSILON &&
    getOrientation(start, end, point) === 0
  )
}

function doSegmentBoundsOverlap(
  firstStart: Point,
  firstEnd: Point,
  secondStart: Point,
  secondEnd: Point,
): boolean {
  return (
    Math.max(firstStart.x, firstEnd.x) + GEOMETRY_EPSILON >= Math.min(secondStart.x, secondEnd.x) &&
    Math.max(secondStart.x, secondEnd.x) + GEOMETRY_EPSILON >= Math.min(firstStart.x, firstEnd.x) &&
    Math.max(firstStart.y, firstEnd.y) + GEOMETRY_EPSILON >= Math.min(secondStart.y, secondEnd.y) &&
    Math.max(secondStart.y, secondEnd.y) + GEOMETRY_EPSILON >= Math.min(firstStart.y, firstEnd.y)
  )
}

export function doSegmentsIntersect(
  firstStart: Point,
  firstEnd: Point,
  secondStart: Point,
  secondEnd: Point,
): boolean {
  if (!doSegmentBoundsOverlap(firstStart, firstEnd, secondStart, secondEnd)) {
    return false
  }

  const firstOrientation = getOrientation(firstStart, firstEnd, secondStart)

  const secondOrientation = getOrientation(firstStart, firstEnd, secondEnd)

  const thirdOrientation = getOrientation(secondStart, secondEnd, firstStart)

  const fourthOrientation = getOrientation(secondStart, secondEnd, firstEnd)

  if (firstOrientation * secondOrientation < 0 && thirdOrientation * fourthOrientation < 0) {
    return true
  }

  return (
    (firstOrientation === 0 && isPointOnSegment(secondStart, firstStart, firstEnd)) ||
    (secondOrientation === 0 && isPointOnSegment(secondEnd, firstStart, firstEnd)) ||
    (thirdOrientation === 0 && isPointOnSegment(firstStart, secondStart, secondEnd)) ||
    (fourthOrientation === 0 && isPointOnSegment(firstEnd, secondStart, secondEnd))
  )
}

export function hasSelfIntersection(points: Point[]): boolean {
  const boundary = normalizeBoundary(points)
  const count = boundary.length

  if (count < 3) return false

  for (let firstIndex = 0; firstIndex < count; firstIndex++) {
    const firstStart = boundary[firstIndex]
    const firstEnd = boundary[(firstIndex + 1) % count]

    const nextPoint = boundary[(firstIndex + 2) % count]

    // Adjacent segments may share an endpoint,
    // but must not overlap by doubling back.
    if (
      isPointOnSegment(nextPoint, firstStart, firstEnd) ||
      isPointOnSegment(firstStart, firstEnd, nextPoint)
    ) {
      return true
    }

    for (let secondIndex = firstIndex + 1; secondIndex < count; secondIndex++) {
      const areAdjacent =
        secondIndex === firstIndex + 1 || (firstIndex === 0 && secondIndex === count - 1)

      if (areAdjacent) continue

      const secondStart = boundary[secondIndex]
      const secondEnd = boundary[(secondIndex + 1) % count]

      if (doSegmentsIntersect(firstStart, firstEnd, secondStart, secondEnd)) {
        return true
      }
    }
  }

  return false
}

export function isAnnotationInsideImage(
  annotation: Annotation,
  imageWidth: number,
  imageHeight: number,
): boolean {
  const bounds = getAnnotationBounds(annotation)

  return (
    Number.isFinite(imageWidth) &&
    Number.isFinite(imageHeight) &&
    imageWidth > 0 &&
    imageHeight > 0 &&
    bounds.x >= -GEOMETRY_EPSILON &&
    bounds.y >= -GEOMETRY_EPSILON &&
    bounds.x + bounds.width <= imageWidth + GEOMETRY_EPSILON &&
    bounds.y + bounds.height <= imageHeight + GEOMETRY_EPSILON
  )
}

export function validateAnnotationGeometry(
  annotation: Annotation,
  imageWidth: number,
  imageHeight: number,
): GeometryValidationResult {
  if (annotation.type !== 'ellipse') {
    const boundary = normalizeBoundary(annotation.points)

    if (
      boundary.length >= 3 &&
      boundary.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y)) &&
      hasSelfIntersection(boundary)
    ) {
      return {
        isValid: false,
        error: 'self-intersection',
      }
    }
  }

  if (!hasValidAnnotationGeometry(annotation)) {
    return {
      isValid: false,
      error: 'invalid-geometry',
    }
  }

  if (!isAnnotationInsideImage(annotation, imageWidth, imageHeight)) {
    return {
      isValid: false,
      error: 'outside-image',
    }
  }

  return {
    isValid: true,
  }
}
