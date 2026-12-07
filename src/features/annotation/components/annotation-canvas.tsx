import { ImageOff, LoaderCircle } from 'lucide-react'
import { Group, Image as KonvaImage, Layer, Stage } from 'react-konva'

import type { ExaminationImage } from '@/features/examination/types/examination'

import { useContainerSize } from '../hooks/use-container-size'
import { useLocalImage } from '../hooks/use-local-image'
import { getFitToViewTransform } from '../utils/viewport'

interface AnnotationCanvasProps {
  examinationImage: ExaminationImage
}

export function AnnotationCanvas({ examinationImage }: AnnotationCanvasProps) {
  const { containerRef, width, height } = useContainerSize()

  const { image, isLoading, error } = useLocalImage(examinationImage.file)

  const canRender = width > 0 && height > 0 && image !== null

  const transform = canRender
    ? getFitToViewTransform(width, height, examinationImage.width, examinationImage.height)
    : null

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <p className="text-sm font-medium">Otoscopic image</p>

        <p className="text-xs text-muted-foreground">
          {examinationImage.width} × {examinationImage.height} px
        </p>
      </div>

      <div
        ref={containerRef}
        className="relative h-[clamp(320px,65dvh,800px)] w-full overflow-hidden bg-[#101923]"
      >
        {isLoading && (
          <div
            role="status"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white"
          >
            <LoaderCircle className="size-6 animate-spin" aria-hidden="true" />

            <p className="text-sm">Loading examination image...</p>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-white"
          >
            <ImageOff className="size-8" aria-hidden="true" />

            <p className="text-sm">{error}</p>
          </div>
        )}

        {canRender && transform && (
          <Stage width={width} height={height}>
            <Layer>
              <Group
                x={transform.position.x}
                y={transform.position.y}
                scaleX={transform.scale}
                scaleY={transform.scale}
              >
                <KonvaImage
                  image={image}
                  width={examinationImage.width}
                  height={examinationImage.height}
                  listening={false}
                />
              </Group>
            </Layer>
          </Stage>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t px-4 py-3">
        <p className="text-xs text-muted-foreground">Fit to view</p>

        {transform && (
          <p className="text-xs font-medium text-muted-foreground tabular-nums">
            {Math.round(transform.scale * 100)}%
          </p>
        )}
      </div>
    </div>
  )
}
