import type { Stage as KonvaStage } from 'konva/lib/Stage'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { synchronizeCanvasPixelRatio } from './use-canvas-pixel-ratio'

function createFixture(initialRatio = 0.5, devicePixelRatio = 1.35) {
  let ratio = initialRatio

  const canvas = {
    getPixelRatio: () => ratio,
    setPixelRatio: vi.fn((value: number) => {
      ratio = value
    }),
    setSize: vi.fn(),
  }

  const layer = {
    getCanvas: () => canvas,
    width: () => 954,
    height: () => 357,
    batchDraw: vi.fn(),
  }

  const stage = { getLayers: () => [layer] } as unknown as KonvaStage
  const events = new EventTarget()
  const queries: EventTarget[] = []

  const browser = {
    devicePixelRatio,
    addEventListener: vi.fn(events.addEventListener.bind(events)),
    removeEventListener: vi.fn(events.removeEventListener.bind(events)),
    matchMedia: vi.fn((query: string) => {
      const target = new EventTarget()
      queries.push(target)

      return Object.defineProperty(target, 'matches', {
        get() {
          return query === `(resolution: ${browser.devicePixelRatio}dppx)`
        },
      })
    }),
  }

  vi.stubGlobal('window', browser)

  return { browser, canvas, events, layer, queries, stage }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('synchronizeCanvasPixelRatio', () => {
  it('corrects an outdated ratio and redraws at the existing logical dimensions', () => {
    const { canvas, layer, stage } = createFixture()
    const cleanup = synchronizeCanvasPixelRatio(stage)

    expect(canvas.setPixelRatio).toHaveBeenCalledExactlyOnceWith(1.35)
    expect(canvas.setSize).toHaveBeenCalledExactlyOnceWith(954, 357)
    expect(layer.batchDraw).toHaveBeenCalledTimes(1)

    cleanup()
  })

  it('avoids resizing and redrawing when the ratio is unchanged', () => {
    const { browser, canvas, events, layer, stage } = createFixture(1.35)
    const cleanup = synchronizeCanvasPixelRatio(stage)

    events.dispatchEvent(new Event('resize'))

    expect(canvas.setPixelRatio).not.toHaveBeenCalled()
    expect(canvas.setSize).not.toHaveBeenCalled()
    expect(layer.batchDraw).not.toHaveBeenCalled()
    expect(browser.matchMedia).toHaveBeenCalledTimes(1)

    cleanup()
  })

  it('updates on resize and subsequent resolution changes', () => {
    const { browser, canvas, events, layer, queries, stage } = createFixture(1.35)
    const cleanup = synchronizeCanvasPixelRatio(stage)

    browser.devicePixelRatio = 2
    events.dispatchEvent(new Event('resize'))
    expect(canvas.getPixelRatio()).toBe(2)
    expect(browser.matchMedia).toHaveBeenLastCalledWith('(resolution: 2dppx)')

    browser.devicePixelRatio = 1
    queries[1].dispatchEvent(new Event('change'))
    expect(canvas.getPixelRatio()).toBe(1)
    expect(layer.batchDraw).toHaveBeenCalledTimes(2)
    expect(browser.matchMedia).toHaveBeenLastCalledWith('(resolution: 1dppx)')

    cleanup()
  })

  it('removes resize and resolution listeners during cleanup', () => {
    const { browser, canvas, events, queries, stage } = createFixture(1.35)
    const cleanup = synchronizeCanvasPixelRatio(stage)

    cleanup()
    browser.devicePixelRatio = 2
    events.dispatchEvent(new Event('resize'))
    queries[0].dispatchEvent(new Event('change'))

    expect(canvas.setPixelRatio).not.toHaveBeenCalled()
    expect(browser.removeEventListener).toHaveBeenCalledWith('resize', expect.any(Function))
  })

  it('falls back to a standard ratio when device pixel ratio is unavailable', () => {
    const { canvas, stage } = createFixture(0.5, 0)
    const cleanup = synchronizeCanvasPixelRatio(stage)

    expect(canvas.getPixelRatio()).toBe(1)

    cleanup()
  })
})
