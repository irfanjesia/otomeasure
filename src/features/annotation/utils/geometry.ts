import type { Point } from '../types/annotation'

export function flattenPoints(points: Point[]): number[] {
  return points.flatMap(({ x, y }) => [x, y])
}

export function getPointDistance(first: Point, second: Point): number {
  return Math.hypot(second.x - first.x, second.y - first.y)
}

export function isPointInsideImage(point: Point, width: number, height: number): boolean {
  return point.x >= 0 && point.y >= 0 && point.x <= width && point.y <= height
}
