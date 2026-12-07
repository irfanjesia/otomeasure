import type { ViewportTransform } from '../types/annotation'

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
