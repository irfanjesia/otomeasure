import { useRef } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

import { getPointerInteraction, normalizePointerType } from '../utils/input'

import type { DrawingTool } from '../types/annotation'
import type { ActiveToolPointer, AnnotationInputSettings } from '../types/input'
import type { useAnnotationMovement } from './use-annotation-movement'
import type { useTouchNavigation } from './use-touch-navigation'

type CanvasPointerEvent = ReactPointerEvent<HTMLDivElement>

interface UseCanvasPointerRoutingOptions {
  canRender: boolean
  activeTool: DrawingTool
  annotationInput: AnnotationInputSettings
  isSelectMode: boolean
  isPanMode: boolean

  touchNavigation: ReturnType<typeof useTouchNavigation>
  movement: ReturnType<typeof useAnnotationMovement>

  handlePointerDown: (event: CanvasPointerEvent) => void
  handlePointerMove: (event: CanvasPointerEvent) => void
  handlePointerUp: (event: CanvasPointerEvent) => void
  handlePointerCancel: (event: CanvasPointerEvent) => void

  handleSelectPointerDown: (event: CanvasPointerEvent) => void
  handleSelectPointerMove: (event: CanvasPointerEvent) => void
  handleSelectPointerUp: (event: CanvasPointerEvent) => void

  handleMagnifierPointerMove: (event: CanvasPointerEvent) => void
  clearMagnifierPointer: () => void
  clearPolygonPreview: () => void
  cancelToolInteraction: () => void
  setHoverCursor: (cursor: string) => void
}

export function useCanvasPointerRouting({
  canRender,
  activeTool,
  annotationInput,
  isSelectMode,
  isPanMode,
  touchNavigation,
  movement,
  handlePointerDown,
  handlePointerMove,
  handlePointerUp,
  handlePointerCancel,
  handleSelectPointerDown,
  handleSelectPointerMove,
  handleSelectPointerUp,
  handleMagnifierPointerMove,
  clearMagnifierPointer,
  clearPolygonPreview,
  cancelToolInteraction,
  setHoverCursor,
}: UseCanvasPointerRoutingOptions) {
  const activeToolPointerRef = useRef<ActiveToolPointer | null>(null)

  function getCanvasPointerInteraction(event: CanvasPointerEvent) {
    return getPointerInteraction({
      inputMode: annotationInput.mode,
      pointerType: normalizePointerType(event.pointerType),
      isPenActive: activeToolPointerRef.current?.pointerType === 'pen',
      isPanMode,
    })
  }

  function handleTouchNavigationTransition(event: CanvasPointerEvent): boolean {
    const activePointer = activeToolPointerRef.current

    if (
      annotationInput.mode !== 'standard' ||
      event.pointerType !== 'touch' ||
      !activePointer ||
      activePointer.pointerType !== 'touch' ||
      activePointer.pointerId === event.pointerId
    ) {
      return false
    }

    const position = touchNavigation.getPointerPosition(event)

    if (!position) return false

    const element = event.currentTarget

    if (!element.hasPointerCapture(activePointer.pointerId)) {
      return false
    }

    activeToolPointerRef.current = null

    if (activePointer.tool === 'select') {
      movement.cancelMovement()
      setHoverCursor('default')
    } else {
      cancelToolInteraction()
    }

    clearPolygonPreview()
    clearMagnifierPointer()

    touchNavigation.registerPointer(activePointer.pointerId, activePointer.position, element)

    touchNavigation.registerPointer(event.pointerId, position, element)

    event.preventDefault()

    return true
  }

  function handleCanvasPointerDown(event: CanvasPointerEvent) {
    if (!canRender || event.button !== 0) return

    if (touchNavigation.hasActiveNavigation()) {
      if (event.pointerType === 'touch') {
        touchNavigation.handlePointerDown(event)
      }

      return
    }

    if (activeToolPointerRef.current !== null) {
      handleTouchNavigationTransition(event)

      return
    }

    const interaction = getCanvasPointerInteraction(event)

    if (interaction === 'navigation') {
      clearPolygonPreview()
      clearMagnifierPointer()

      touchNavigation.handlePointerDown(event)

      return
    }

    if (interaction !== 'tool' || !event.isPrimary) return

    const position = touchNavigation.getPointerPosition(event)

    if (!position) return

    event.currentTarget.focus({ preventScroll: true })

    activeToolPointerRef.current = {
      pointerId: event.pointerId,
      pointerType: normalizePointerType(event.pointerType),
      tool: activeTool,
      position,
    }

    if (isSelectMode) {
      handleSelectPointerDown(event)
    } else {
      handlePointerDown(event)
    }

    if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
      activeToolPointerRef.current = null
    }
  }

  function handleCanvasPointerMove(event: CanvasPointerEvent) {
    if (touchNavigation.hasActiveNavigation()) {
      if (touchNavigation.ownsPointer(event.pointerId)) {
        touchNavigation.handlePointerMove(event)
      }

      return
    }

    const activePointer = activeToolPointerRef.current

    if (activePointer && activePointer.pointerId !== event.pointerId) {
      return
    }

    const interaction = getCanvasPointerInteraction(event)

    if (interaction !== 'tool') return

    if (activePointer) {
      const position = touchNavigation.getPointerPosition(event)

      if (position) {
        activePointer.position = position
      }
    }

    if (isSelectMode) {
      handleSelectPointerMove(event)
    } else {
      handlePointerMove(event)
    }

    handleMagnifierPointerMove(event)
  }

  function handleCanvasPointerUp(event: CanvasPointerEvent) {
    if (touchNavigation.ownsPointer(event.pointerId)) {
      touchNavigation.handlePointerUp(event)

      return
    }

    const activePointer = activeToolPointerRef.current

    if (!activePointer || activePointer.pointerId !== event.pointerId) {
      return
    }

    try {
      if (activePointer.tool === 'select') {
        handleSelectPointerUp(event)
      } else {
        handlePointerUp(event)
      }
    } finally {
      activeToolPointerRef.current = null
    }
  }

  function handleCanvasPointerCancel(event: CanvasPointerEvent) {
    if (touchNavigation.ownsPointer(event.pointerId)) {
      touchNavigation.handlePointerCancel(event)
      clearMagnifierPointer()

      return
    }

    const activePointer = activeToolPointerRef.current

    if (!activePointer || activePointer.pointerId !== event.pointerId) {
      return
    }

    activeToolPointerRef.current = null

    clearMagnifierPointer()

    if (activePointer.tool === 'select') {
      movement.handlePointerCancel(event)
      setHoverCursor('default')
    } else {
      handlePointerCancel(event)
    }
  }

  function handleCanvasLostPointerCapture(event: CanvasPointerEvent) {
    if (
      event.target !== event.currentTarget ||
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      return
    }

    handleCanvasPointerCancel(event)
  }

  function handleCanvasPointerLeave(event: CanvasPointerEvent) {
    if (touchNavigation.hasActiveNavigation()) return

    const activePointer = activeToolPointerRef.current

    if (activePointer && activePointer.pointerId !== event.pointerId) {
      return
    }

    if (getCanvasPointerInteraction(event) !== 'tool') return

    if (!movement.isMoving) {
      setHoverCursor('default')
    }

    clearPolygonPreview()
    clearMagnifierPointer()
  }

  return {
    handleCanvasPointerDown,
    handleCanvasPointerMove,
    handleCanvasPointerUp,
    handleCanvasPointerCancel,
    handleCanvasLostPointerCapture,
    handleCanvasPointerLeave,
  }
}
