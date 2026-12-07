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

export function getPolygonArea(points: Point[]): number {
  if (points.length < 3) return 0

  let area = 0

  for (let index = 0; index < points.length; index++) {
    const current = points[index]
    const next = points[(index + 1) % points.length]

    area += current.x * next.y - next.x * current.y
  }

  return Math.abs(area) / 2
}
