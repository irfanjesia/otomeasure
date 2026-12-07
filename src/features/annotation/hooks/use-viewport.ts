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
  offset: Point
}

const INITIAL_VIEWPORT: ViewportState = {
  zoom: DEFAULT_ZOOM,
  offset: { x: 0, y: 0 },
}

export function useViewport({ width, height, imageWidth, imageHeight }: UseViewportOptions) {
  const [viewport, setViewport] = useState<ViewportState>(INITIAL_VIEWPORT)

  const fitTransform = getFitToViewTransform(width, height, imageWidth, imageHeight)

  function getTransform(state: ViewportState): ViewportTransform {
    const scale = fitTransform.scale * state.zoom

    return {
      scale,
      position: {
        x: (width - imageWidth * scale) / 2 + state.offset.x,
        y: (height - imageHeight * scale) / 2 + state.offset.y,
      },
    }
  }

  const transform = getTransform(viewport)

  function zoomBy(factor: number, anchor?: Point) {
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

      return {
        zoom: nextZoom,
        offset: {
          x: nextTransform.position.x - (width - imageWidth * nextTransform.scale) / 2,
          y: nextTransform.position.y - (height - imageHeight * nextTransform.scale) / 2,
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
    setViewport((previous) => ({
      ...previous,
      offset: {
        x: previous.offset.x + delta.x,
        y: previous.offset.y + delta.y,
      },
    }))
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
