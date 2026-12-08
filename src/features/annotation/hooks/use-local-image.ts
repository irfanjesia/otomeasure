import { useEffect, useState } from 'react'

interface LocalImageState {
  file: File
  image: HTMLImageElement | null
  error: string | null
}

export function useLocalImage(file: File) {
  const [state, setState] = useState<LocalImageState | null>(null)

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file)
    const image = new Image()

    let isCancelled = false

    image.onload = () => {
      if (isCancelled) return

      setState({
        file,
        image,
        error: null,
      })
    }

    image.onerror = () => {
      if (isCancelled) return

      setState({
        file,
        image: null,
        error: 'Unable to load the examination image.',
      })
    }

    image.src = objectUrl

    return () => {
      isCancelled = true

      image.onload = null
      image.onerror = null

      image.removeAttribute('src')

      URL.revokeObjectURL(objectUrl)
    }
  }, [file])

  const currentState = state?.file === file ? state : null

  return {
    image: currentState?.image ?? null,
    error: currentState?.error ?? null,
    isLoading: currentState === null,
  }
}
