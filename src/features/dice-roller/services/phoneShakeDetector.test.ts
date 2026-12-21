import { describe, expect, it, vi } from 'vitest'
import { createShakeDetector } from './phoneShakeDetector'

describe('createShakeDetector', () => {
  it('ignores low-magnitude motion noise', () => {
    const onShakeStart = vi.fn()
    const onShakeTick = vi.fn()
    const onThrow = vi.fn()
    const detector = createShakeDetector({ onShakeStart, onShakeTick, onThrow })

    detector.handleSample({ x: 1, y: 2, z: 1, timestamp: 100 })
    detector.handleSample({ x: 3, y: 2, z: 2, timestamp: 250 })

    expect(detector.isShaking()).toBe(false)
    expect(onShakeStart).not.toHaveBeenCalled()
    expect(onShakeTick).not.toHaveBeenCalled()
    expect(onThrow).not.toHaveBeenCalled()
  })

  it('triggers rattle ticks while shaking and throws on a strong forward flick', () => {
    const onShakeStart = vi.fn()
    const onShakeTick = vi.fn()
    const onThrow = vi.fn()
    const detector = createShakeDetector({ onShakeStart, onShakeTick, onThrow })

    detector.handleSample({ x: 13, y: 0, z: 0, timestamp: 100 })
    expect(detector.isShaking()).toBe(true)
    expect(onShakeStart).toHaveBeenCalledTimes(1)
    expect(onShakeTick).toHaveBeenCalledTimes(1)

    // Shake ticks after cooldown (need minShakeTicks = 3)
    detector.handleSample({ x: -14, y: 0, z: 0, timestamp: 240 })
    detector.handleSample({ x: 14, y: 0, z: 0, timestamp: 380 })
    expect(onShakeTick).toHaveBeenCalledTimes(3)

    // Strong flick triggers immediate throw
    detector.handleSample({ x: 0, y: 0, z: 24, timestamp: 500 })
    expect(onThrow).toHaveBeenCalledTimes(1)
    expect(onThrow).toHaveBeenCalledWith(24)
    expect(detector.isShaking()).toBe(false)
  })

  it('cancels without throwing when the user stops shaking without a flick', () => {
    const onThrow = vi.fn()
    const onShakeCancel = vi.fn()
    const detector = createShakeDetector({ onThrow, onShakeCancel })

    detector.handleSample({ x: 13, y: 0, z: 0, timestamp: 100 })
    detector.handleSample({ x: -15, y: 0, z: 0, timestamp: 240 })
    detector.handleSample({ x: 14, y: 0, z: 0, timestamp: 380 })
    detector.checkTimeout(1050)

    expect(onThrow).not.toHaveBeenCalled()
    expect(onShakeCancel).toHaveBeenCalledTimes(1)
    expect(detector.isShaking()).toBe(false)
  })

  it('cancels without throwing if only a single bump occurred', () => {
    const onThrow = vi.fn()
    const onShakeCancel = vi.fn()
    const detector = createShakeDetector({ onThrow, onShakeCancel })

    detector.handleSample({ x: 13, y: 0, z: 0, timestamp: 100 })
    detector.checkTimeout(700)

    expect(onThrow).not.toHaveBeenCalled()
    expect(onShakeCancel).toHaveBeenCalledTimes(1)
    expect(detector.isShaking()).toBe(false)
  })
})
