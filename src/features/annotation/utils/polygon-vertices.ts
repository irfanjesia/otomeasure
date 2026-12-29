import { normalizeBoundary, validateAnnotationGeometry } from './geometry-validation'

import type { Annotation, Point } from '../types/annotation'

export function getPolygonEdgeMidpoint(annotation: Annotation, edgeIndex: number): Point | null {
  if (
    annotation.type !== 'polygon' ||
    annotation.points.length < 3 ||
    !Number.isInteger(edgeIndex) ||
    edgeIndex < 0 ||
    edgeIndex >= annotation.points.length
  ) {
    return null
  }

  const start = annotation.points[edgeIndex]
  const end = annotation.points[(edgeIndex + 1) % annotation.points.length]

  if (![start.x, start.y, end.x, end.y].every(Number.isFinite)) {
    return null
  }

  const midpoint = {
    x: start.x + (end.x - start.x) / 2,
    y: start.y + (end.y - start.y) / 2,
  }

  // A new vertex must be distinct from both endpoints.
  if (
    !Number.isFinite(midpoint.x) ||
    !Number.isFinite(midpoint.y) ||
    normalizeBoundary([start, midpoint, end]).length !== 3
  ) {
    return null
  }

  return midpoint
}

export function insertPolygonVertex(
  annotation: Annotation,
  edgeIndex: number,
  imageWidth: number,
  imageHeight: number,
): Annotation {
  if (annotation.type !== 'polygon') return annotation

  const midpoint = getPolygonEdgeMidpoint(annotation, edgeIndex)

  if (!midpoint) return annotation

  const points = [
    ...annotation.points.slice(0, edgeIndex + 1),
    midpoint,
    ...annotation.points.slice(edgeIndex + 1),
  ]

  const updated = { ...annotation, points }

  return validatePolygonEdit(annotation, updated, imageWidth, imageHeight)
}

export function removePolygonVertex(
  annotation: Annotation,
  vertexIndex: number,
  imageWidth: number,
  imageHeight: number,
): Annotation {
  if (
    annotation.type !== 'polygon' ||
    annotation.points.length <= 3 ||
    !Number.isInteger(vertexIndex) ||
    vertexIndex < 0 ||
    vertexIndex >= annotation.points.length
  ) {
    return annotation
  }

  const points = annotation.points.filter((_, index) => index !== vertexIndex)
  const updated = { ...annotation, points }

  return validatePolygonEdit(annotation, updated, imageWidth, imageHeight)
}

function validatePolygonEdit(
  original: Annotation,
  updated: Annotation,
  imageWidth: number,
  imageHeight: number,
): Annotation {
  if (
    updated.type !== 'polygon' ||
    normalizeBoundary(updated.points).length !== updated.points.length ||
    !validateAnnotationGeometry(updated, imageWidth, imageHeight).isValid
  ) {
    return original
  }

  return updated
}
