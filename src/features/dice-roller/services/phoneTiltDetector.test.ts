import { describe, expect, it } from 'vitest'
import { tiltToGravity } from './phoneTiltDetector'

describe('tiltToGravity', () => {
  it('returns standard downward gravity within deadzone', () => {
    const g = tiltToGravity(32, 2, 30, 0)
    expect(g.x).toBe(0)
    expect(g.z).toBe(0)
    expect(g.y).toBeCloseTo(-9.81, 4)
  })

  it('produces lateral gravity proportional to tilt outside deadzone', () => {
    const g = tiltToGravity(30, 24, 30, 0)
    expect(g.x).toBeGreaterThan(3)
    expect(g.z).toBe(0)
    expect(g.y).toBeLessThan(-5)
  })

  it('clamps extreme tilt angles and keeps strong downward Y gravity', () => {
    const moderate = tiltToGravity(30, 39, 30, 0)
    const extreme = tiltToGravity(30, 120, 30, 0)
    expect(extreme.x).toBeCloseTo(moderate.x, 4)
    expect(extreme.y).toBeLessThanOrEqual(-9.81 * 0.5)
  })

  it('falls back to standard gravity on non-finite input', () => {
    const g = tiltToGravity(Number.NaN, 0, 0, 0)
    expect(g).toEqual({ x: 0, y: -9.81, z: 0 })
  })
})
