import { Maximize, ZoomIn, ZoomOut } from 'lucide-react'

import { Button } from '@/components/ui/button'

import { MAX_ZOOM, MIN_ZOOM } from '../constants/annotation'

import { KeyboardShortcutsDialog } from './keyboard-shortcuts-dialog'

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
          <ZoomOut aria-hidden="true" />
        </Button>

        <span
          className="min-w-12 text-center text-xs font-medium tabular-nums"
          aria-label={`Zoom ${Math.round(zoom * 100)} percent relative to fit to view`}
          title="Zoom relative to fit to view"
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
          <ZoomIn aria-hidden="true" />
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <div aria-hidden="true" className="h-6 w-px shrink-0 bg-border sm:hidden" />

        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={onReset}
          aria-label="Fit image to view"
          title="Fit to view"
        >
          <Maximize data-icon="inline-start" aria-hidden="true" />
          Fit to view
        </Button>

        <KeyboardShortcutsDialog />
      </div>
    </div>
  )
}
