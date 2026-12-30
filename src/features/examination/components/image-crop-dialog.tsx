import { useEffect, useRef, useState } from 'react'
import type { PointerEvent, RefObject } from 'react'
import { Crop, LoaderCircle, RotateCcw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

import { useLocalImage } from '@/features/annotation/hooks/use-local-image'

import { getOriginalExaminationImage } from '../utils/examination-image'
import { cropExaminationImage } from '../utils/image-crop'

import type { ExaminationImage, ImageCrop } from '../types/examination'

interface ImageCropDialogProps {
  image: ExaminationImage
  onApply: (image: ExaminationImage) => void
  onClose: () => void
  returnFocusRef: RefObject<HTMLButtonElement | null>
}

type CropMode = 'draw' | 'move' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

interface CropPoint {
  x: number
  y: number
}

interface CropDrag {
  pointerId: number
  start: CropPoint
  crop: ImageCrop
  mode: CropMode
}

const CROP_HANDLES = [
  { mode: 'top-left', className: 'top-0 left-0 cursor-nwse-resize' },
  { mode: 'top-right', className: 'top-0 right-0 cursor-nesw-resize' },
  { mode: 'bottom-left', className: 'bottom-0 left-0 cursor-nesw-resize' },
  { mode: 'bottom-right', className: 'right-0 bottom-0 cursor-nwse-resize' },
] as const

const CROP_FIELDS = [
  { field: 'x', label: 'Left (px)' },
  { field: 'y', label: 'Top (px)' },
  { field: 'width', label: 'Width (px)' },
  { field: 'height', label: 'Height (px)' },
] as const

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max))
}

function getDragCrop(
  drag: CropDrag,
  point: CropPoint,
  imageWidth: number,
  imageHeight: number,
): ImageCrop {
  const { start, crop, mode } = drag
  const dx = point.x - start.x
  const dy = point.y - start.y

  if (mode === 'move') {
    return {
      ...crop,
      x: clamp(crop.x + dx, 0, imageWidth - crop.width),
      y: clamp(crop.y + dy, 0, imageHeight - crop.height),
    }
  }

  if (mode === 'draw') {
    const x = Math.min(start.x, point.x, imageWidth - 1)
    const y = Math.min(start.y, point.y, imageHeight - 1)

    return {
      x,
      y,
      width: Math.max(1, Math.max(start.x, point.x) - x),
      height: Math.max(1, Math.max(start.y, point.y) - y),
    }
  }

  let left = crop.x
  let top = crop.y
  let right = crop.x + crop.width
  let bottom = crop.y + crop.height

  if (mode.includes('left')) {
    left = clamp(left + dx, 0, right - 1)
  } else {
    right = clamp(right + dx, left + 1, imageWidth)
  }

  if (mode.includes('top')) {
    top = clamp(top + dy, 0, bottom - 1)
  } else {
    bottom = clamp(bottom + dy, top + 1, imageHeight)
  }

  return { x: left, y: top, width: right - left, height: bottom - top }
}

interface CropFieldProps {
  label: string
  value: number
  min: number
  max: number
  disabled: boolean
  onChange: (value: number) => void
}

function CropField({ label, value, min, max, disabled, onChange }: CropFieldProps) {
  const [draft, setDraft] = useState<string | null>(null)

  return (
    <Label className="min-w-0 flex-col items-start gap-1.5 text-xs">
      {label}
      <Input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        disabled={disabled}
        value={draft ?? value}
        onFocus={() => setDraft(String(value))}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          if (draft !== null && draft.trim() !== '' && Number.isFinite(Number(draft))) {
            onChange(clamp(Math.round(Number(draft)), min, max))
          }

          setDraft(null)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            event.currentTarget.blur()
          }
        }}
      />
    </Label>
  )
}

