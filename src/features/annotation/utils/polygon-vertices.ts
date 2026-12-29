import { getPointDistance } from './geometry'
import { normalizeBoundary, validateAnnotationGeometry } from './geometry-validation'

import type { Annotation, Point } from '../types/annotation'

const INSERTION_HANDLE_SPACING = 26

export interface PolygonVertexSelection {
  annotation: Annotation
  index: number
}

interface PolygonInsertionHandle {
  edgeIndex: number
  point: Point
}

export function resolvePolygonVertexIndex(
  annotation: Annotation | null,
  selection: PolygonVertexSelection | null,
): number | null {
  if (
    annotation?.type !== 'polygon' ||
    !selection ||
    selection.annotation !== annotation ||
    !Number.isInteger(selection.index) ||
    selection.index < 0 ||
    selection.index >= annotation.points.length
  ) {
    return null
  }

  return selection.index
}

export function getPolygonInsertionHandles(
  annotation: Annotation,
  scale: number,
): PolygonInsertionHandle[] {
  if (annotation.type !== 'polygon' || !Number.isFinite(scale) || scale <= 0) return []

  const handles: PolygonInsertionHandle[] = []

  // Reserve enough screen space to keep insertion and vertex hit targets distinct.
  const minimumDistance = INSERTION_HANDLE_SPACING / scale

  for (let edgeIndex = 0; edgeIndex < annotation.points.length; edgeIndex++) {
    const point = getPolygonEdgeMidpoint(annotation, edgeIndex)

    if (
      !point ||
      annotation.points.some((vertex) => getPointDistance(point, vertex) < minimumDistance) ||
      handles.some((handle) => getPointDistance(point, handle.point) < minimumDistance)
    ) {
      continue
    }

    handles.push({ edgeIndex, point })
  }

  return handles
}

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
