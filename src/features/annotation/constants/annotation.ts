import type { AnnotationTarget, DrawingTool } from '../types/annotation'

export const ANNOTATION_COLORS = {
  membrane: '#F4D64F',
  perforation: '#4ADE80',
} as const satisfies Record<AnnotationTarget, string>

export const DEFAULT_DRAWING_TOOL: DrawingTool = 'select'

export const DEFAULT_ANNOTATION_TARGET: AnnotationTarget = 'membrane'

export const DEFAULT_ZOOM = 1

export const MIN_ZOOM = 0.25

export const MAX_ZOOM = 8

export const ZOOM_FACTOR = 1.2

export const ANNOTATION_STROKE_WIDTH = 2
