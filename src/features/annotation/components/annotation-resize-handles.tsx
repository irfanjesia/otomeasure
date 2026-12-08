import { Group, Rect } from 'react-konva'

import { ANNOTATION_COLORS } from '../constants/annotation'

import type { Annotation, ResizeHandle } from '../types/annotation'

import { getResizeHandlePositions } from '../utils/geometry'

interface AnnotationResizeHandlesProps {
  annotation: Annotation
  scale: number
}

const HANDLE_SIZE = 8
const HANDLE_HIT_WIDTH = 12

export function AnnotationResizeHandles({ annotation, scale }: AnnotationResizeHandlesProps) {
  if (scale <= 0) return null

  const color = ANNOTATION_COLORS[annotation.target]

  const positions = getResizeHandlePositions(annotation)

  const size = HANDLE_SIZE / scale

  const handles = Object.entries(positions) as [ResizeHandle, { x: number; y: number }][]

  return (
    <Group>
      {handles.map(([handle, point]) => (
        <Rect
          key={handle}
          id={handle}
          name="annotation-resize-handle"
          x={point.x - size / 2}
          y={point.y - size / 2}
          width={size}
          height={size}
          fill="#FFFFFF"
          stroke={color}
          strokeWidth={1.5}
          strokeScaleEnabled={false}
          hitStrokeWidth={HANDLE_HIT_WIDTH / scale}
          cornerRadius={1 / scale}
        />
      ))}
    </Group>
  )
}
