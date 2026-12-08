import { useEffect } from 'react'

import { DRAWING_TOOL_SHORTCUTS } from '../constants/annotation'

import type { DrawingTool } from '../types/annotation'

import { hasModifierKey, shouldIgnoreKeyboardEvent } from '../utils/keyboard'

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
      if (shouldIgnoreKeyboardEvent(event) || hasModifierKey(event) || isInteractionActive) {
        return
      }

      const key = event.key.toUpperCase()

      const matchingTool = TOOL_SHORTCUTS.find(([, shortcut]) => shortcut === key)

      if (matchingTool) {
        const isCanvasFocused =
          document.activeElement?.hasAttribute('data-annotation-canvas') === true

        if (!isCanvasFocused) return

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
