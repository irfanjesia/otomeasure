import { Pencil } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

import type { EarSide, ExaminationSide } from '@/features/examination/types/examination'

import {
  AUDIOMETRY_STATUS_OPTIONS,
  HEARING_CLASSIFICATION_OPTIONS,
  HEARING_LOSS_DEGREE_OPTIONS,
} from '../constants/audiometry'
import { hasHearingLoss } from '../utils/audiometry'

import type { AudiometryInformation, EarAudiometryResult } from '../types/audiometry'

interface AudiometrySummaryProps {
  earSide: ExaminationSide
  information: AudiometryInformation
  onEdit: () => void
}

interface EarAudiometrySummaryProps {
  label: string
  result: EarAudiometryResult
}

function EarAudiometrySummary({ label, result }: EarAudiometrySummaryProps) {
  const classificationLabel =
    HEARING_CLASSIFICATION_OPTIONS.find((option) => option.value === result.classification)
      ?.label ?? 'Not assessed'

  const degreeLabel =
    HEARING_LOSS_DEGREE_OPTIONS.find((option) => option.value === result.degree)?.label ??
    'Not specified'

  return (
    <div className="min-w-0 space-y-3 rounded-lg border p-4">
      <h3 className="text-sm font-medium">{label}</h3>

      <dl className="space-y-3 text-sm">
        <div className="space-y-1">
          <dt className="text-xs text-muted-foreground">Hearing classification</dt>
          <dd className="font-medium">{classificationLabel}</dd>
        </div>

        {hasHearingLoss(result.classification) && (
          <div className="space-y-1">
            <dt className="text-xs text-muted-foreground">Degree of hearing loss</dt>
            <dd className="font-medium">{degreeLabel}</dd>
          </div>
        )}
      </dl>
    </div>
  )
}

export function AudiometrySummary({ earSide, information, onEdit }: AudiometrySummaryProps) {
  const { status, notes } = information

  const examinedEars: EarSide[] = earSide === 'bilateral' ? ['left', 'right'] : [earSide]

  const statusLabel =
    AUDIOMETRY_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? 'Not recorded'

  const normalizedNotes = notes.trim()

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Audiometry examination</CardTitle>

          <Button
            variant="outline"
            size="sm"
            onClick={onEdit}
            aria-label="Edit audiometry examination"
          >
            <Pencil data-icon="inline-start" aria-hidden="true" />
            Edit
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <dl className="text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Audiometry status</dt>
            <dd className="text-right font-medium">{statusLabel}</dd>
          </div>
        </dl>

        {status === 'performed' && (
          <div
            className={
              earSide === 'bilateral' ? 'grid items-start gap-4 sm:grid-cols-2' : undefined
            }
          >
            {examinedEars.map((side) => (
              <EarAudiometrySummary
                key={side}
                label={side === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'}
                result={information[side]}
              />
            ))}
          </div>
        )}

        {normalizedNotes && (
          <>
            <Separator />

            <div className="space-y-2">
              <h3 className="text-sm font-medium">Audiometry notes</h3>

              <p className="text-sm wrap-break-word whitespace-pre-wrap text-muted-foreground">
                {normalizedNotes}
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
