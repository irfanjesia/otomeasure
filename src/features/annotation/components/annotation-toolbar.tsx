import { Hand, MousePointer2, Pencil, Pentagon, Circle } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

import type { DrawingTool } from '../types/annotation'

interface AnnotationToolbarProps {
  activeTool: DrawingTool
  onToolChange: (tool: DrawingTool) => void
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

export function AnnotationToolbar({ activeTool, onToolChange }: AnnotationToolbarProps) {
  return (
    <aside
      aria-label="Annotation tools"
      className="flex items-center gap-1 rounded-xl border bg-card p-2 xl:flex-col"
    >
      {NAVIGATION_TOOLS.map(({ value, label, icon: Icon }) => (
        <Button
          key={value}
          variant={activeTool === value ? 'default' : 'ghost'}
          size="icon-lg"
          onClick={() => onToolChange(value)}
          aria-label={label}
          aria-pressed={activeTool === value}
          title={label}
        >
          <Icon />
        </Button>
      ))}

      <Separator orientation="vertical" className="mx-1 h-6 xl:hidden" />

      <Separator className="my-1 hidden xl:block" />

      {DRAWING_TOOLS.map(({ value, label, icon: Icon }) => {
        const isSupported = value === 'freehand' || value === 'polygon'

        return (
          <Button
            key={value}
            variant={activeTool === value ? 'default' : 'ghost'}
            size="icon-lg"
            disabled={!isSupported}
            onClick={() => onToolChange(value)}
            aria-label={label}
            aria-pressed={activeTool === value}
            title={isSupported ? label : `${label} — coming soon`}
          >
            <Icon />
          </Button>
        )
      })}
    </aside>
  )
}
