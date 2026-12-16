import type { ReactNode } from 'react'

import { cn } from 'cn'

interface ExaminationStepNavigationProps {
  backAction?: ReactNode
  primaryAction: ReactNode
  children?: ReactNode
  className?: string
}

export function ExaminationStepNavigation({
  backAction,
  primaryAction,
  children,
  className,
}: ExaminationStepNavigationProps) {
  return (
    <footer
      className={cn(
        'sticky bottom-0 z-20 -mx-4 shrink-0 space-y-3 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 [@media(max-height:420px)]:static',
        className,
      )}
    >
      {children}

      <nav
        aria-label="Examination navigation"
        className="flex min-w-0 flex-wrap items-center justify-between gap-2 sm:gap-3 max-sm:[&_[data-slot=button]]:min-h-11"
      >
        {backAction && <div className="max-w-full min-w-0">{backAction}</div>}

        <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-2">
          {primaryAction}
        </div>
      </nav>
    </footer>
  )
}
