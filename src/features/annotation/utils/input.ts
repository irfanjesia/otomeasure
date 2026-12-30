import { DEFAULT_ANNOTATION_INPUT_SETTINGS } from '../constants/input'

import type { DrawingTool } from '../types/annotation'
import type {
  AnnotationInputMode,
  AnnotationInputSettings,
  PointerInputType,
  PointerInteraction,
  PointerInteractionContext,
} from '../types/input'

export function createAnnotationInputSettings(): AnnotationInputSettings {
  return { ...DEFAULT_ANNOTATION_INPUT_SETTINGS }
}

export function canScrollCanvasPage(
  inputMode: AnnotationInputMode,
  activeTool: DrawingTool,
  hasSelectedAnnotation: boolean,
): boolean {
  return inputMode === 'standard' && activeTool === 'select' && !hasSelectedAnnotation
}

export function normalizePointerType(pointerType: string): PointerInputType {
  switch (pointerType) {
    case 'mouse':
    case 'pen':
    case 'touch':
      return pointerType

    default:
      return 'unknown'
  }
}

export function getPointerInteraction({
  inputMode,
  pointerType,
  isPenActive,
  isPanMode,
}: PointerInteractionContext): PointerInteraction {
  if (isPenActive && pointerType !== 'pen') {
    return 'ignore'
  }

  if (inputMode === 'standard') {
    return 'tool'
  }

  switch (pointerType) {
    case 'pen':
      return 'tool'

    case 'touch':
      return 'navigation'

    case 'mouse':
      return isPanMode ? 'tool' : 'ignore'

    default:
      return 'ignore'
  }
}
