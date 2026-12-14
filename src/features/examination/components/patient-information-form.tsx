import { useId } from 'react'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

import {
  MAX_EXAMINATION_NOTES_LENGTH,
  MAX_PATIENT_INITIALS_LENGTH,
  PATIENT_AGE_UNIT_OPTIONS,
  PATIENT_SEX_OPTIONS,
} from '../constants/examination'
import {
  getMaximumPatientAge,
  normalizePatientInitials,
  validateExaminationInformation,
} from '../utils/examination-information'

import type { ExaminationInformation, PatientInformation } from '../types/examination'

interface PatientInformationFormProps {
  information: ExaminationInformation
  wide?: boolean
  onChange: (information: ExaminationInformation) => void
}

const SEX_OPTIONS = [{ value: 'unspecified', label: 'Not specified' }, ...PATIENT_SEX_OPTIONS]

export function PatientInformationForm({
  information,
  onChange,
  wide = false,
}: PatientInformationFormProps) {
  const id = useId()

  const { patient, examinationDate, notes } = information

  const errors = validateExaminationInformation(information)
  const maximumAge = getMaximumPatientAge(patient.ageUnit)

  function updatePatient(updates: Partial<PatientInformation>) {
    onChange({
      ...information,
      patient: {
        ...patient,
        ...updates,
      },
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Patient information</CardTitle>

        <CardDescription>
          Provide optional patient and examination information for the report.
        </CardDescription>
      </CardHeader>

      <CardContent className={wide ? 'grid gap-5 md:grid-cols-2 xl:grid-cols-4' : 'space-y-5'}>
        <div className="space-y-2">
          <Label htmlFor={`${id}-initials`}>Patient initials</Label>

          <Input
            id={`${id}-initials`}
            value={patient.initials}
            placeholder="e.g. AB"
            maxLength={MAX_PATIENT_INITIALS_LENGTH}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(errors.initials)}
            aria-describedby={`${id}-initials-description`}
            onChange={(event) => updatePatient({ initials: event.target.value })}
            onBlur={() =>
              updatePatient({
                initials: normalizePatientInitials(patient.initials),
              })
            }
          />

          <p
            id={`${id}-initials-description`}
            className={
              errors.initials ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'
            }
          >
            {errors.initials ?? "Use initials instead of the patient's full name."}
          </p>
        </div>

        <div className={wide ? 'contents' : 'grid gap-5 sm:grid-cols-2'}>
          <div className="space-y-2">
            <Label htmlFor={`${id}-age`}>Age</Label>

            <div className="flex items-center gap-2">
              <Input
                id={`${id}-age`}
                type="number"
                inputMode="numeric"
                min={0}
                max={maximumAge}
                step={1}
                value={patient.age === null || Number.isNaN(patient.age) ? '' : patient.age}
                placeholder="Age"
                autoComplete="off"
                className="min-w-0 flex-1"
                aria-invalid={Boolean(errors.age)}
                aria-describedby={errors.age ? `${id}-age-error` : undefined}
                onChange={(event) => {
                  const input = event.currentTarget

                  updatePatient({
                    age: input.validity.badInput
                      ? NaN
                      : input.value === ''
                        ? null
                        : input.valueAsNumber,
                  })
                }}
              />

              <Select
                items={PATIENT_AGE_UNIT_OPTIONS}
                value={patient.ageUnit}
                onValueChange={(value) => {
                  if ((value === 'years' || value === 'months') && value !== patient.ageUnit) {
                    updatePatient({
                      ageUnit: value,
                      age: null,
                    })
                  }
                }}
              >
                <SelectTrigger className="w-28 shrink-0" aria-label="Age unit">
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>
                  {PATIENT_AGE_UNIT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {errors.age && (
              <p id={`${id}-age-error`} className="text-xs text-destructive">
                {errors.age}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${id}-sex`}>Sex</Label>

            <Select
              items={SEX_OPTIONS}
              value={patient.sex ?? 'unspecified'}
              onValueChange={(value) => {
                if (value === 'unspecified' || value === null) {
                  updatePatient({ sex: null })
                  return
                }

                const option = PATIENT_SEX_OPTIONS.find((option) => option.value === value)

                if (option) {
                  updatePatient({ sex: option.value })
                }
              }}
            >
              <SelectTrigger id={`${id}-sex`} className="w-full">
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                {SEX_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${id}-date`}>Examination date</Label>

          <Input
            id={`${id}-date`}
            type="date"
            value={examinationDate}
            aria-invalid={Boolean(errors.examinationDate)}
            aria-describedby={errors.examinationDate ? `${id}-date-error` : undefined}
            onChange={(event) =>
              onChange({
                ...information,
                examinationDate: event.target.value,
              })
            }
          />

          {errors.examinationDate && (
            <p id={`${id}-date-error`} className="text-xs text-destructive">
              {errors.examinationDate}
            </p>
          )}
        </div>

        <div className={wide ? 'space-y-2 md:col-span-2 xl:col-span-4' : 'space-y-2'}>
          <Label htmlFor={`${id}-notes`}>Examination notes</Label>

          <Textarea
            id={`${id}-notes`}
            value={notes}
            rows={3}
            maxLength={MAX_EXAMINATION_NOTES_LENGTH}
            placeholder="Additional examination observations..."
            aria-invalid={Boolean(errors.notes)}
            aria-describedby={`${id}-notes-description`}
            onChange={(event) =>
              onChange({
                ...information,
                notes: event.target.value,
              })
            }
          />

          <div className="flex items-start justify-between gap-2">
            <p
              id={`${id}-notes-description`}
              className={
                errors.notes ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'
              }
            >
              {errors.notes ?? 'Optional examination observations.'}
            </p>

            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {notes.length}/{MAX_EXAMINATION_NOTES_LENGTH}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
