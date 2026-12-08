import { Button } from '@/components/ui/button'

import { POLYGON_MIN_POINTS } from '../constants/annotation'

interface PolygonActionsProps {
  pointCount: number
  disabled?: boolean
  onUndoPoint: () => void
  onCancel: () => void
  onFinish: () => void
}

export function PolygonActions({
  pointCount,
  disabled = false,
  onUndoPoint,
  onCancel,
  onFinish,
}: PolygonActionsProps) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t px-3 py-2">
      <p className="text-xs text-muted-foreground tabular-nums">
        {pointCount} {pointCount === 1 ? 'point' : 'points'}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" disabled={pointCount === 0} onClick={onUndoPoint}>
          Undo point
        </Button>

        <Button variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>

        <Button size="sm" disabled={disabled || pointCount < POLYGON_MIN_POINTS} onClick={onFinish}>
          Finish polygon
        </Button>
      </div>
    </div>
  )
}
