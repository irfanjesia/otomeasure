import { useEffect, useRef, useState } from 'react'

interface ContainerSize {
  width: number
  height: number
}

export function useContainerSize<T extends HTMLElement = HTMLDivElement>() {
  const containerRef = useRef<T>(null)

  const [size, setSize] = useState<ContainerSize>({
    width: 0,
    height: 0,
  })

  useEffect(() => {
    const container = containerRef.current

    if (!container) return

    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return

      const width = Math.floor(entry.contentRect.width)
      const height = Math.floor(entry.contentRect.height)

      setSize((previous) => {
        if (previous.width === width && previous.height === height) {
          return previous
        }

        return { width, height }
      })
    })

    observer.observe(container)

    return () => {
      observer.disconnect()
    }
  }, [])

  return {
    containerRef,
    ...size,
  }
}
