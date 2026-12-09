import { MAX_ANNOTATION_HISTORY } from '../constants/annotation'

import type { Annotation } from '../types/annotation'

export interface AnnotationHistory {
  past: Annotation[][]
  present: Annotation[]
  future: Annotation[][]
}

export type AnnotationAction =
  | {
      type: 'add'
      annotation: Annotation
    }
  | {
      type: 'update'
      annotation: Annotation
    }
  | {
      type: 'remove'
      id: string
    }
  | {
      type: 'clear'
    }
  | {
      type: 'undo'
    }
  | {
      type: 'redo'
    }

export const initialAnnotationHistory: AnnotationHistory = {
  past: [],
  present: [],
  future: [],
}

function commitHistory(state: AnnotationHistory, annotations: Annotation[]): AnnotationHistory {
  if (annotations === state.present) return state

  return {
    past: [...state.past, state.present].slice(-MAX_ANNOTATION_HISTORY),
    present: annotations,
    future: [],
  }
}

export function annotationHistoryReducer(
  state: AnnotationHistory,
  action: AnnotationAction,
): AnnotationHistory {
  switch (action.type) {
    case 'add': {
      const { annotation } = action

      const hasMembrane = state.present.some((item) => item.target === 'membrane')

      const hasDuplicateId = state.present.some((item) => item.id === annotation.id)

      if (hasDuplicateId) return state

      if (annotation.target === 'membrane' && hasMembrane) {
        return state
      }

      if (annotation.target === 'perforation' && !hasMembrane) {
        return state
      }

      return commitHistory(state, [...state.present, annotation])
    }

    case 'update': {
      const { annotation } = action

      const existing = state.present.find((item) => item.id === annotation.id)

      if (!existing || existing === annotation) {
        return state
      }

      if (existing.target !== annotation.target || existing.type !== annotation.type) {
        return state
      }

      return commitHistory(
        state,
        state.present.map((item) => (item.id === annotation.id ? annotation : item)),
      )
    }

    case 'remove': {
      const annotation = state.present.find((item) => item.id === action.id)

      if (!annotation) return state

      if (annotation.target === 'membrane') {
        return commitHistory(state, [])
      }

      return commitHistory(
        state,
        state.present.filter((item) => item.id !== action.id),
      )
    }

    case 'clear': {
      if (state.present.length === 0) {
        return state
      }

      return commitHistory(state, [])
    }

    case 'undo': {
      if (state.past.length === 0) {
        return state
      }

      const previous = state.past[state.past.length - 1]

      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future],
      }
    }

    case 'redo': {
      if (state.future.length === 0) {
        return state
      }

      const next = state.future[0]

      return {
        past: [...state.past, state.present].slice(-MAX_ANNOTATION_HISTORY),
        present: next,
        future: state.future.slice(1),
      }
    }

    default:
      return state
  }
}
