import {
  DEFAULT_MAGNIFIER_SETTINGS,
  MAGNIFIER_DIAMETER,
  MAGNIFIER_POINTER_OFFSET,
  MAGNIFIER_VIEWPORT_PADDING,
  MAGNIFIER_ZOOM_OPTIONS,
} from '../constants/magnifier'

import type {
  MagnifierBounds,
  MagnifierPosition,
  MagnifierSettings,
  MagnifierZoom,
} from '../types/magnifier'

export function createMagnifierSettings(): MagnifierSettings {
  return { ...DEFAULT_MAGNIFIER_SETTINGS }
}

export function isMagnifierZoom(value: number): value is MagnifierZoom {
  return MAGNIFIER_ZOOM_OPTIONS.some((zoom) => zoom === value)
}

export function getMagnifierScale(viewportScale: number, zoom: MagnifierZoom): number {
  if (!Number.isFinite(viewportScale) || viewportScale <= 0) {
    throw new Error('Invalid viewport scale.')
  }

  return viewportScale * zoom
}

export function getMagnifierImagePosition(
  pointer: MagnifierPosition,
  viewportPosition: MagnifierPosition,
  viewportScale: number,
): MagnifierPosition {
  if (!Number.isFinite(viewportScale) || viewportScale <= 0) {
    throw new Error('Invalid viewport scale.')
  }

  return {
    x: (pointer.x - viewportPosition.x) / viewportScale,
    y: (pointer.y - viewportPosition.y) / viewportScale,
  }
}

export function isMagnifierPointInsideImage(
  point: MagnifierPosition,
  imageBounds: MagnifierBounds,
): boolean {
  return point.x >= 0 && point.y >= 0 && point.x < imageBounds.width && point.y < imageBounds.height
}

export function getMagnifierPosition(
  pointer: MagnifierPosition,
  viewportBounds: MagnifierBounds,
): MagnifierPosition | null {
  const diameter = MAGNIFIER_DIAMETER
  const padding = MAGNIFIER_VIEWPORT_PADDING
  const offset = MAGNIFIER_POINTER_OFFSET

  if (
    viewportBounds.width < diameter + padding * 2 ||
    viewportBounds.height < diameter + padding * 2
  ) {
    return null
  }

  const right = pointer.x + offset
  const left = pointer.x - diameter - offset

  const below = pointer.y + offset
  const above = pointer.y - diameter - offset

  const preferredX = right + diameter <= viewportBounds.width - padding ? right : left

  const preferredY = above >= padding ? above : below

  return {
    x: Math.max(padding, Math.min(preferredX, viewportBounds.width - diameter - padding)),
    y: Math.max(padding, Math.min(preferredY, viewportBounds.height - diameter - padding)),
  }
}
