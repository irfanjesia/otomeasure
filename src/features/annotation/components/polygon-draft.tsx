import { Circle, Group, Line } from 'react-konva'

import {
  ANNOTATION_COLORS,
  ANNOTATION_STROKE_WIDTH,
  POLYGON_CLOSE_DISTANCE,
  POLYGON_START_VERTEX_RADIUS,
  POLYGON_VERTEX_RADIUS,
} from '../constants/annotation'

import type { PathAnnotation, Point } from '../types/annotation'

import { flattenPoints, getPointDistance } from '../utils/geometry'

interface PolygonDraftProps {
  annotation: PathAnnotation
  previewPoint: Point | null
  scale: number
}

export function PolygonDraft({ annotation, previewPoint, scale }: PolygonDraftProps) {
  const { points, target } = annotation

  if (points.length === 0 || scale <= 0) return null

  const color = ANNOTATION_COLORS[target]

  const firstPoint = points[0]
  const lastPoint = points[points.length - 1]

  const canClose =
    points.length >= 3 &&
    previewPoint !== null &&
    getPointDistance(firstPoint, previewPoint) * scale <= POLYGON_CLOSE_DISTANCE

  const nextPoint = canClose ? firstPoint : previewPoint

  return (
    <Group listening={false}>
      {points.length > 1 && (
        <Line
          points={flattenPoints(points)}
          stroke={color}
          strokeWidth={ANNOTATION_STROKE_WIDTH}
          strokeScaleEnabled={false}
          lineCap="round"
          lineJoin="round"
        />
      )}

      {nextPoint && (
        <Line
          points={flattenPoints([lastPoint, nextPoint])}
          stroke={color}
          strokeWidth={ANNOTATION_STROKE_WIDTH}
          strokeScaleEnabled={false}
          dash={[5 / scale, 4 / scale]}
          opacity={0.8}
          lineCap="round"
        />
      )}

      {points.map((point, index) => (
        <Circle
          key={index}
          x={point.x}
          y={point.y}
          radius={(index === 0 ? POLYGON_START_VERTEX_RADIUS : POLYGON_VERTEX_RADIUS) / scale}
          fill={index === 0 && canClose ? '#FFFFFF' : color}
          stroke="#101923"
          strokeWidth={1.5}
          strokeScaleEnabled={false}
        />
      ))}
    </Group>
  )
}
