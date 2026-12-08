import { useEffect } from 'react'

import { getHistoryShortcut, shouldIgnoreKeyboardEvent } from '../utils/keyboard'

interface UseAnnotationHistoryShortcutsOptions {
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
}

export function useAnnotationHistoryShortcuts({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: UseAnnotationHistoryShortcutsOptions) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (shouldIgnoreKeyboardEvent(event)) return

      const shortcut = getHistoryShortcut(event)

      if (shortcut === 'undo') {
        event.preventDefault()

        if (canUndo) {
          onUndo()
        }

        return
      }

      if (shortcut === 'redo') {
        event.preventDefault()

        if (canRedo) {
          onRedo()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [canUndo, canRedo, onUndo, onRedo])
}
