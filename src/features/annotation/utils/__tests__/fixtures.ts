import type { Annotation, AnnotationTarget, Point } from '../../types/annotation'

export function createPolygon(
  id: string,
  target: AnnotationTarget,
  points: Point[],
  type: 'polygon' | 'freehand' = 'polygon',
): Annotation {
  return {
    id,
    target,
    type,
    points,
  }
}

export function createRectangle(
  id: string,
  target: AnnotationTarget,
  x: number,
  y: number,
  width: number,
  height: number,
): Annotation {
  return createPolygon(id, target, [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height },
  ])
}

export function createEllipse(
  id: string,
  target: AnnotationTarget,
  x: number,
  y: number,
  radiusX: number,
  radiusY = radiusX,
): Annotation {
  return {
    id,
    target,
    type: 'ellipse',
    center: { x, y },
    radiusX,
    radiusY,
  }
}
