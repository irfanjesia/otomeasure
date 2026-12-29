import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import { ClipboardPaste, Crop, ImageUp, RefreshCw, RotateCcw, Trash2, Upload } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { ACCEPTED_IMAGE_EXTENSIONS, MAX_IMAGE_SIZE_MB } from '../constants/examination'
import { getClipboardImage, isEditablePasteTarget } from '../utils/clipboard-image'
import {
  getImageDimensions,
  getOriginalExaminationImage,
  validateExaminationImageFile,
} from '../utils/examination-image'

import type { ExaminationImage } from '../types/examination'

import { ImageCropDialog } from './image-crop-dialog'
import { ImageQualityPanel } from './image-quality-panel'

interface ImageUploadZoneProps {
  label: string
  pasteEnabled: boolean
  showPasteInstructions?: boolean
  image: ExaminationImage | null
  isLoading: boolean
  isCropOpen: boolean
  isCropDisabled: boolean
  onCropOpenChange: (open: boolean) => void
  onLoadingChange: (isLoading: boolean) => void
  onChange: (image: ExaminationImage | null) => void
}

function ImagePreview({ image }: { image: ExaminationImage }) {
  const imageRef = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const element = imageRef.current

    if (!element) return

    const url = URL.createObjectURL(image.file)

    element.src = url

    return () => {
      element.removeAttribute('src')
      URL.revokeObjectURL(url)
    }
  }, [image.file])

  return (
    <div className="flex h-[clamp(220px,35dvh,320px)] items-center justify-center overflow-hidden rounded-lg bg-canvas p-3 md:h-[clamp(280px,40dvh,480px)]">
      <img
        ref={imageRef}
        alt="Uploaded otoscopic image"
        className="h-full w-full rounded-md object-contain"
      />
    </div>
  )
}

