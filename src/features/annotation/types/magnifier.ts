export type MagnifierZoom = 2 | 3 | 4

export interface MagnifierSettings {
  enabled: boolean
  zoom: MagnifierZoom
}

export interface MagnifierBounds {
  width: number
  height: number
}

export interface MagnifierPosition {
  x: number
  y: number
}
