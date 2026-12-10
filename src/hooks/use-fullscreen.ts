import { useState, useSyncExternalStore } from 'react'

function subscribeToFullscreen(onChange: () => void) {
  document.addEventListener('fullscreenchange', onChange)

  return () => {
    document.removeEventListener('fullscreenchange', onChange)
  }
}

function getFullscreenElement(): Element | null {
  return document.fullscreenElement ?? null
}

function getServerSnapshot(): null {
  return null
}

interface UseFullscreenOptions {
  targetDocument?: boolean
}
export function useFullscreen<T extends HTMLElement>({
  targetDocument = false,
}: UseFullscreenOptions = {}) {
  const [target, setTarget] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)

  const fullscreenElement = useSyncExternalStore(
    subscribeToFullscreen,
    getFullscreenElement,
    getServerSnapshot,
  )

  const isSupported =
    typeof document !== 'undefined' &&
    document.fullscreenEnabled === true &&
    typeof document.documentElement.requestFullscreen === 'function' &&
    typeof document.exitFullscreen === 'function'

  const fullscreenTarget =
    targetDocument && typeof document !== 'undefined' ? document.documentElement : target

  const isFullscreen = fullscreenTarget !== null && fullscreenElement === fullscreenTarget

  function clearError() {
    setError(null)
  }

  async function enterFullscreen(): Promise<boolean> {
    if (!isSupported || !fullscreenTarget) {
      setError('Fullscreen mode is unavailable.')

      return false
    }

    setError(null)

    if (document.fullscreenElement === fullscreenTarget) {
      return true
    }

    try {
      await fullscreenTarget.requestFullscreen()

      return true
    } catch {
      setError('Unable to enter fullscreen mode.')

      return false
    }
  }

  async function exitFullscreen(): Promise<boolean> {
    setError(null)

    if (!fullscreenTarget || document.fullscreenElement !== fullscreenTarget) {
      return true
    }

    try {
      await document.exitFullscreen()

      return true
    } catch {
      setError('Unable to exit fullscreen mode.')

      return false
    }
  }

  async function toggleFullscreen(): Promise<boolean> {
    if (fullscreenTarget && document.fullscreenElement === fullscreenTarget) {
      return exitFullscreen()
    }

    return enterFullscreen()
  }

  return {
    fullscreenRef: setTarget,
    isSupported,
    isFullscreen,
    error,
    clearError,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen,
  }
}
