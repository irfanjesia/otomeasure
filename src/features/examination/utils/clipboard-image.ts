export function getClipboardImage(
  clipboardData: Pick<DataTransfer, 'files' | 'items'>,
): File | null {
  for (const item of Array.from(clipboardData.items)) {
    if (item.kind !== 'file' || !item.type.startsWith('image/')) {
      continue
    }

    const file = item.getAsFile()

    if (file) {
      return file
    }
  }

  return Array.from(clipboardData.files).find((file) => file.type.startsWith('image/')) ?? null
}

export function isEditablePasteTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  return (
    target.isContentEditable ||
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLInputElement &&
      !['button', 'checkbox', 'radio', 'file', 'submit', 'reset', 'range'].includes(target.type))
  )
}
