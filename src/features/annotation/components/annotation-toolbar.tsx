import { Circle, Hand, MousePointer2, Pencil, Pentagon, Redo2, Undo2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

import { DRAWING_TOOL_SHORTCUTS } from '../constants/annotation'

import type { DrawingTool } from '../types/annotation'

interface AnnotationToolbarProps {
  activeTool: DrawingTool
  onToolChange: (tool: DrawingTool) => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
}

const NAVIGATION_TOOLS = [
  {
    value: 'select',
    label: 'Select',
    icon: MousePointer2,
  },
  {
    value: 'pan',
    label: 'Pan',
    icon: Hand,
  },
] as const

const DRAWING_TOOLS = [
  {
    value: 'freehand',
    label: 'Freehand',
    icon: Pencil,
  },
  {
    value: 'polygon',
    label: 'Polygon',
    icon: Pentagon,
  },
  {
    value: 'ellipse',
    label: 'Ellipse',
    icon: Circle,
  },
] as const

export function AnnotationToolbar({
  activeTool,
  onToolChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: AnnotationToolbarProps) {
  return (
    <TooltipProvider delay={400}>
      <aside
        aria-label="Annotation tools"
        className="flex flex-wrap items-center justify-center gap-1 rounded-xl border bg-card p-2 lg:flex-col lg:flex-nowrap lg:justify-start"
      >
        <div
          role="group"
          aria-label="Navigation tools"
          className="flex items-center sm:gap-1 lg:flex-col"
        >
          {NAVIGATION_TOOLS.map(({ value, label, icon: Icon }) => (
            <Tooltip key={value}>
              <TooltipTrigger
                render={
                  <Button
                    variant={activeTool === value ? 'default' : 'ghost'}
                    size="icon-lg"
                    className="size-11 lg:size-9"
                    onClick={() => onToolChange(value)}
                    aria-label={label}
                    aria-pressed={activeTool === value}
                    aria-keyshortcuts={DRAWING_TOOL_SHORTCUTS[value]}
                  />
                }
              >
                <Icon aria-hidden="true" />
              </TooltipTrigger>

              <TooltipContent sideOffset={8}>
                {label}

                <kbd className="rounded bg-background/15 px-1.5 py-0.5 font-mono text-xs">
                  {DRAWING_TOOL_SHORTCUTS[value]}
                </kbd>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>

        <div
          aria-hidden="true"
          className="mx-1 hidden h-6 w-px shrink-0 bg-border sm:block lg:mx-0 lg:my-1 lg:h-px lg:w-full"
        />

        <div
          role="group"
          aria-label="Drawing tools"
          className="flex items-center sm:gap-1 lg:flex-col"
        >
          {DRAWING_TOOLS.map(({ value, label, icon: Icon }) => (
            <Tooltip key={value}>
              <TooltipTrigger
                render={
                  <Button
                    variant={activeTool === value ? 'default' : 'ghost'}
                    size="icon-lg"
                    className="size-11 lg:size-9"
                    onClick={() => onToolChange(value)}
                    aria-label={label}
                    aria-pressed={activeTool === value}
                    aria-keyshortcuts={DRAWING_TOOL_SHORTCUTS[value]}
                  />
                }
              >
                <Icon aria-hidden="true" />
              </TooltipTrigger>

              <TooltipContent sideOffset={8}>
                {label}

                <kbd className="rounded bg-background/15 px-1.5 py-0.5 font-mono text-xs">
                  {DRAWING_TOOL_SHORTCUTS[value]}
                </kbd>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>

        <div
          aria-hidden="true"
          className="mx-1 hidden h-6 w-px shrink-0 bg-border sm:block lg:mx-0 lg:my-1 lg:h-px lg:w-full"
        />

        <div
          role="group"
          aria-label="Annotation history"
          className="flex items-center sm:gap-1 lg:flex-col"
        >
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-lg"
                  className="size-11 lg:size-9"
                  disabled={!canUndo}
                  onClick={onUndo}
                  aria-label="Undo annotation"
                  aria-keyshortcuts="Control+Z Meta+Z"
                />
              }
            >
              <Undo2 aria-hidden="true" />
            </TooltipTrigger>

            <TooltipContent sideOffset={8}>
              Undo
              <kbd className="rounded bg-background/15 px-1.5 py-0.5 font-mono text-xs">
                Ctrl/Cmd + Z
              </kbd>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-lg"
                  className="size-11 lg:size-9"
                  disabled={!canRedo}
                  onClick={onRedo}
                  aria-label="Redo annotation"
                  aria-keyshortcuts="Control+Y Control+Shift+Z Meta+Y Meta+Shift+Z"
                />
              }
            >
              <Redo2 aria-hidden="true" />
            </TooltipTrigger>

            <TooltipContent sideOffset={8}>
              Redo
              <kbd className="rounded bg-background/15 px-1.5 py-0.5 font-mono text-xs">
                Ctrl/Cmd + Shift + Z
              </kbd>
            </TooltipContent>
          </Tooltip>
        </div>
      </aside>
    </TooltipProvider>
  )
}
