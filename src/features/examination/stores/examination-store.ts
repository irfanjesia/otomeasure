import { createStore } from 'zustand/vanilla'

import { annotationHistoryReducer } from '@/features/annotation/utils/annotation-history'

import type {
  AnnotationAction,
  AnnotationHistory,
} from '@/features/annotation/utils/annotation-history'
import type { AudiometryInformation } from '@/features/audiometry/types/audiometry'

import { createBilateralExaminationData, updateEarExaminationData } from '../utils/examination-data'

import type {
  BilateralExaminationData,
  EarSide,
  ExaminationImage,
  ExaminationInformation,
  ExaminationSide,
  ReadyExaminationSetup,
} from '../types/examination'

interface ExaminationStore {
  examination: BilateralExaminationData
  activeEar: EarSide
  examinationSide: ExaminationSide | null
  annotationHistories: Record<EarSide, AnnotationHistory>
  startExamination: (examination: ReadyExaminationSetup) => void
  resetExamination: () => void
  setActiveEar: (earSide: EarSide) => void
  setInformation: (information: ExaminationInformation) => void
  setAudiometry: (audiometry: AudiometryInformation) => void
  setEarImage: (earSide: EarSide, image: ExaminationImage | null) => void
  dispatchAnnotation: (earSide: EarSide, action: AnnotationAction) => void
}

function createAnnotationHistory(): AnnotationHistory {
  return { past: [], present: [], future: [] }
}

function createSessionState() {
  const examination = createBilateralExaminationData()

  return {
    examination,
    activeEar: 'left' as EarSide,
    examinationSide: null,
    annotationHistories: {
      left: { ...createAnnotationHistory(), present: examination.ears.left.annotations },
      right: { ...createAnnotationHistory(), present: examination.ears.right.annotations },
    },
  }
}

export function createExaminationStore() {
  return createStore<ExaminationStore>()((set) => ({
    ...createSessionState(),
    startExamination: (setup) => {
      const state = createSessionState()

      if (setup.earSide === 'bilateral') {
        set({
          ...state,
          examinationSide: 'bilateral',
          examination: {
            ...state.examination,
            ears: {
              left: { ...state.examination.ears.left, image: setup.images.left },
              right: { ...state.examination.ears.right, image: setup.images.right },
            },
          },
        })
        return
      }

      const { earSide, image } = setup

      set({
        ...state,
        activeEar: earSide,
        examinationSide: earSide,
        examination: updateEarExaminationData(state.examination, earSide, {
          ...state.examination.ears[earSide],
          image,
        }),
      })
    },
    resetExamination: () => set(createSessionState()),
    setActiveEar: (activeEar) => set({ activeEar }),
    setInformation: (information) =>
      set((state) => ({ examination: { ...state.examination, information } })),
    setAudiometry: (audiometry) =>
      set((state) => ({ examination: { ...state.examination, audiometry } })),
    setEarImage: (earSide, image) =>
      set((state) => {
        if (state.examination.ears[earSide].image === image) return state

        const history = createAnnotationHistory()

        return {
          examination: updateEarExaminationData(state.examination, earSide, {
            image,
            annotations: history.present,
          }),
          annotationHistories: { ...state.annotationHistories, [earSide]: history },
        }
      }),
    dispatchAnnotation: (earSide, action) =>
      set((state) => {
        const ear = state.examination.ears[earSide]

        if (!ear.image) return state

        const previous = state.annotationHistories[earSide]
        const history = annotationHistoryReducer(previous, action)

        if (history === previous) return state

        return {
          examination: updateEarExaminationData(state.examination, earSide, {
            ...ear,
            annotations: history.present,
          }),
          annotationHistories: { ...state.annotationHistories, [earSide]: history },
        }
      }),
  }))
}
