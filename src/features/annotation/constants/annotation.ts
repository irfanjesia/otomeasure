import type { AnnotationTarget, DrawingTool } from '../types/annotation'

export const ANNOTATION_COLORS = {
  membrane: '#F4D64F',
  perforation: '#4ADE80',
} as const satisfies Record<AnnotationTarget, string>

export const DRAWING_TOOL_SHORTCUTS = {
  select: 'V',
  pan: 'H',
  freehand: 'F',
  polygon: 'P',
  ellipse: 'E',
} as const satisfies Record<DrawingTool, string>

export const DEFAULT_DRAWING_TOOL: DrawingTool = 'select'

export const DEFAULT_ANNOTATION_TARGET: AnnotationTarget = 'membrane'

export const DEFAULT_ZOOM = 1

export const MIN_ZOOM = 0.25

export const MAX_ZOOM = 8

export const ZOOM_FACTOR = 1.2

export const ANNOTATION_STROKE_WIDTH = 2

export const FREEHAND_MIN_POINTS = 3

export const FREEHAND_POINT_DISTANCE = 2

export const FREEHAND_MIN_AREA = 16

export const POLYGON_MIN_POINTS = 3

export const POLYGON_MIN_POINT_DISTANCE = 2

export const POLYGON_CLOSE_DISTANCE = 10

export const POLYGON_MIN_AREA = 16

export const POLYGON_VERTEX_RADIUS = 3

export const POLYGON_START_VERTEX_RADIUS = 5

export const ELLIPSE_MIN_RADIUS = 3

export const ELLIPSE_MIN_AREA = 16

export const MAX_ANNOTATION_HISTORY = 50
