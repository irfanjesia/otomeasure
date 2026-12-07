import { Ellipse, Line } from 'react-konva'

import { ANNOTATION_COLORS, ANNOTATION_STROKE_WIDTH } from '../constants/annotation'
import type { Annotation } from '../types/annotation'
import { flattenPoints } from '../utils/geometry'

interface AnnotationShapeProps {
  annotation: Annotation
  isDraft?: boolean
}

export function AnnotationShape({ annotation, isDraft = false }: AnnotationShapeProps) {
  const color = ANNOTATION_COLORS[annotation.target]

  const commonProps = {
    stroke: color,
    strokeWidth: ANNOTATION_STROKE_WIDTH,
    strokeScaleEnabled: false,
    listening: false,
    fill: isDraft ? undefined : `${color}15`,
  }

  if (annotation.type === 'ellipse') {
    return (
      <Ellipse
        {...commonProps}
        x={annotation.center.x}
        y={annotation.center.y}
        radiusX={annotation.radiusX}
        radiusY={annotation.radiusY}
      />
    )
  }

  return (
    <Line
      {...commonProps}
      points={flattenPoints(annotation.points)}
      closed={!isDraft}
      lineCap="round"
      lineJoin="round"
    />
  )
}
