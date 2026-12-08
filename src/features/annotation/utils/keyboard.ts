interface KeyboardEventState {
  defaultPrevented: boolean
  isComposing: boolean
  repeat: boolean
}

export function isIgnoredKeyboardEvent(event: KeyboardEventState): boolean {
  return event.defaultPrevented || event.isComposing || event.repeat
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false

  if (target instanceof HTMLElement && target.isContentEditable) {
    return true
  }

  return Boolean(
    target.closest(
      'input, textarea, select, [role="textbox"], [role="combobox"], [role="spinbutton"]',
    ),
  )
}

export function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false

  return Boolean(
    target.closest(
      'button, a[href], [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="menuitem"]',
    ),
  )
}

export function hasOpenDialog(): boolean {
  return Boolean(document.querySelector('[role="dialog"], [role="alertdialog"]'))
}

export function shouldIgnoreKeyboardEvent(event: KeyboardEvent): boolean {
  return isIgnoredKeyboardEvent(event) || isEditableTarget(event.target) || hasOpenDialog()
}

export function hasModifierKey(event: KeyboardEvent): boolean {
  return event.ctrlKey || event.metaKey || event.altKey || event.shiftKey
}

export function getHistoryShortcut(event: KeyboardEvent): 'undo' | 'redo' | null {
  if ((!event.ctrlKey && !event.metaKey) || event.altKey) {
    return null
  }

  const key = event.key.toLowerCase()

  if (key === 'z') {
    return event.shiftKey ? 'redo' : 'undo'
  }

  if (key === 'y' && !event.shiftKey) {
    return 'redo'
  }

  return null
}
