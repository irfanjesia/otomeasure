import type {
  EarSide,
  ExaminationImage,
  ExaminationSide,
  ReadyExamination,
  ReadyExaminationSetup,
} from '../types/examination'

export interface ExaminationSetupData {
  earSide: ExaminationSide
  images: Record<EarSide, ExaminationImage | null>
  loading: Record<EarSide, boolean>
}

export function createExaminationSetupData(): ExaminationSetupData {
  return {
    earSide: 'left',
    images: { left: null, right: null },
    loading: { left: false, right: false },
  }
}

export function updateSetupImage(
  setup: ExaminationSetupData,
  earSide: EarSide,
  image: ExaminationImage | null,
): ExaminationSetupData {
  return {
    ...setup,
    images: { ...setup.images, [earSide]: image },
  }
}

export function updateSetupLoading(
  setup: ExaminationSetupData,
  earSide: EarSide,
  isLoading: boolean,
): ExaminationSetupData {
  return {
    ...setup,
    loading: { ...setup.loading, [earSide]: isLoading },
  }
}

export function getReadyExaminationSetup(
  setup: ExaminationSetupData,
): ReadyExaminationSetup | null {
  const { earSide, images, loading } = setup

  if (earSide === 'bilateral') {
    if (loading.left || loading.right || !images.left || !images.right) return null

    return { earSide, images: { left: images.left, right: images.right } }
  }

  const image = images[earSide]

  if (loading[earSide] || !image) return null

  return { earSide, image }
}

// Bilateral navigation and reporting must be available before starting both ears.
export function getStartableExaminationSetup(setup: ExaminationSetupData): ReadyExamination | null {
  const ready = getReadyExaminationSetup(setup)

  if (!ready || ready.earSide === 'bilateral' || setup.loading.left || setup.loading.right) {
    return null
  }

  return ready
}
