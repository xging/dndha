import { describe, expect, it } from 'vitest'

describe('test setup', () => {
  it('runs the configured jsdom environment', () => {
    expect(document.createElement('canvas')).toBeInstanceOf(HTMLCanvasElement)
  })
})
