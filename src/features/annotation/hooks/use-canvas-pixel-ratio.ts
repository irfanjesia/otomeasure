import { useLayoutEffect } from 'react'
import type { RefObject } from 'react'
import type { Stage as KonvaStage } from 'konva/lib/Stage'

export function useCanvasPixelRatio(stageRef: RefObject<KonvaStage | null>, enabled: boolean) {
  useLayoutEffect(() => {
    if (!enabled) return

    const stage = stageRef.current

    if (!stage) return

    return synchronizeCanvasPixelRatio(stage)
  }, [enabled, stageRef])
}

export function synchronizeCanvasPixelRatio(stage: KonvaStage) {
  let resolutionQuery: MediaQueryList | null = null

  function synchronizePixelRatio() {
    const pixelRatio = window.devicePixelRatio || 1

    for (const layer of stage.getLayers()) {
      const canvas = layer.getCanvas()

      if (canvas.getPixelRatio() === pixelRatio) continue

      canvas.setPixelRatio(pixelRatio)
      canvas.setSize(layer.width(), layer.height())
      layer.batchDraw()
    }

    if (resolutionQuery?.matches) return

    resolutionQuery?.removeEventListener('change', synchronizePixelRatio)
    resolutionQuery = window.matchMedia(`(resolution: ${pixelRatio}dppx)`)
    resolutionQuery.addEventListener('change', synchronizePixelRatio)
  }

  synchronizePixelRatio()
  window.addEventListener('resize', synchronizePixelRatio)

  return () => {
    window.removeEventListener('resize', synchronizePixelRatio)
    resolutionQuery?.removeEventListener('change', synchronizePixelRatio)
  }
}