export function ImageUploadZone({
  label,
  pasteEnabled,
  showPasteInstructions = true,
  image,
  isLoading,
  isCropOpen,
  isCropDisabled,
  onCropOpenChange,
  onLoadingChange,
  onChange,
}: ImageUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const cropButtonRef = useRef<HTMLButtonElement>(null)
  const requestId = useRef(0)

  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      requestId.current += 1
    }
  }, [])

  async function handleFile(file: File) {
    const currentRequest = ++requestId.current

    setError(null)

    const validationError = validateExaminationImageFile(file)

    if (validationError) {
      onLoadingChange(false)
      setError(validationError)
      return
    }

    onLoadingChange(true)

    try {
      const dimensions = await getImageDimensions(file)

      if (currentRequest !== requestId.current) return

      if (dimensions.width <= 0 || dimensions.height <= 0) {
        throw new Error('Invalid image dimensions.')
      }

      onChange({
        file,
        ...dimensions,
      })
    } catch {
      if (currentRequest === requestId.current) {
        setError('Unable to read this image. Please select another file.')
      }
    } finally {
      if (currentRequest === requestId.current) {
        onLoadingChange(false)
      }
    }
  }

  const handleClipboardPaste = useEffectEvent((event: ClipboardEvent) => {
    if (
      !pasteEnabled ||
      event.defaultPrevented ||
      !event.clipboardData ||
      isEditablePasteTarget(event.target)
    ) {
      return
    }

    const file = getClipboardImage(event.clipboardData)

    if (!file) return

    event.preventDefault()

    void handleFile(file)
  })

  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      handleClipboardPaste(event)
    }

    document.addEventListener('paste', handlePaste)

    return () => {
      document.removeEventListener('paste', handlePaste)
    }
  }, [])

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]

    if (file) {
      void handleFile(file)
    }

    event.target.value = ''
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setIsDragging(true)
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()

    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) {
      return
    }

    setIsDragging(false)
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setIsDragging(false)

    const files = event.dataTransfer.files

    if (files.length !== 1) {
      requestId.current += 1
      onLoadingChange(false)
      setError('Please select one image at a time.')
      return
    }

    const file = files[0]

    if (file) {
      void handleFile(file)
    }
  }

  function handleRestoreOriginal() {
    if (!image?.preparation || isCropDisabled || isCropOpen) return

    onChange(getOriginalExaminationImage(image))
    setError(null)
    cropButtonRef.current?.focus()
  }

  function handleRemove() {
    requestId.current += 1

    onChange(null)
    setError(null)
    onLoadingChange(false)

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  return (
    <section className="min-w-0 space-y-3">
      <h3 className="text-sm font-medium">{label}</h3>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_EXTENSIONS}
        onChange={handleInputChange}
        className="hidden"
      />

      {image ? (
        <div className="@container space-y-3 rounded-lg border bg-card p-3">
          <ImagePreview image={image} />

          <div className="grid gap-3 @min-[760px]:grid-cols-[minmax(0,1fr)_auto] @min-[760px]:items-center">
            <div className="min-w-0 space-y-1">
              <p className="truncate text-sm font-medium" title={image.file.name}>
                {image.file.name}
              </p>

              <p className="text-xs text-muted-foreground">
                {image.preparation && 'Cropped · '}
                {image.width} × {image.height} px
                {' · '}
                {(image.file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>

            <div
              className={cn(
                'grid grid-cols-2 gap-2 @min-[760px]:flex @min-[760px]:flex-wrap',
                image.preparation ? '@min-[560px]:grid-cols-4' : '@min-[360px]:grid-cols-3',
              )}
            >
              <Button
                ref={cropButtonRef}
                type="button"
                variant="outline"
                className={cn(
                  'h-auto min-h-9 min-w-0 gap-1 px-2 py-1.5 text-xs whitespace-normal @min-[360px]:text-sm',
                  !image.preparation && 'col-span-2 @min-[360px]:col-span-1',
                )}
                disabled={isCropDisabled}
                onClick={() => onCropOpenChange(true)}
              >
                <Crop className="size-3.5" aria-hidden="true" />
                {image.preparation ? 'Edit crop' : 'Crop image'}
              </Button>

              {image.preparation && (
                <Button
                  type="button"
                  variant="outline"
                  className="h-auto min-h-9 min-w-0 gap-1 px-2 py-1.5 text-xs whitespace-normal @min-[360px]:text-sm"
                  aria-label="Restore original"
                  disabled={isCropDisabled}
                  onClick={handleRestoreOriginal}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  <span className="@min-[320px]:hidden">Restore</span>
                  <span className="hidden @min-[320px]:inline">Restore original</span>
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                className="h-auto min-h-9 min-w-0 gap-1 px-2 py-1.5 text-xs whitespace-normal @min-[360px]:text-sm"
                disabled={isLoading}
                onClick={() => inputRef.current?.click()}
              >
                <RefreshCw
                  className={cn('size-3.5', isLoading && 'animate-spin')}
                  aria-hidden="true"
                />
                {isLoading ? 'Replacing...' : 'Replace'}
              </Button>

              <Button
                type="button"
                variant="destructive"
                className="h-auto min-h-9 min-w-0 gap-1 px-2 py-1.5 text-xs whitespace-normal @min-[360px]:text-sm"
                onClick={handleRemove}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                Remove
              </Button>
            </div>
          </div>

          {showPasteInstructions && pasteEnabled && (
            <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
              <ClipboardPaste className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0">Paste another image to replace the current image.</span>
            </p>
          )}

          <ImageQualityPanel image={image} />
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            'flex min-h-48 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-primary/25 bg-accent/30 px-4 py-4 text-center transition-colors',
            isDragging && 'border-primary bg-accent',
          )}
        >
          <div className="flex size-12 items-center justify-center rounded-lg bg-accent text-primary">
            <ImageUp className="size-6" aria-hidden="true" />
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-semibold">Upload otoscopic image</h3>

            <p className="text-sm text-muted-foreground">
              {showPasteInstructions && pasteEnabled
                ? 'Drag and drop, paste from clipboard, or browse files.'
                : 'Drag and drop or browse files.'}
            </p>
          </div>

          <Button type="button" disabled={isLoading} onClick={() => inputRef.current?.click()}>
            <Upload className="size-4" aria-hidden="true" />
            {isLoading ? 'Reading image...' : 'Choose image'}
          </Button>

          <p className="text-xs text-muted-foreground">
            JPG, JPEG, PNG · Up to {MAX_IMAGE_SIZE_MB} MB
          </p>

          {showPasteInstructions && pasteEnabled && (
            <div className="flex items-start justify-center gap-1.5 text-xs text-muted-foreground">
              <ClipboardPaste className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />

              <span className="min-w-0 text-left">
                Paste an image using{' '}
                <kbd className="inline-block rounded border bg-background px-1.5 py-0.5 font-sans text-[10px] font-medium whitespace-nowrap">
                  Ctrl / Cmd + V
                </kbd>
              </span>
            </div>
          )}
        </div>
      )}

      {isCropOpen && image && (
        <ImageCropDialog
          image={image}
          returnFocusRef={cropButtonRef}
          onApply={(prepared) => {
            setError(null)
            onChange(prepared)
          }}
          onClose={() => onCropOpenChange(false)}
        />
      )}

      {isLoading && (
        <p role="status" className="text-sm text-muted-foreground">
          Processing image locally...
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive"
        >
          <p>{error}</p>

          {image && (
            <p className="mt-1 text-xs">The previously uploaded image has been retained.</p>
          )}
        </div>
      )}
    </section>
  )
}
