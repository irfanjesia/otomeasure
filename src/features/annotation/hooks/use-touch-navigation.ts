import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

import {
  getPinchScaleFactor,
  getTouchDelta,
  getTouchDistance,
  getTouchMidpoint,
} from '../utils/touch-navigation'

import type { Point } from '../types/annotation'

interface UseTouchNavigationOptions {
  width: number
  height: number
  onPan: (delta: Point) => void
  onZoom: (factor: number, anchor: Point) => void
}

export function useTouchNavigation({ width, height, onPan, onZoom }: UseTouchNavigationOptions) {
  const pointersRef = useRef(new Map<number, Point>())

  const [pointerCount, setPointerCount] = useState(0)

  const isNavigating = pointerCount > 0
  const isPinching = pointerCount === 2

  function hasActiveNavigation(): boolean {
    return pointersRef.current.size > 0
  }

  function ownsPointer(pointerId: number): boolean {
    return pointersRef.current.has(pointerId)
  }

  function getPointerPosition(event: ReactPointerEvent<HTMLDivElement>): Point | null {
    const bounds = event.currentTarget.getBoundingClientRect()

    if (bounds.width <= 0 || bounds.height <= 0 || width <= 0 || height <= 0) {
      return null
    }

    return {
      x: (event.clientX - bounds.left) * (width / bounds.width),
      y: (event.clientY - bounds.top) * (height / bounds.height),
    }
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'touch') return

    const position = getPointerPosition(event)

    if (!position) return

    if (registerPointer(event.pointerId, position, event.currentTarget)) {
      event.preventDefault()
    }
  }

  function registerPointer(pointerId: number, position: Point, element: HTMLDivElement): boolean {
    const pointers = pointersRef.current

    if (pointers.has(pointerId) || pointers.size >= 2) {
      return false
    }

    element.setPointerCapture(pointerId)

    pointers.set(pointerId, position)
    setPointerCount(pointers.size)

    return true
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const pointers = pointersRef.current
    const previousPosition = pointers.get(event.pointerId)

    if (!previousPosition) return

    const position = getPointerPosition(event)

    if (!position) return

    event.preventDefault()

    const previousPoints = [...pointers.values()]

    pointers.set(event.pointerId, position)

    if (pointers.size === 1) {
      const delta = getTouchDelta(previousPosition, position)

      if (delta.x !== 0 || delta.y !== 0) {
        onPan(delta)
      }

      return
    }

    const currentPoints = [...pointers.values()]

    const [previousFirst, previousSecond] = previousPoints
    const [currentFirst, currentSecond] = currentPoints

    if (!previousFirst || !previousSecond || !currentFirst || !currentSecond) {
      return
    }

    const previousMidpoint = getTouchMidpoint(previousFirst, previousSecond)
    const currentMidpoint = getTouchMidpoint(currentFirst, currentSecond)

    const previousDistance = getTouchDistance(previousFirst, previousSecond)
    const currentDistance = getTouchDistance(currentFirst, currentSecond)

    const factor = getPinchScaleFactor(previousDistance, currentDistance)
    const delta = getTouchDelta(previousMidpoint, currentMidpoint)

    if (factor !== 1) {
      onZoom(factor, previousMidpoint)
    }

    if (delta.x !== 0 || delta.y !== 0) {
      onPan(delta)
    }
  }

  function endNavigation(event: ReactPointerEvent<HTMLDivElement>) {
    const pointers = pointersRef.current

    if (!pointers.delete(event.pointerId)) return

    setPointerCount(pointers.size)

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  return {
    isNavigating,
    isPinching,
    hasActiveNavigation,
    ownsPointer,
    registerPointer,
    getPointerPosition,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp: endNavigation,
    handlePointerCancel: endNavigation,
  }
}
