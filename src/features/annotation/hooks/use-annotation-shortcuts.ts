import { useEffect } from 'react'

import { DRAWING_TOOL_SHORTCUTS } from '../constants/annotation'

import type { DrawingTool } from '../types/annotation'

interface UseAnnotationShortcutsOptions {
  selectedAnnotationId: string | null
  isInteractionActive: boolean
  onToolChange: (tool: DrawingTool) => void
  onAnnotationDelete: (id: string) => void
}

const TOOL_SHORTCUTS = Object.entries(DRAWING_TOOL_SHORTCUTS) as [DrawingTool, string][]

export function useAnnotationShortcuts({
  selectedAnnotationId,
  isInteractionActive,
  onToolChange,
  onAnnotationDelete,
}: UseAnnotationShortcutsOptions) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey
      ) {
        return
      }

      const target = event.target

      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest('input, textarea, select'))
      ) {
        return
      }

      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) {
        return
      }

      if (isInteractionActive) return

      const key = event.key.toUpperCase()

      const matchingTool = TOOL_SHORTCUTS.find(([, shortcut]) => shortcut === key)

      if (matchingTool) {
        event.preventDefault()
        onToolChange(matchingTool[0])
        return
      }

      if (event.key === 'Delete' && selectedAnnotationId !== null) {
        event.preventDefault()
        onAnnotationDelete(selectedAnnotationId)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [selectedAnnotationId, isInteractionActive, onToolChange, onAnnotationDelete])
}
