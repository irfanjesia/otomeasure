import { Hand, Maximize, MousePointer2, ZoomIn, ZoomOut } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

import { MAX_ZOOM, MIN_ZOOM } from '../constants/annotation'

interface CanvasControlsProps {
  zoom: number
  isPanMode: boolean
  disabled?: boolean
  onPanModeChange: (enabled: boolean) => void
  onZoomIn: () => void
  onZoomOut: () => void
  onReset: () => void
}

export function CanvasControls({
  zoom,
  isPanMode,
  disabled = false,
  onPanModeChange,
  onZoomIn,
  onZoomOut,
  onReset,
}: CanvasControlsProps) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 border-t px-3 py-2 sm:justify-between">
      <div className="flex items-center gap-1">
        <Button
          variant={!isPanMode ? 'default' : 'ghost'}
          size="icon"
          disabled={disabled}
          onClick={() => onPanModeChange(false)}
          aria-label="Select mode"
          aria-pressed={!isPanMode}
          title="Select mode"
        >
          <MousePointer2 />
        </Button>

        <Button
          variant={isPanMode ? 'default' : 'ghost'}
          size="icon"
          disabled={disabled}
          onClick={() => onPanModeChange(true)}
          aria-label="Pan mode"
          aria-pressed={isPanMode}
          title="Pan mode"
        >
          <Hand />
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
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

        <Separator orientation="vertical" className="h-6" />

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
