import { Hand, MousePointer2, Pencil, Pentagon, Circle, Undo2, Redo2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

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
    <aside
      aria-label="Annotation tools"
      className="flex flex-wrap items-center gap-1 rounded-xl border bg-card p-2 xl:flex-col xl:flex-nowrap"
    >
      {NAVIGATION_TOOLS.map(({ value, label, icon: Icon }) => (
        <Button
          key={value}
          variant={activeTool === value ? 'default' : 'ghost'}
          size="icon-lg"
          onClick={() => onToolChange(value)}
          aria-label={label}
          aria-pressed={activeTool === value}
          aria-keyshortcuts={DRAWING_TOOL_SHORTCUTS[value]}
          title={`${label} (${DRAWING_TOOL_SHORTCUTS[value]})`}
        >
          <Icon />
        </Button>
      ))}

      <Separator orientation="vertical" className="mx-1 h-6 xl:hidden" />

      <Separator className="my-1 hidden xl:block" />

      {DRAWING_TOOLS.map(({ value, label, icon: Icon }) => (
        <Button
          key={value}
          variant={activeTool === value ? 'default' : 'ghost'}
          size="icon-lg"
          onClick={() => onToolChange(value)}
          aria-label={label}
          aria-pressed={activeTool === value}
          aria-keyshortcuts={DRAWING_TOOL_SHORTCUTS[value]}
          title={`${label} (${DRAWING_TOOL_SHORTCUTS[value]})`}
        >
          <Icon />
        </Button>
      ))}

      <Separator orientation="vertical" className="mx-1 h-6 xl:hidden" />

      <Separator className="my-1 hidden xl:block" />

      <Button
        variant="ghost"
        size="icon-lg"
        disabled={!canUndo}
        onClick={onUndo}
        aria-label="Undo annotation"
        aria-keyshortcuts="Control+Z Meta+Z"
        title="Undo (Ctrl/Cmd + Z)"
      >
        <Undo2 />
      </Button>

      <Button
        variant="ghost"
        size="icon-lg"
        disabled={!canRedo}
        onClick={onRedo}
        aria-label="Redo annotation"
        aria-keyshortcuts="Control+Y Control+Shift+Z Meta+Y Meta+Shift+Z"
        title="Redo (Ctrl + Y / Ctrl/Cmd + Shift + Z)"
      >
        <Redo2 />
      </Button>
    </aside>
  )
}
