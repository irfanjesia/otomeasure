import { useId } from 'react'
import { Maximize, Search, ZoomIn, ZoomOut } from 'lucide-react'

import { Button } from '@/components/ui/button'

import { MAX_ZOOM, MIN_ZOOM } from '../constants/annotation'
import { MAGNIFIER_ZOOM_OPTIONS } from '../constants/magnifier'

import type { MagnifierSettings, MagnifierZoom } from '../types/magnifier'

import { KeyboardShortcutsDialog } from './keyboard-shortcuts-dialog'

interface CanvasControlsProps {
  zoom: number
  disabled?: boolean
  magnifierDisabled?: boolean
  magnifierSettings: MagnifierSettings
  onZoomIn: () => void
  onZoomOut: () => void
  onReset: () => void
  onMagnifierToggle: () => void
  onMagnifierZoomChange: (zoom: MagnifierZoom) => void
}

export function CanvasControls({
  zoom,
  disabled = false,
  magnifierDisabled = false,
  magnifierSettings,
  onZoomIn,
  onZoomOut,
  onReset,
  onMagnifierToggle,
  onMagnifierZoomChange,
}: CanvasControlsProps) {
  const magnifierDescriptionId = useId()

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-1 border-t px-1.5 py-2 @min-[460px]:gap-2 @min-[460px]:px-3">
      <div className="flex min-w-0 items-center justify-center gap-0.5 @min-[460px]:gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="size-11 lg:size-8"
          disabled={disabled || zoom <= MIN_ZOOM}
          onClick={onZoomOut}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <ZoomOut aria-hidden="true" />
        </Button>

        <span
          className="min-w-9 text-center text-xs font-medium tabular-nums @min-[460px]:min-w-12"
          aria-label={`Zoom ${Math.round(zoom * 100)} percent relative to fit to view`}
          title="Zoom relative to fit to view"
        >
          {Math.round(zoom * 100)}%
        </span>

        <Button
          variant="ghost"
          size="icon"
          className="size-11 lg:size-8"
          disabled={disabled || zoom >= MAX_ZOOM}
          onClick={onZoomIn}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <ZoomIn aria-hidden="true" />
        </Button>
      </div>

      <div className="flex max-w-full flex-wrap items-center justify-center gap-0.5 @min-[460px]:gap-2">
        <Button
          variant="outline"
          size="sm"
          className="h-11 w-11 lg:h-7 @min-[460px]:w-auto"
          disabled={disabled}
          onClick={onReset}
          aria-label="Fit image to view"
          title="Fit to view"
        >
          <Maximize data-icon="inline-start" className="size-4" aria-hidden="true" />
          <span className="hidden @min-[460px]:inline">Fit to view</span>
        </Button>

        <Button
          variant={magnifierSettings.enabled ? 'secondary' : 'outline'}
          size="sm"
          className="h-11 w-11 lg:h-7 @min-[460px]:w-auto"
          disabled={magnifierDisabled}
          aria-label="Toggle magnifier"
          aria-describedby={magnifierSettings.enabled ? magnifierDescriptionId : undefined}
          aria-pressed={magnifierSettings.enabled}
          aria-keyshortcuts="M"
          title="Magnifier (M) — available with mouse or stylus input"
          onClick={onMagnifierToggle}
        >
          <Search data-icon="inline-start" className="size-4" aria-hidden="true" />
          <span className="hidden @min-[460px]:inline">Magnifier</span>
        </Button>

        <KeyboardShortcutsDialog />
      </div>

      {magnifierSettings.enabled && (
        <div className="flex w-full justify-center">
          <div
            role="group"
            aria-label="Magnifier zoom"
            className="flex items-center gap-0.5 rounded-lg border bg-muted/50 p-0.5"
          >
            {MAGNIFIER_ZOOM_OPTIONS.map((option) => (
              <Button
                key={option}
                variant={magnifierSettings.zoom === option ? 'secondary' : 'ghost'}
                size="xs"
                className="h-11 min-w-11 lg:h-6 lg:min-w-0"
                disabled={magnifierDisabled}
                aria-label={`Magnifier ${option} times`}
                aria-pressed={magnifierSettings.zoom === option}
                onClick={() => onMagnifierZoomChange(option)}
              >
                {option}×
              </Button>
            ))}
          </div>
        </div>
      )}

      {magnifierSettings.enabled && (
        <p
          id={magnifierDescriptionId}
          className="w-full text-center text-xs text-muted-foreground"
          role="status"
        >
          Magnifier requires mouse or stylus input.
        </p>
      )}
    </div>
  )
}
