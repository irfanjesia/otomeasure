import type {
  AudiometryStatus,
  HearingClassification,
  HearingLossDegree,
} from '../types/audiometry'

export const AUDIOMETRY_STATUS_OPTIONS: {
  value: AudiometryStatus
  label: string
}[] = [
  {
    value: 'not-recorded',
    label: 'Not recorded',
  },
  {
    value: 'performed',
    label: 'Performed',
  },
  {
    value: 'not-performed',
    label: 'Not performed',
  },
  {
    value: 'unavailable',
    label: 'Results unavailable',
  },
]

export const HEARING_CLASSIFICATION_OPTIONS: {
  value: HearingClassification
  label: string
}[] = [
  {
    value: 'normal',
    label: 'Normal hearing',
  },
  {
    value: 'conductive',
    label: 'Conductive hearing loss',
  },
  {
    value: 'sensorineural',
    label: 'Sensorineural hearing loss',
  },
  {
    value: 'mixed',
    label: 'Mixed hearing loss',
  },
]

export const HEARING_LOSS_DEGREE_OPTIONS: {
  value: HearingLossDegree
  label: string
}[] = [
  {
    value: 'mild',
    label: 'Mild',
  },
  {
    value: 'moderate',
    label: 'Moderate',
  },
  {
    value: 'moderately-severe',
    label: 'Moderately severe',
  },
  {
    value: 'severe',
    label: 'Severe',
  },
  {
    value: 'profound',
    label: 'Profound',
  },
]

export const MAX_AUDIOMETRY_NOTES_LENGTH = 1000
