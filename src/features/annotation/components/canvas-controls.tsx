import { Maximize, ZoomIn, ZoomOut } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

import { MAX_ZOOM, MIN_ZOOM } from '../constants/annotation'

interface CanvasControlsProps {
  zoom: number
  disabled?: boolean
  onZoomIn: () => void
  onZoomOut: () => void
  onReset: () => void
}

export function CanvasControls({
  zoom,
  disabled = false,
  onZoomIn,
  onZoomOut,
  onReset,
}: CanvasControlsProps) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 border-t px-3 py-2 sm:justify-between">
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          disabled={disabled || zoom <= MIN_ZOOM}
          onClick={onZoomOut}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <ZoomOut />
        </Button>

        <span
          className="min-w-12 text-center text-xs font-medium tabular-nums"
          aria-label={`Zoom ${Math.round(zoom * 100)} percent`}
        >
          {Math.round(zoom * 100)}%
        </span>

        <Button
          variant="ghost"
          size="icon"
          disabled={disabled || zoom >= MAX_ZOOM}
          onClick={onZoomIn}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <ZoomIn />
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Separator orientation="vertical" className="h-6 sm:hidden" />

        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={onReset}
          aria-label="Fit image to view"
          title="Fit to view"
        >
          <Maximize data-icon="inline-start" />
          Fit to view
        </Button>
      </div>
    </div>
  )
}