export function ImageCropDialog({ image, onApply, onClose, returnFocusRef }: ImageCropDialogProps) {
  const original = getOriginalExaminationImage(image)
  const { width, height } = original
  const aspectRatio = width / height

  const [crop, setCrop] = useState<ImageCrop>(
    () => image.preparation?.crop ?? { x: 0, y: 0, width, height },
  )
  const [isOpen, setIsOpen] = useState(true)
  const [isApplying, setIsApplying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const dragRef = useRef<CropDrag | null>(null)
  const isMountedRef = useRef(false)
  const applyingRef = useRef(false)

  const { image: source, isLoading, error: sourceError } = useLocalImage(original.file)

  useEffect(() => {
    isMountedRef.current = true

    return () => {
      isMountedRef.current = false
    }
  }, [])

  const isFullImage = crop.x === 0 && crop.y === 0 && crop.width === width && crop.height === height

  function getPoint(event: PointerEvent<HTMLDivElement>): CropPoint | null {
    const bounds = event.currentTarget.getBoundingClientRect()

    if (bounds.width <= 0 || bounds.height <= 0) return null

    return {
      x: clamp(Math.round(((event.clientX - bounds.left) / bounds.width) * width), 0, width),
      y: clamp(Math.round(((event.clientY - bounds.top) / bounds.height) * height), 0, height),
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (isApplying || dragRef.current || !event.isPrimary || event.button !== 0) return

    const point = getPoint(event)

    if (!point) return

    const target = event.target instanceof HTMLElement ? event.target : null
    const handleMode = target?.closest<HTMLElement>('[data-crop-mode]')?.dataset.cropMode
    const mode: CropMode =
      CROP_HANDLES.find((handle) => handle.mode === handleMode)?.mode ??
      (handleMode === 'move' ? 'move' : 'draw')

    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      start: point,
      crop,
      mode: mode === 'move' && isFullImage ? 'draw' : mode,
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current

    if (!drag || drag.pointerId !== event.pointerId) return

    const point = getPoint(event)

    if (!point) return

    if (point.x === drag.start.x && point.y === drag.start.y) {
      setCrop(drag.crop)
      return
    }

    setCrop(getDragCrop(drag, point, width, height))
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>, cancel = false) {
    const drag = dragRef.current

    if (!drag || drag.pointerId !== event.pointerId) return

    if (cancel) {
      setCrop(drag.crop)
    } else {
      handlePointerMove(event)
    }

    dragRef.current = null

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function handleReset() {
    setCrop({ x: 0, y: 0, width, height })
    setError(null)
  }

  async function handleApply() {
    if (applyingRef.current || dragRef.current || !source) return

    applyingRef.current = true
    setIsApplying(true)
    setError(null)

    try {
      const prepared = await cropExaminationImage(image, crop)

      if (!isMountedRef.current) return

      onApply(prepared)
      setIsOpen(false)
    } catch {
      if (isMountedRef.current) {
        setError('Unable to apply the crop. Your current image has been retained.')
      }
    } finally {
      applyingRef.current = false

      if (isMountedRef.current) {
        setIsApplying(false)
      }
    }
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open, eventDetails) => {
        if (!open && applyingRef.current) {
          eventDetails.cancel()
          return
        }

        setIsOpen(open)
      }}
      onOpenChangeComplete={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent
        finalFocus={returnFocusRef}
        showCloseButton={!isApplying}
        className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden sm:max-w-2xl"
      >
        <DialogHeader className="shrink-0 pr-8">
          <DialogTitle>Crop image</DialogTitle>
          <DialogDescription>
            Select the area to use for annotation. The original image will be retained.
          </DialogDescription>
        </DialogHeader>

        <div className="-mx-4 min-h-0 space-y-4 overflow-y-auto overscroll-contain px-4">
          <div className="flex min-h-24 items-center justify-center rounded-lg bg-canvas p-3">
            {isLoading ? (
              <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                Loading original image...
              </p>
            ) : sourceError || !source ? (
              <p role="alert" className="text-sm text-destructive">
                {sourceError ?? 'Unable to load the original image.'}
              </p>
            ) : (
              <div
                className="relative shrink-0 select-none"
                style={{
                  aspectRatio,
                  width: `min(100%, ${aspectRatio * 42}dvh, ${aspectRatio * 420}px)`,
                }}
              >
                <img
                  src={source.src}
                  alt="Original otoscopic image"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full"
                />
                <div
                  className={cn(
                    'absolute inset-0 touch-none overflow-hidden',
                    isApplying ? 'cursor-wait' : 'cursor-crosshair',
                  )}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={(event) => finishDrag(event)}
                  onPointerCancel={(event) => finishDrag(event, true)}
                  onLostPointerCapture={(event) => finishDrag(event, true)}
                >
                  <div
                    data-crop-mode="move"
                    className={cn(
                      'absolute border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]',
                      !isFullImage && !isApplying && 'cursor-move',
                    )}
                    style={{
                      left: `${(crop.x / width) * 100}%`,
                      top: `${(crop.y / height) * 100}%`,
                      width: `${(crop.width / width) * 100}%`,
                      height: `${(crop.height / height) * 100}%`,
                    }}
                  >
                    {CROP_HANDLES.map(({ mode, className }) => (
                      <div
                        key={mode}
                        data-crop-mode={mode}
                        className={cn(
                          'absolute flex size-8 items-center justify-center',
                          className,
                        )}
                      >
                        <span className="pointer-events-none size-3 rounded-sm border border-primary bg-white" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            Drag to draw a crop, move the selected area, or resize using the corners.
          </p>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CROP_FIELDS.map(({ field, label }) => {
              const limits = {
                x: { min: 0, max: width - crop.width },
                y: { min: 0, max: height - crop.height },
                width: { min: 1, max: width - crop.x },
                height: { min: 1, max: height - crop.y },
              }[field]

              return (
                <CropField
                  key={field}
                  label={label}
                  value={crop[field]}
                  {...limits}
                  disabled={!source || isApplying}
                  onChange={(value) => setCrop((previous) => ({ ...previous, [field]: value }))}
                />
              )
            })}
          </div>

          <p className="text-xs text-muted-foreground">
            Original: {width} × {height} px · Selected: {crop.width} × {crop.height} px
          </p>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>

        <DialogFooter className="shrink-0">
          <Button variant="outline" disabled={isApplying} onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="outline"
            disabled={!source || isFullImage || isApplying}
            onClick={handleReset}
          >
            <RotateCcw aria-hidden="true" />
            Reset
          </Button>
          <Button disabled={!source || isApplying} onClick={() => void handleApply()}>
            {isApplying ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" />
            ) : (
              <Crop aria-hidden="true" />
            )}
            {isApplying ? 'Applying crop...' : 'Apply crop'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
