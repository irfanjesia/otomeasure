import { Circle, Group } from 'react-konva'

import { ANNOTATION_COLORS } from '../constants/annotation'

import type { Annotation } from '../types/annotation'

interface AnnotationVertexHandlesProps {
  annotation: Annotation
  scale: number
}

const VERTEX_RADIUS = 4
const VERTEX_HIT_WIDTH = 12

export function AnnotationVertexHandles({ annotation, scale }: AnnotationVertexHandlesProps) {
  if (annotation.type !== 'polygon' || scale <= 0) {
    return null
  }

  const color = ANNOTATION_COLORS[annotation.target]

  return (
    <Group>
      {annotation.points.map((point, index) => (
        <Circle
          key={index}
          id={String(index)}
          name="annotation-vertex-handle"
          x={point.x}
          y={point.y}
          radius={VERTEX_RADIUS / scale}
          fill="#FFFFFF"
          stroke={color}
          strokeWidth={1.5}
          strokeScaleEnabled={false}
          hitStrokeWidth={VERTEX_HIT_WIDTH / scale}
        />
      ))}
    </Group>
  )
}
