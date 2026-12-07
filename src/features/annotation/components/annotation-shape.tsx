import { Ellipse, Group, Line, Rect } from 'react-konva'

import { ANNOTATION_COLORS, ANNOTATION_STROKE_WIDTH } from '../constants/annotation'

import type { Annotation } from '../types/annotation'

import { flattenPoints, getAnnotationBounds } from '../utils/geometry'

interface AnnotationShapeProps {
  annotation: Annotation
  isDraft?: boolean
  isSelected?: boolean
  isSelectable?: boolean
  scale?: number
  onSelect?: (id: string) => void
}

export function AnnotationShape({
  annotation,
  isDraft = false,
  isSelected = false,
  isSelectable = false,
  scale = 1,
  onSelect,
}: AnnotationShapeProps) {
  const color = ANNOTATION_COLORS[annotation.target]

  const canSelect = !isDraft && isSelectable

  const showSelection = !isDraft && isSelected && scale > 0

  const bounds = getAnnotationBounds(annotation)

  const selectionPadding = scale > 0 ? 6 / scale : 0

  const commonProps = {
    stroke: color,
    strokeWidth: showSelection ? ANNOTATION_STROKE_WIDTH + 1 : ANNOTATION_STROKE_WIDTH,
    strokeScaleEnabled: false,
    listening: canSelect,
    fill: isDraft ? undefined : showSelection ? `${color}30` : `${color}15`,
  }

  function handleSelect() {
    if (!canSelect) return

    onSelect?.(annotation.id)
  }

  return (
    <Group id={annotation.id} name="annotation-object" listening={canSelect}>
      {annotation.type === 'ellipse' ? (
        <Ellipse
          {...commonProps}
          x={annotation.center.x}
          y={annotation.center.y}
          radiusX={annotation.radiusX}
          radiusY={annotation.radiusY}
          onClick={handleSelect}
          onTap={handleSelect}
        />
      ) : (
        <Line
          {...commonProps}
          points={flattenPoints(annotation.points)}
          closed={!isDraft}
          lineCap="round"
          lineJoin="round"
          onClick={handleSelect}
          onTap={handleSelect}
        />
      )}

      {showSelection && (
        <Rect
          x={bounds.x - selectionPadding}
          y={bounds.y - selectionPadding}
          width={bounds.width + selectionPadding * 2}
          height={bounds.height + selectionPadding * 2}
          stroke="#FFFFFF"
          strokeWidth={1}
          strokeScaleEnabled={false}
          dash={[5 / scale, 4 / scale]}
          listening={false}
        />
      )}
    </Group>
  )
}
