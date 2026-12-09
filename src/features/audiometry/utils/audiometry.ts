import { MAX_AUDIOMETRY_NOTES_LENGTH } from '../constants/audiometry'

import type {
  AudiometryInformation,
  AudiometryStatus,
  EarAudiometryResult,
  HearingClassification,
} from '../types/audiometry'

export function createEarAudiometryResult(): EarAudiometryResult {
  return {
    classification: null,
    degree: null,
  }
}

export function createAudiometryInformation(): AudiometryInformation {
  return {
    status: 'not-recorded',
    left: createEarAudiometryResult(),
    right: createEarAudiometryResult(),
    notes: '',
  }
}

export function hasHearingLoss(classification: HearingClassification | null): boolean {
  return classification !== null && classification !== 'normal'
}

export function updateHearingClassification(
  result: EarAudiometryResult,
  classification: HearingClassification | null,
): EarAudiometryResult {
  return {
    classification,
    degree:
      classification === result.classification && hasHearingLoss(classification)
        ? result.degree
        : null,
  }
}

export function updateAudiometryStatus(
  information: AudiometryInformation,
  status: AudiometryStatus,
): AudiometryInformation {
  if (status === 'performed') {
    return {
      ...information,
      status,
    }
  }

  return {
    ...information,
    status,
    left: createEarAudiometryResult(),
    right: createEarAudiometryResult(),
  }
}

export function normalizeEarAudiometryResult(result: EarAudiometryResult): EarAudiometryResult {
  return {
    ...result,
    degree: hasHearingLoss(result.classification) ? result.degree : null,
  }
}

export function normalizeAudiometryInformation(
  information: AudiometryInformation,
): AudiometryInformation {
  const isPerformed = information.status === 'performed'

  return {
    ...information,
    left: isPerformed
      ? normalizeEarAudiometryResult(information.left)
      : createEarAudiometryResult(),
    right: isPerformed
      ? normalizeEarAudiometryResult(information.right)
      : createEarAudiometryResult(),
    notes: information.notes.trim(),
  }
}

export type AudiometryInformationErrors = Partial<
  Record<'findings' | 'leftDegree' | 'rightDegree' | 'notes', string>
>

export function validateAudiometryInformation(
  information: AudiometryInformation,
): AudiometryInformationErrors {
  const errors: AudiometryInformationErrors = {}

  if (information.status === 'performed') {
    const { left, right } = information

    if (left.classification === null && right.classification === null) {
      errors.findings = 'Select a hearing classification for at least one ear.'
    }

    if (left.degree !== null && !hasHearingLoss(left.classification)) {
      errors.leftDegree = 'Degree requires a hearing loss classification.'
    }

    if (right.degree !== null && !hasHearingLoss(right.classification)) {
      errors.rightDegree = 'Degree requires a hearing loss classification.'
    }
  }

  if (information.notes.trim().length > MAX_AUDIOMETRY_NOTES_LENGTH) {
    errors.notes = `Audiometry notes must not exceed ${MAX_AUDIOMETRY_NOTES_LENGTH} characters.`
  }

  return errors
}
