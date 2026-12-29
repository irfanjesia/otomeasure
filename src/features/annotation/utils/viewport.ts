import { MAX_ZOOM, MIN_ZOOM } from '../constants/annotation'

import type { Point, ViewportTransform } from '../types/annotation'

const VIEWPORT_PADDING = 24

export function getFitToViewTransform(
  containerWidth: number,
  containerHeight: number,
  imageWidth: number,
  imageHeight: number,
): ViewportTransform {
  const padding = Math.min(VIEWPORT_PADDING, Math.min(containerWidth, containerHeight) * 0.05)

  const availableWidth = Math.max(containerWidth - padding * 2, 1)
  const availableHeight = Math.max(containerHeight - padding * 2, 1)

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

export function clientToScreenPoint(
  point: Point,
  bounds: Pick<DOMRectReadOnly, 'left' | 'top' | 'width' | 'height'>,
  width: number,
  height: number,
): Point | null {
  if (
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y) ||
    !Number.isFinite(bounds.left) ||
    !Number.isFinite(bounds.top) ||
    !Number.isFinite(bounds.width) ||
    !Number.isFinite(bounds.height) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    bounds.width <= 0 ||
    bounds.height <= 0 ||
    width <= 0 ||
    height <= 0
  ) {
    return null
  }

  const x = (point.x - bounds.left) * (width / bounds.width)
  const y = (point.y - bounds.top) * (height / bounds.height)

  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null
}

export function getPointerScreenPoint(
  event: {
    clientX: number
    clientY: number
    currentTarget: HTMLElement
  },
  width: number,
  height: number,
): Point | null {
  return clientToScreenPoint(
    {
      x: event.clientX,
      y: event.clientY,
    },
    event.currentTarget.getBoundingClientRect(),
    width,
    height,
  )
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
