import { useId } from 'react'

import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import {
  HEARING_CLASSIFICATION_OPTIONS,
  HEARING_LOSS_DEGREE_OPTIONS,
} from '../constants/audiometry'

import { hasHearingLoss, updateHearingClassification } from '../utils/audiometry'

import type { EarAudiometryResult } from '../types/audiometry'

interface EarAudiometryFormProps {
  label: string
  result: EarAudiometryResult
  degreeError?: string
  onChange: (result: EarAudiometryResult) => void
}

const CLASSIFICATION_OPTIONS = [
  { value: 'unspecified', label: 'Not assessed' },
  ...HEARING_CLASSIFICATION_OPTIONS,
]

const DEGREE_OPTIONS = [
  { value: 'unspecified', label: 'Not specified' },
  ...HEARING_LOSS_DEGREE_OPTIONS,
]

export function EarAudiometryForm({
  label,
  result,
  degreeError,
  onChange,
}: EarAudiometryFormProps) {
  const id = useId()

  return (
    <fieldset className="space-y-4 rounded-lg border p-4">
      <legend className="px-1 text-sm font-medium">{label}</legend>

      <div className="space-y-2">
        <Label htmlFor={`${id}-classification`}>Hearing classification</Label>

        <Select
          items={CLASSIFICATION_OPTIONS}
          value={result.classification ?? 'unspecified'}
          onValueChange={(value) => {
            if (value === 'unspecified' || value === null) {
              onChange(updateHearingClassification(result, null))
              return
            }

            const option = HEARING_CLASSIFICATION_OPTIONS.find((option) => option.value === value)

            if (option) {
              onChange(updateHearingClassification(result, option.value))
            }
          }}
        >
          <SelectTrigger id={`${id}-classification`} className="w-full">
            <SelectValue />
          </SelectTrigger>

          <SelectContent>
            {CLASSIFICATION_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {hasHearingLoss(result.classification) && (
        <div className="space-y-2">
          <Label htmlFor={`${id}-degree`}>Degree of hearing loss</Label>

          <Select
            items={DEGREE_OPTIONS}
            value={result.degree ?? 'unspecified'}
            onValueChange={(value) => {
              if (value === 'unspecified' || value === null) {
                onChange({
                  ...result,
                  degree: null,
                })

                return
              }

              const option = HEARING_LOSS_DEGREE_OPTIONS.find((option) => option.value === value)

              if (option) {
                onChange({
                  ...result,
                  degree: option.value,
                })
              }
            }}
          >
            <SelectTrigger
              id={`${id}-degree`}
              className="w-full"
              aria-invalid={Boolean(degreeError)}
              aria-describedby={degreeError ? `${id}-degree-error` : undefined}
            >
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              {DEGREE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {degreeError && (
        <p id={`${id}-degree-error`} className="text-xs text-destructive">
          {degreeError}
        </p>
      )}
    </fieldset>
  )
}
