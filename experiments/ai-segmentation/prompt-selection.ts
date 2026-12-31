import type { SegmentationPrompt } from './mask-decoder'

export function getImagePrompt(
  event: MouseEvent,
  image: HTMLImageElement,
  label: 0 | 1,
): SegmentationPrompt | null {
  const bounds = image.getBoundingClientRect()

  if (
    !image.complete ||
    !image.naturalWidth ||
    !image.naturalHeight ||
    !bounds.width ||
    !bounds.height
  ) {
    return null
  }

  const x = (event.clientX - bounds.left) / bounds.width
  const y = (event.clientY - bounds.top) / bounds.height

  if (x < 0 || x >= 1 || y < 0 || y >= 1) {
    return null
  }

  return {
    x: x * image.naturalWidth,
    y: y * image.naturalHeight,
    label,
  }
}

export function renderPromptMarkers(
  container: HTMLElement,
  image: HTMLImageElement,
  prompts: SegmentationPrompt[],
) {
  container.replaceChildren()

  if (!image.naturalWidth || !image.naturalHeight) return

  for (const prompt of prompts) {
    const marker = document.createElement('span')

    marker.textContent = prompt.label === 1 ? '+' : '−'

    Object.assign(marker.style, {
      position: 'absolute',
      left: `${(prompt.x / image.naturalWidth) * 100}%`,
      top: `${(prompt.y / image.naturalHeight) * 100}%`,
      transform: 'translate(-50%, -50%)',
      width: '18px',
      height: '18px',
      borderRadius: '50%',
      border: '2px solid white',
      backgroundColor: prompt.label === 1 ? '#16a34a' : '#dc2626',
      color: 'white',
      display: 'grid',
      placeItems: 'center',
      font: 'bold 14px sans-serif',
      pointerEvents: 'none',
      boxSizing: 'border-box',
    })

    container.append(marker)
  }
}
