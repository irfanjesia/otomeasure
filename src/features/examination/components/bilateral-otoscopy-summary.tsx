import type { EarSide } from '../types/examination'
import type { EarExaminationSummary } from '../utils/examination-summary'

import { OtoscopySummary } from './otoscopy-summary'

interface BilateralOtoscopySummaryProps {
  ears: EarExaminationSummary[]
  onEdit: (ear: EarSide) => void
}

export function BilateralOtoscopySummary({ ears, onEdit }: BilateralOtoscopySummaryProps) {
  return (
    <section aria-label="Bilateral otoscopic findings" className="space-y-4">
      <h2 className="text-lg font-semibold">Otoscopic findings</h2>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        {ears.map(({ examination, annotations, measurement }) => (
          <div key={examination.earSide} className="min-w-0">
            <OtoscopySummary
              examination={examination}
              annotations={annotations}
              measurement={measurement}
              onEdit={() => onEdit(examination.earSide)}
              showEarTitle
            />
          </div>
        ))}
      </div>
    </section>
  )
}
