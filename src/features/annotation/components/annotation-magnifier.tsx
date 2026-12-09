import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import type { Stage as KonvaStage } from 'konva/lib/Stage'

import { MAGNIFIER_DIAMETER } from '../constants/magnifier'

import type { MagnifierPosition, MagnifierZoom } from '../types/magnifier'

interface AnnotationMagnifierProps {
  stageRef: RefObject<KonvaStage | null>
  pointer: MagnifierPosition
  position: MagnifierPosition
  zoom: MagnifierZoom
}

export function AnnotationMagnifier({
  stageRef,
  pointer,
  position,
  zoom,
}: AnnotationMagnifierProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const stage = stageRef.current

    if (!canvas || !stage) return

    const context = canvas.getContext('2d')

    if (!context) return

    const diameter = MAGNIFIER_DIAMETER
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    const sourceSize = diameter / zoom

    const canvasSize = Math.round(diameter * pixelRatio)

    if (canvas.width !== canvasSize || canvas.height !== canvasSize) {
      canvas.width = canvasSize
      canvas.height = canvasSize
    }

    const frame = window.requestAnimationFrame(() => {
      const magnifiedScene = stage.toCanvas({
        x: pointer.x - sourceSize / 2,
        y: pointer.y - sourceSize / 2,
        width: sourceSize,
        height: sourceSize,
        pixelRatio: zoom * pixelRatio,
      })

      context.clearRect(0, 0, canvas.width, canvas.height)
      context.fillStyle = '#101923'
      context.fillRect(0, 0, canvas.width, canvas.height)

      context.drawImage(magnifiedScene, 0, 0, canvas.width, canvas.height)
    })

    return () => {
      window.cancelAnimationFrame(frame)
    }
  })

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute z-20 overflow-hidden rounded-full border-2 border-white bg-[#101923] shadow-lg"
      style={{
        left: position.x,
        top: position.y,
        width: MAGNIFIER_DIAMETER,
        height: MAGNIFIER_DIAMETER,
      }}
    >
      <canvas ref={canvasRef} className="size-full" />

      <div className="absolute top-1/2 left-1/2 size-3 -translate-x-1/2 -translate-y-1/2">
        <span className="absolute top-1/2 left-0 h-px w-full bg-white" />
        <span className="absolute top-0 left-1/2 h-full w-px bg-white" />
      </div>

      <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded bg-black/70 px-2 py-0.5 text-xs font-medium text-white">
        {zoom}×
      </span>
    </div>
  )
}
