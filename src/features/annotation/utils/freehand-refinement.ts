import { getPointDistance } from './geometry'
import { normalizeBoundary, validateAnnotationGeometry } from './geometry-validation'

import type { Annotation, Point } from '../types/annotation'

const HIT_DISTANCE = 18
const REFINEMENT_RADIUS = 48
const EPSILON = 1e-6

export interface FreehandRefinementAnchor {
  edgeIndex: number
  fraction: number
  point: Point
}

export function getFreehandRefinementAnchor(
  annotation: Annotation,
  point: Point,
  scale: number,
): FreehandRefinementAnchor | null {
  if (
    annotation.type !== 'freehand' ||
    annotation.points.length < 3 ||
    ![point.x, point.y, scale].every(Number.isFinite) ||
    scale <= 0
  ) {
    return null
  }

  let nearest: FreehandRefinementAnchor | null = null
  let nearestDistance = HIT_DISTANCE / scale

  for (let edgeIndex = 0; edgeIndex < annotation.points.length; edgeIndex++) {
    const start = annotation.points[edgeIndex]
    const end = annotation.points[(edgeIndex + 1) % annotation.points.length]
    const length = getPointDistance(start, end)

    if (!Number.isFinite(length) || length <= EPSILON) continue

    const dx = (end.x - start.x) / length
    const dy = (end.y - start.y) / length
    const along = (point.x - start.x) * dx + (point.y - start.y) * dy
    const fraction = Math.max(0, Math.min(1, along / length))
    const projection = {
      x: start.x + (end.x - start.x) * fraction,
      y: start.y + (end.y - start.y) * fraction,
    }
    const distance = getPointDistance(point, projection)

    if (Number.isFinite(distance) && distance <= nearestDistance) {
      nearest = { edgeIndex, fraction, point: projection }
      nearestDistance = distance
    }
  }

  return nearest
}

export function refineFreehandBoundary(
  annotation: Annotation,
  anchor: FreehandRefinementAnchor,
  delta: Point,
  scale: number,
  imageWidth: number,
  imageHeight: number,
): Annotation {
  if (
    annotation.type !== 'freehand' ||
    !Number.isInteger(anchor.edgeIndex) ||
    anchor.edgeIndex < 0 ||
    anchor.edgeIndex >= annotation.points.length ||
    ![anchor.fraction, delta.x, delta.y, scale].every(Number.isFinite) ||
    anchor.fraction < 0 ||
    anchor.fraction > 1 ||
    scale <= 0 ||
    (delta.x === 0 && delta.y === 0)
  ) {
    return annotation
  }

  const points = [...annotation.points]
  const start = points[anchor.edgeIndex]
  const endIndex = (anchor.edgeIndex + 1) % points.length
  const end = points[endIndex]
  const edgeLength = getPointDistance(start, end)

  if (!Number.isFinite(edgeLength) || edgeLength <= EPSILON) return annotation

  let anchorIndex = anchor.edgeIndex

  // An interior anchor is inserted only when a drag actually changes the boundary.
  // Its original position is exactly on the traced edge, not a smoothed approximation.
  if (anchor.fraction * edgeLength <= EPSILON) {
    anchorIndex = anchor.edgeIndex
  } else if ((1 - anchor.fraction) * edgeLength <= EPSILON) {
    anchorIndex = endIndex
  } else {
    anchorIndex = anchor.edgeIndex + 1
    points.splice(anchorIndex, 0, {
      x: start.x + (end.x - start.x) * anchor.fraction,
      y: start.y + (end.y - start.y) * anchor.fraction,
    })
  }

  const distances = [0]
  for (let index = 1; index < points.length; index++) {
    distances.push(distances[index - 1] + getPointDistance(points[index - 1], points[index]))
  }

  const perimeter =
    distances[distances.length - 1] + getPointDistance(points[points.length - 1], points[0])
  const radius = Math.min(REFINEMENT_RADIUS / scale, perimeter / 4)

  if (!Number.isFinite(radius) || radius <= EPSILON) return annotation

  const updatedPoints = points.map((point, index) => {
    const distance = Math.abs(distances[index] - distances[anchorIndex])
    const arcDistance = Math.min(distance, perimeter - distance)

    if (arcDistance >= radius) return point

    // Smooth falloff along the closed contour, never across nearby unrelated edges.
    const t = 1 - arcDistance / radius
    const weight = t * t * (3 - 2 * t)

    return { x: point.x + delta.x * weight, y: point.y + delta.y * weight }
  })

  const updated = { ...annotation, points: updatedPoints }

  if (
    normalizeBoundary(updatedPoints).length !== normalizeBoundary(points).length ||
    !validateAnnotationGeometry(updated, imageWidth, imageHeight).isValid
  ) {
    return annotation
  }

  return updated
}
