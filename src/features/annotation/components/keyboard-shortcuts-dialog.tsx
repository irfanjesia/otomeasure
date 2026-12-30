import { Keyboard } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

import { DRAWING_TOOL_SHORTCUTS } from '../constants/annotation'

const SHORTCUT_GROUPS = [
  {
    label: 'Drawing tools',
    shortcuts: [
      { label: 'Select', keys: DRAWING_TOOL_SHORTCUTS.select },
      { label: 'Pan', keys: DRAWING_TOOL_SHORTCUTS.pan },
      { label: 'Freehand', keys: DRAWING_TOOL_SHORTCUTS.freehand },
      { label: 'Polygon', keys: DRAWING_TOOL_SHORTCUTS.polygon },
      { label: 'Ellipse', keys: DRAWING_TOOL_SHORTCUTS.ellipse },
    ],
  },
  {
    label: 'Drawing and editing',
    shortcuts: [
      { label: 'Finish polygon', keys: 'Enter' },
      { label: 'Remove last polygon draft point', keys: 'Backspace' },
      { label: 'Remove selected boundary point', keys: 'Delete / Backspace' },
      { label: 'Cancel or exit editing', keys: 'Esc' },
      { label: 'Delete selected object (outside boundary editing)', keys: 'Delete' },
      { label: 'Constrain ellipse or resize', keys: 'Shift + drag' },
    ],
  },
  {
    label: 'View controls',
    shortcuts: [{ label: 'Toggle magnifier', keys: 'M' }],
  },
  {
    label: 'History',
    shortcuts: [
      { label: 'Undo', keys: 'Ctrl/Cmd + Z' },
      { label: 'Redo', keys: 'Ctrl/Cmd + Shift + Z' },
      { label: 'Alternative redo', keys: 'Ctrl/Cmd + Y' },
    ],
  },
] as const

export function KeyboardShortcutsDialog() {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="size-11 lg:size-8"
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts"
          />
        }
      >
        <Keyboard aria-hidden="true" />
      </DialogTrigger>

      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>

          <DialogDescription>
            Focus the image canvas to use tool selection, magnifier, and annotation deletion
            shortcuts. Use Ctrl on Windows or Linux and Cmd on macOS.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {SHORTCUT_GROUPS.map(({ label, shortcuts }) => (
            <section key={label} className="space-y-2">
              <h3 className="text-sm font-semibold">{label}</h3>

              <dl className="divide-y rounded-lg border">
                {shortcuts.map(({ label, keys }) => (
                  <div
                    key={label}
                    className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2"
                  >
                    <dt className="text-sm text-muted-foreground">{label}</dt>

                    <dd className="shrink-0">
                      <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-xs">
                        {keys}
                      </kbd>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
