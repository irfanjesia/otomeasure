import { useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

import {
  createMagnifierSettings,
  getMagnifierImagePosition,
  getMagnifierPosition,
  isMagnifierPointInsideImage,
} from '../utils/magnifier'
import { getPointerScreenPoint } from '../utils/viewport'

import type { ViewportTransform } from '../types/annotation'
import type { MagnifierPosition, MagnifierZoom } from '../types/magnifier'

interface UseCanvasMagnifierOptions {
  canRender: boolean
  width: number
  height: number
  imageWidth: number
  imageHeight: number
  transform: ViewportTransform
}

export function useCanvasMagnifier({
  canRender,
  width,
  height,
  imageWidth,
  imageHeight,
  transform,
}: UseCanvasMagnifierOptions) {
  const [magnifierSettings, setMagnifierSettings] = useState(createMagnifierSettings)
  const [magnifierPointer, setMagnifierPointer] = useState<MagnifierPosition | null>(null)

  const magnifierImagePosition =
    canRender && magnifierPointer && Number.isFinite(transform.scale) && transform.scale > 0
      ? getMagnifierImagePosition(magnifierPointer, transform.position, transform.scale)
      : null

  const isMagnifierInsideImage =
    magnifierImagePosition !== null &&
    isMagnifierPointInsideImage(magnifierImagePosition, {
      width: imageWidth,
      height: imageHeight,
    })

  const magnifierPosition =
    magnifierSettings.enabled && canRender && magnifierPointer && isMagnifierInsideImage
      ? getMagnifierPosition(magnifierPointer, { width, height })
      : null

  function clearMagnifierPointer() {
    setMagnifierPointer(null)
  }

  function handleMagnifierToggle() {
    setMagnifierSettings((previous) => ({
      ...previous,
      enabled: !previous.enabled,
    }))

    clearMagnifierPointer()
  }

  function handleMagnifierZoomChange(zoom: MagnifierZoom) {
    setMagnifierSettings((previous) => ({
      ...previous,
      zoom,
    }))
  }

  function handleMagnifierPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!magnifierSettings.enabled) return

    if (!canRender || event.pointerType === 'touch' || !event.isPrimary) {
      clearMagnifierPointer()

      return
    }

    const nextPosition = getPointerScreenPoint(event, width, height)

    if (!nextPosition) {
      clearMagnifierPointer()

      return
    }

    setMagnifierPointer((previous) => {
      if (previous?.x === nextPosition.x && previous.y === nextPosition.y) {
        return previous
      }

      return nextPosition
    })
  }

  return {
    magnifierSettings,
    magnifierPointer,
    magnifierPosition,

    clearMagnifierPointer,
    handleMagnifierToggle,
    handleMagnifierZoomChange,
    handleMagnifierPointerMove,
  }
}
