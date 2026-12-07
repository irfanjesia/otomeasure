import { Download, Info } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

export function MeasurementPanel() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Measurement</CardTitle>

        <p className="text-sm text-muted-foreground">Tympanic membrane analysis</p>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Perforated area</p>

          <div className="flex items-baseline gap-1">
            <span className="text-4xl font-semibold tracking-tight text-muted-foreground tabular-nums">
              —
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-muted" />

          <p className="text-xs text-muted-foreground">Awaiting annotations</p>
        </div>

        <Separator />

        <dl className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Membrane area</dt>

            <dd className="font-medium tabular-nums">—</dd>
          </div>

          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Perforation area</dt>

            <dd className="font-medium tabular-nums">—</dd>
          </div>

          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Remaining area</dt>

            <dd className="font-medium tabular-nums">—</dd>
          </div>
        </dl>

        <Separator />

        <div className="flex items-start gap-2">
          <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />

          <p className="text-xs leading-relaxed text-muted-foreground">
            Measurements are based on manually outlined two-dimensional image areas.
          </p>
        </div>

        <Button className="w-full" disabled>
          <Download data-icon="inline-start" />
          Export result
        </Button>
      </CardContent>
    </Card>
  )
}
