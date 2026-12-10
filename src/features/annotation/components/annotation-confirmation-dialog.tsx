import { useRef } from 'react'
import { LogOut, Trash2 } from 'lucide-react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

interface AnnotationConfirmationDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  variant?: 'delete' | 'leave'
  onCancel: () => void
  onConfirm: () => void
  onCloseComplete: () => void
}

export function AnnotationConfirmationDialog({
  open,
  title,
  description,
  confirmLabel,
  variant = 'delete',
  onCancel,
  onConfirm,
  onCloseComplete,
}: AnnotationConfirmationDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)

  const Icon = variant === 'leave' ? LogOut : Trash2

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onCancel()
        }
      }}
      onOpenChangeComplete={(nextOpen) => {
        if (!nextOpen) {
          onCloseComplete()
        }
      }}
    >
      <AlertDialogContent
        initialFocus={cancelRef}
        className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto"
      >
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <Icon aria-hidden="true" />
          </AlertDialogMedia>

          <AlertDialogTitle>{title}</AlertDialogTitle>

          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel
            ref={cancelRef}
            className="focus:border-ring focus:ring-3 focus:ring-ring/50"
          >
            Cancel
          </AlertDialogCancel>

          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
