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

export function useFullscreen<T extends HTMLElement>() {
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

  const isFullscreen = target !== null && fullscreenElement === target

  function clearError() {
    setError(null)
  }

  async function enterFullscreen(): Promise<boolean> {
    if (!isSupported || !target) {
      setError('Fullscreen mode is unavailable.')

      return false
    }

    setError(null)

    if (document.fullscreenElement === target) {
      return true
    }

    try {
      await target.requestFullscreen()

      return true
    } catch {
      setError('Unable to enter fullscreen mode.')

      return false
    }
  }

  async function exitFullscreen(): Promise<boolean> {
    setError(null)

    if (!target || document.fullscreenElement !== target) {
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
    if (target && document.fullscreenElement === target) {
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
