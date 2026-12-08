import { useState } from 'react'

import type { Annotation } from '../types/annotation'

export function useAnnotationSelection(annotations: Annotation[]) {
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const selectedAnnotation = annotations.find((annotation) => annotation.id === selectedId) ?? null

  function selectAnnotation(id: string) {
    if (!annotations.some((annotation) => annotation.id === id)) {
      return
    }

    setSelectedId(id)
  }

  function clearSelection() {
    setSelectedId(null)
  }

  return {
    selectedAnnotation,
    selectedAnnotationId: selectedAnnotation?.id ?? null,
    selectAnnotation,
    clearSelection,
  }
}
