import { useEffect } from 'react'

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
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) {
        return
      }

      if (event.defaultPrevented || event.isComposing || event.repeat) {
        return
      }

      const target = event.target

      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest('input, textarea, select'))
      ) {
        return
      }

      if ((!event.ctrlKey && !event.metaKey) || event.altKey) {
        return
      }

      const key = event.key.toLowerCase()

      const isUndo = key === 'z' && !event.shiftKey

      const isRedo = (key === 'z' && event.shiftKey) || (key === 'y' && !event.shiftKey)

      if (isUndo) {
        event.preventDefault()

        if (canUndo) {
          onUndo()
        }

        return
      }

      if (isRedo) {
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
