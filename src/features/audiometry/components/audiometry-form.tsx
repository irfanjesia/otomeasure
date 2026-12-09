import { useId, useRef, useState } from 'react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

import { AUDIOMETRY_STATUS_OPTIONS, MAX_AUDIOMETRY_NOTES_LENGTH } from '../constants/audiometry'

import { updateAudiometryStatus, validateAudiometryInformation } from '../utils/audiometry'

import type { AudiometryInformation, AudiometryStatus } from '../types/audiometry'

import { EarAudiometryForm } from './ear-audiometry-form'

interface AudiometryFormProps {
  information: AudiometryInformation
  onChange: (information: AudiometryInformation) => void
}

export function AudiometryForm({ information, onChange }: AudiometryFormProps) {
  const id = useId()

  const [pendingStatus, setPendingStatus] = useState<AudiometryStatus | null>(null)

  const cancelButtonRef = useRef<HTMLButtonElement>(null)
  const statusTriggerRef = useRef<HTMLButtonElement>(null)

  const { status, left, right, notes } = information

  const errors = validateAudiometryInformation(information)

  const hasRecordedFindings =
    left.classification !== null ||
    right.classification !== null ||
    left.degree !== null ||
    right.degree !== null

  function handleStatusChange(nextStatus: AudiometryStatus) {
    if (nextStatus === status) return

    if (status === 'performed' && nextStatus !== 'performed' && hasRecordedFindings) {
      setPendingStatus(nextStatus)
      return
    }

    onChange(updateAudiometryStatus(information, nextStatus))
  }

  function handleConfirmStatusChange() {
    if (pendingStatus === null) return

    onChange(updateAudiometryStatus(information, pendingStatus))
    setPendingStatus(null)
  }

  function handleCancelStatusChange() {
    setPendingStatus(null)
  }

  const pendingStatusLabel = AUDIOMETRY_STATUS_OPTIONS.find(
    (option) => option.value === pendingStatus,
  )?.label

  return (
    <Card>
      <CardHeader>
        <CardTitle>Audiometry findings</CardTitle>

        <CardDescription>
          Record audiometry findings as determined by the examiner. This examination is optional.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor={`${id}-status`}>Audiometry status</Label>

          <Select
            items={AUDIOMETRY_STATUS_OPTIONS}
            value={status}
            onValueChange={(value) => {
              const option = AUDIOMETRY_STATUS_OPTIONS.find((option) => option.value === value)

              if (option) {
                handleStatusChange(option.value)
              }
            }}
          >
            <SelectTrigger
              ref={statusTriggerRef}
              id={`${id}-status`}
              className="w-full"
              aria-describedby={
                status === 'performed' && hasRecordedFindings
                  ? `${id}-status-description`
                  : undefined
              }
            >
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              {AUDIOMETRY_STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {status === 'performed' && hasRecordedFindings && (
            <p id={`${id}-status-description`} className="text-xs text-muted-foreground">
              Changing the status will clear recorded ear findings.
            </p>
          )}
        </div>

        {status === 'performed' && (
          <div className="space-y-3">
            <div className="grid gap-4 sm:grid-cols-2">
              <EarAudiometryForm
                label="Right ear (AD)"
                result={right}
                degreeError={errors.rightDegree}
                onChange={(result) =>
                  onChange({
                    ...information,
                    right: result,
                  })
                }
              />

              <EarAudiometryForm
                label="Left ear (AS)"
                result={left}
                degreeError={errors.leftDegree}
                onChange={(result) =>
                  onChange({
                    ...information,
                    left: result,
                  })
                }
              />
            </div>

            {errors.findings && (
              <p className="text-xs text-destructive" role="alert">
                {errors.findings}
              </p>
            )}
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor={`${id}-notes`}>Audiometry notes</Label>

          <Textarea
            id={`${id}-notes`}
            value={notes}
            rows={3}
            maxLength={MAX_AUDIOMETRY_NOTES_LENGTH}
            placeholder="Additional audiometry findings..."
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
              {errors.notes ?? 'Optional audiometry observations.'}
            </p>

            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {notes.length}/{MAX_AUDIOMETRY_NOTES_LENGTH}
            </span>
          </div>
        </div>
      </CardContent>

      <AlertDialog
        open={pendingStatus !== null}
        onOpenChange={(open) => {
          if (!open) {
            handleCancelStatusChange()
          }
        }}
      >
        <AlertDialogContent initialFocus={cancelButtonRef} finalFocus={statusTriggerRef}>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear audiometry findings?</AlertDialogTitle>

            <AlertDialogDescription>
              Changing the audiometry status to {pendingStatusLabel ?? 'the selected status'} will
              clear the recorded hearing classifications and degrees for both ears. Audiometry notes
              will be preserved.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel ref={cancelButtonRef}>Cancel</AlertDialogCancel>

            <AlertDialogAction variant="destructive" onClick={handleConfirmStatusChange}>
              Clear findings
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
