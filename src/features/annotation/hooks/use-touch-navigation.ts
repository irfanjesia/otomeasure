import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

import type { Point } from '../types/annotation'

interface TouchNavigationPointer {
  pointerId: number
  position: Point
}

interface UseTouchNavigationOptions {
  onPan: (delta: Point) => void
}

export function useTouchNavigation({ onPan }: UseTouchNavigationOptions) {
  const pointerRef = useRef<TouchNavigationPointer | null>(null)

  const [isNavigating, setIsNavigating] = useState(false)

  function hasActiveNavigation(): boolean {
    return pointerRef.current !== null
  }

  function ownsPointer(pointerId: number): boolean {
    return pointerRef.current?.pointerId === pointerId
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'touch' || pointerRef.current) {
      return
    }

    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)

    pointerRef.current = {
      pointerId: event.pointerId,
      position: {
        x: event.clientX,
        y: event.clientY,
      },
    }

    setIsNavigating(true)
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const pointer = pointerRef.current

    if (!pointer || pointer.pointerId !== event.pointerId) {
      return
    }

    event.preventDefault()

    const position = {
      x: event.clientX,
      y: event.clientY,
    }

    const delta = {
      x: position.x - pointer.position.x,
      y: position.y - pointer.position.y,
    }

    pointerRef.current = {
      pointerId: event.pointerId,
      position,
    }

    if (delta.x !== 0 || delta.y !== 0) {
      onPan(delta)
    }
  }

  function endNavigation(event: ReactPointerEvent<HTMLDivElement>) {
    if (!ownsPointer(event.pointerId)) return

    pointerRef.current = null
    setIsNavigating(false)

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  return {
    isNavigating,
    hasActiveNavigation,
    ownsPointer,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp: endNavigation,
    handlePointerCancel: endNavigation,
  }
}
