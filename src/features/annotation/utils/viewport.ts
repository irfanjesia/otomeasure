import { MAX_ZOOM, MIN_ZOOM } from '../constants/annotation'

import type { Point, ViewportTransform } from '../types/annotation'

const VIEWPORT_PADDING = 24

export function getFitToViewTransform(
  containerWidth: number,
  containerHeight: number,
  imageWidth: number,
  imageHeight: number,
): ViewportTransform {
  const availableWidth = Math.max(containerWidth - VIEWPORT_PADDING * 2, 1)

  const availableHeight = Math.max(containerHeight - VIEWPORT_PADDING * 2, 1)

  const scale = Math.min(availableWidth / imageWidth, availableHeight / imageHeight)

  return {
    scale,
    position: {
      x: (containerWidth - imageWidth * scale) / 2,
      y: (containerHeight - imageHeight * scale) / 2,
    },
  }
}

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
}

export function screenToImagePoint(point: Point, transform: ViewportTransform): Point {
  return {
    x: (point.x - transform.position.x) / transform.scale,
    y: (point.y - transform.position.y) / transform.scale,
  }
}

export function imageToScreenPoint(point: Point, transform: ViewportTransform): Point {
  return {
    x: point.x * transform.scale + transform.position.x,
    y: point.y * transform.scale + transform.position.y,
  }
}

export function getZoomedTransform(
  transform: ViewportTransform,
  nextScale: number,
  anchor: Point,
): ViewportTransform {
  const imagePoint = screenToImagePoint(anchor, transform)

  return {
    scale: nextScale,
    position: {
      x: anchor.x - imagePoint.x * nextScale,
      y: anchor.y - imagePoint.y * nextScale,
    },
  }
}
