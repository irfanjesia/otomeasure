import { Circle, Group, Line } from 'react-konva'

import { ANNOTATION_COLORS } from '../constants/annotation'
import { getPolygonInsertionHandles } from '../utils/polygon-vertices'

import type { Annotation } from '../types/annotation'

interface AnnotationVertexHandlesProps {
  annotation: Annotation
  scale: number
  selectedVertexIndex: number | null
}

const VERTEX_RADIUS = 4
const VERTEX_HIT_WIDTH = 12
const INSERTION_RADIUS = 5
const INSERTION_HIT_WIDTH = 16

export function AnnotationVertexHandles({
  annotation,
  scale,
  selectedVertexIndex,
}: AnnotationVertexHandlesProps) {
  if (annotation.type !== 'polygon' || scale <= 0) {
    return null
  }

  const color = ANNOTATION_COLORS[annotation.target]
  const insertionHandles = getPolygonInsertionHandles(annotation, scale)
  const plusHalfSize = 2.5 / scale

  return (
    <Group>
      {insertionHandles.map(({ edgeIndex, point }) => (
        <Group key={edgeIndex} x={point.x} y={point.y}>
          <Circle
            id={String(edgeIndex)}
            name="annotation-insertion-handle"
            radius={INSERTION_RADIUS / scale}
            fill="#17212B"
            stroke={color}
            strokeWidth={1.5}
            strokeScaleEnabled={false}
            hitStrokeWidth={INSERTION_HIT_WIDTH / scale}
          />
          <Line
            points={[-plusHalfSize, 0, plusHalfSize, 0]}
            stroke="#FFFFFF"
            strokeWidth={1.5}
            strokeScaleEnabled={false}
            listening={false}
          />
          <Line
            points={[0, -plusHalfSize, 0, plusHalfSize]}
            stroke="#FFFFFF"
            strokeWidth={1.5}
            strokeScaleEnabled={false}
            listening={false}
          />
        </Group>
      ))}

      {annotation.points.map((point, index) => (
        <Circle
          key={index}
          id={String(index)}
          name="annotation-vertex-handle"
          x={point.x}
          y={point.y}
          radius={VERTEX_RADIUS / scale}
          fill={index === selectedVertexIndex ? color : '#FFFFFF'}
          stroke={index === selectedVertexIndex ? '#17212B' : color}
          strokeWidth={index === selectedVertexIndex ? 2.5 : 1.5}
          strokeScaleEnabled={false}
          hitStrokeWidth={VERTEX_HIT_WIDTH / scale}
        />
      ))}
    </Group>
  )
}
