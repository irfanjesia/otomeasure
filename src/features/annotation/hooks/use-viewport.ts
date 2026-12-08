import { useState } from 'react'

import { DEFAULT_ZOOM, ZOOM_FACTOR } from '../constants/annotation'

import type { Point, ViewportTransform } from '../types/annotation'

import { clampZoom, getFitToViewTransform, getZoomedTransform } from '../utils/viewport'

interface UseViewportOptions {
  width: number
  height: number
  imageWidth: number
  imageHeight: number
}

interface ViewportState {
  zoom: number
  imageOffset: Point
}

const INITIAL_VIEWPORT: ViewportState = {
  zoom: DEFAULT_ZOOM,
  imageOffset: { x: 0, y: 0 },
}

export function useViewport({ width, height, imageWidth, imageHeight }: UseViewportOptions) {
  const [viewport, setViewport] = useState<ViewportState>(INITIAL_VIEWPORT)

  const fitTransform = getFitToViewTransform(width, height, imageWidth, imageHeight)

  const canTransform =
    width > 0 && height > 0 && Number.isFinite(fitTransform.scale) && fitTransform.scale > 0

  function getTransform(state: ViewportState): ViewportTransform {
    const scale = fitTransform.scale * state.zoom

    return {
      scale,
      position: {
        x: (width - imageWidth * scale) / 2 + state.imageOffset.x * scale,
        y: (height - imageHeight * scale) / 2 + state.imageOffset.y * scale,
      },
    }
  }

  const transform = getTransform(viewport)

  function zoomBy(factor: number, anchor?: Point) {
    if (!canTransform || !Number.isFinite(factor) || factor <= 0) return

    const zoomAnchor = anchor ?? {
      x: width / 2,
      y: height / 2,
    }

    setViewport((previous) => {
      const nextZoom = clampZoom(previous.zoom * factor)

      if (nextZoom === previous.zoom) return previous

      const nextTransform = getZoomedTransform(
        getTransform(previous),
        fitTransform.scale * nextZoom,
        zoomAnchor,
      )

      const nextScale = nextTransform.scale

      return {
        zoom: nextZoom,
        imageOffset: {
          x: (nextTransform.position.x - (width - imageWidth * nextScale) / 2) / nextScale,
          y: (nextTransform.position.y - (height - imageHeight * nextScale) / 2) / nextScale,
        },
      }
    })
  }

  function zoomIn() {
    zoomBy(ZOOM_FACTOR)
  }

  function zoomOut() {
    zoomBy(1 / ZOOM_FACTOR)
  }

  function panBy(delta: Point) {
    if (!canTransform || !Number.isFinite(delta.x) || !Number.isFinite(delta.y)) return

    setViewport((previous) => {
      const scale = fitTransform.scale * previous.zoom

      return {
        ...previous,
        imageOffset: {
          x: previous.imageOffset.x + delta.x / scale,
          y: previous.imageOffset.y + delta.y / scale,
        },
      }
    })
  }

  function resetViewport() {
    setViewport(INITIAL_VIEWPORT)
  }

  return {
    zoom: viewport.zoom,
    transform,
    zoomBy,
    zoomIn,
    zoomOut,
    panBy,
    resetViewport,
  }
}
