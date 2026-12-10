import type { Point } from '../types/annotation'

export function getTouchMidpoint(first: Point, second: Point): Point {
  return {
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
  }
}

export function getTouchDistance(first: Point, second: Point): number {
  return Math.hypot(second.x - first.x, second.y - first.y)
}

export function getTouchDelta(previous: Point, current: Point): Point {
  return {
    x: current.x - previous.x,
    y: current.y - previous.y,
  }
}

export function getPinchScaleFactor(previousDistance: number, currentDistance: number): number {
  if (
    !Number.isFinite(previousDistance) ||
    !Number.isFinite(currentDistance) ||
    previousDistance <= 0 ||
    currentDistance <= 0
  ) {
    return 1
  }

  const factor = currentDistance / previousDistance

  return Number.isFinite(factor) && factor > 0 ? factor : 1
}
