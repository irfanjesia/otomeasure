import type { MagnifierSettings, MagnifierZoom } from '../types/magnifier'

export const DEFAULT_MAGNIFIER_SETTINGS: Readonly<MagnifierSettings> = {
  enabled: false,
  zoom: 3,
}

export const MAGNIFIER_ZOOM_OPTIONS: readonly MagnifierZoom[] = [2, 3, 4]

export const MAGNIFIER_DIAMETER = 160
export const MAGNIFIER_POINTER_OFFSET = 16
export const MAGNIFIER_VIEWPORT_PADDING = 8
