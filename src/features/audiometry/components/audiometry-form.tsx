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

import type { EarSide, ExaminationSide } from '@/features/examination/types/examination'

import { AUDIOMETRY_STATUS_OPTIONS, MAX_AUDIOMETRY_NOTES_LENGTH } from '../constants/audiometry'
import { updateAudiometryStatus, validateAudiometryInformation } from '../utils/audiometry'

import type { AudiometryInformation, AudiometryStatus } from '../types/audiometry'

import { EarAudiometryForm } from './ear-audiometry-form'

interface AudiometryFormProps {
  earSide: ExaminationSide
  information: AudiometryInformation
  onChange: (information: AudiometryInformation) => void
}

export function AudiometryForm({ earSide, information, onChange }: AudiometryFormProps) {
  const [pendingStatus, setPendingStatus] = useState<AudiometryStatus | null>(null)
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false)

  const cancelButtonRef = useRef<HTMLButtonElement>(null)
  const statusTriggerRef = useRef<HTMLButtonElement>(null)
  const confirmedStatusRef = useRef<AudiometryStatus | null>(null)

  const id = useId()

  const { status, notes } = information
  const errors = validateAudiometryInformation(information, earSide)

  const examinedEars: EarSide[] = earSide === 'bilateral' ? ['left', 'right'] : [earSide]

  const hasRecordedFindings =
    information.left.classification !== null ||
    information.right.classification !== null ||
    information.left.degree !== null ||
    information.right.degree !== null

  const pendingStatusLabel = AUDIOMETRY_STATUS_OPTIONS.find(
    (option) => option.value === pendingStatus,
  )?.label

  function handleStatusChange(nextStatus: AudiometryStatus) {
    if (nextStatus === status || pendingStatus !== null) return

    if (status === 'performed' && nextStatus !== 'performed' && hasRecordedFindings) {
      setPendingStatus(nextStatus)
      setIsConfirmationOpen(true)

      return
    }

    onChange(updateAudiometryStatus(information, nextStatus))
  }

  function handleConfirmStatusChange() {
    if (pendingStatus === null || !isConfirmationOpen) return

    confirmedStatusRef.current = pendingStatus

    setIsConfirmationOpen(false)
  }

  function handleCancelStatusChange() {
    setIsConfirmationOpen(false)
  }

  function handleStatusChangeCloseComplete() {
    const confirmedStatus = confirmedStatusRef.current

    confirmedStatusRef.current = null

    setPendingStatus(null)

    if (confirmedStatus !== null) {
      onChange(updateAudiometryStatus(information, confirmedStatus))
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Audiometry findings</CardTitle>

        <CardDescription>
          {earSide === 'bilateral'
            ? 'Record available audiometry findings for either or both ears. Audiometry is optional.'
            : `Record audiometry findings for the ${earSide} ear. Audiometry is optional.`}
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
            <div className={earSide === 'bilateral' ? 'grid gap-4 md:grid-cols-2' : undefined}>
              {examinedEars.map((side) => (
                <EarAudiometryForm
                  key={side}
                  label={side === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'}
                  result={information[side]}
                  degreeError={side === 'left' ? errors.leftDegree : errors.rightDegree}
                  onChange={(nextResult) =>
                    onChange({
                      ...information,
                      [side]: nextResult,
                    })
                  }
                />
              ))}
            </div>

            {earSide === 'bilateral' && (
              <p className="text-xs text-muted-foreground">
                Record findings for at least one ear. Leave the other ear as Not assessed if needed.
              </p>
            )}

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
        open={isConfirmationOpen}
        onOpenChange={(open) => {
          if (!open) {
            handleCancelStatusChange()
          }
        }}
        onOpenChangeComplete={(open) => {
          if (!open) {
            handleStatusChangeCloseComplete()
          }
        }}
      >
        <AlertDialogContent initialFocus={cancelButtonRef} finalFocus={statusTriggerRef}>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear audiometry findings?</AlertDialogTitle>

            <AlertDialogDescription>
              Changing the audiometry status to {pendingStatusLabel ?? 'the selected status'} will
              clear the recorded hearing classification and degree. Audiometry notes will be
              preserved.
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
