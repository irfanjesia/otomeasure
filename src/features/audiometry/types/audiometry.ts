export type HearingClassification = 'normal' | 'conductive' | 'sensorineural' | 'mixed'

export type HearingLossDegree = 'mild' | 'moderate' | 'moderately-severe' | 'severe' | 'profound'

export type AudiometryStatus = 'not-recorded' | 'performed' | 'not-performed' | 'unavailable'

export interface EarAudiometryResult {
  classification: HearingClassification | null
  degree: HearingLossDegree | null
}

export interface AudiometryInformation {
  status: AudiometryStatus
  left: EarAudiometryResult
  right: EarAudiometryResult
  notes: string
}
