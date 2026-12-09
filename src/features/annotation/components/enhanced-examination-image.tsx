import { useLayoutEffect, useRef } from 'react'
import type { Image as KonvaImageNode } from 'konva/lib/shapes/Image'
import { Image as KonvaImage } from 'react-konva'

import { getImageEnhancementFilter } from '../utils/image-enhancement'

import type { ImageEnhancementSettings } from '../types/image-enhancement'

interface EnhancedExaminationImageProps {
  image: HTMLImageElement
  width: number
  height: number
  settings: ImageEnhancementSettings
}

export function EnhancedExaminationImage({
  image,
  width,
  height,
  settings,
}: EnhancedExaminationImageProps) {
  const imageRef = useRef<KonvaImageNode>(null)

  const filter = getImageEnhancementFilter(settings)
  const isEnhanced = filter !== 'none'

  useLayoutEffect(() => {
    const node = imageRef.current

    if (!node) return

    if (isEnhanced) {
      node.cache({
        pixelRatio: 1,
      })
    } else {
      node.clearCache()
    }

    node.getLayer()?.batchDraw()

    return () => {
      node.clearCache()
    }
  }, [image, width, height, isEnhanced])

  return (
    <KonvaImage
      ref={imageRef}
      image={image}
      width={width}
      height={height}
      filters={isEnhanced ? [filter] : []}
      listening={false}
    />
  )
}
