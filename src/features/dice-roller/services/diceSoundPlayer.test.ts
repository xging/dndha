import { afterEach, describe, expect, it, vi } from 'vitest'
import { computeBounceSchedule, createWebAudioDiceSound } from './diceSoundPlayer'

const createFakeAudioContext = (initialState: AudioContextState = 'running') => {
  const startOsc = vi.fn()
  const startNoise = vi.fn()
  let resolveResume: (() => void) | undefined

  const ctx = {
    state: initialState,
    currentTime: 0,
    sampleRate: 44100,
    destination: {},
    resume: vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveResume = () => {
            ctx.state = 'running'
            resolve()
          }
        }),
    ),
    createBuffer: vi.fn((_channels: number, length: number) => ({
      getChannelData: () => new Float32Array(length),
    })),
    createBufferSource: vi.fn(() => ({
      buffer: null,
      connect: vi.fn(),
      start: startNoise,
    })),
    createBiquadFilter: vi.fn(() => ({
      type: 'bandpass',
      frequency: { setValueAtTime: vi.fn() },
      Q: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
    })),
    createGain: vi.fn(() => ({
      gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
    })),
    createOscillator: vi.fn(() => ({
      type: 'triangle',
      frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: startOsc,
      stop: vi.fn(),
    })),
  }

  return { ctx, startOsc, startNoise, resolveResume: () => resolveResume?.() }
}

const stubAudioContext = (fake: ReturnType<typeof createFakeAudioContext>) => {
  vi.stubGlobal(
    'AudioContext',
    vi.fn(function AudioContextMock() {
      return fake.ctx
    }),
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('computeBounceSchedule', () => {
  it('produces several impacts per die, sorted by time', () => {
    const one = computeBounceSchedule(1)
    expect(one.length).toBe(4)
    expect(one.map((i) => i.time)).toEqual([...one.map((i) => i.time)].sort((a, b) => a - b))
    expect(one[0].gain).toBeGreaterThan(one[3].gain)
  })

  it('adds more impacts for more dice but keeps total impacts capped', () => {
    expect(computeBounceSchedule(3).length).toBeGreaterThan(computeBounceSchedule(1).length)
    expect(computeBounceSchedule(10).length).toBeLessThanOrEqual(28)
  })

  it('reduces per-impact gain as dice count grows to avoid clipping', () => {
    expect(computeBounceSchedule(4)[0].gain).toBeLessThan(computeBounceSchedule(1)[0].gain)
  })
})

describe('createWebAudioDiceSound', () => {
  it('waits for suspended AudioContext.resume() before scheduling roll impacts', async () => {
    const fake = createFakeAudioContext('suspended')
    stubAudioContext(fake)

    const player = createWebAudioDiceSound(true)
    player.playRollStart({ diceCount: 2, surface: 'wood' })

    expect(fake.ctx.resume).toHaveBeenCalledTimes(1)
    expect(fake.startNoise).not.toHaveBeenCalled()

    fake.resolveResume()
    await Promise.resolve()
    await Promise.resolve()

    expect(fake.startNoise).toHaveBeenCalled()
    expect(fake.startOsc).toHaveBeenCalled()
  })

  it('schedules a tap when a die settles', () => {
    const fake = createFakeAudioContext('running')
    stubAudioContext(fake)

    const player = createWebAudioDiceSound(true)
    player.playDieSettled({ surface: 'felt' })

    expect(fake.startNoise).toHaveBeenCalledTimes(1)
  })

  it('plays a cue for every grade except normal', async () => {
    const fake = createFakeAudioContext('running')
    stubAudioContext(fake)
    const player = createWebAudioDiceSound(true)

    player.playRollGrade?.('normal')
    expect(fake.startOsc).not.toHaveBeenCalled()

    for (const grade of ['crit-fail', 'low', 'high', 'crit-success'] as const) {
      fake.startOsc.mockClear()
      player.playRollGrade?.(grade)
      await Promise.resolve()
      expect(fake.startOsc).toHaveBeenCalled()
    }
  })

  it('plays the recorded audio clip for crit-success when decoded', async () => {
    const fake = createFakeAudioContext('running')
    const decodedBuffer = { duration: 1.2 } as AudioBuffer
    const ctxWithDecode = {
      ...fake.ctx,
      decodeAudioData: vi.fn(async () => decodedBuffer),
    }
    vi.stubGlobal(
      'AudioContext',
      vi.fn(function AudioContextMock() {
        return ctxWithDecode
      }),
    )
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(8),
      })),
    )

    const player = createWebAudioDiceSound(true)
    player.playRollGrade?.('crit-success')
    await vi.waitFor(() => expect(fake.startNoise).toHaveBeenCalledTimes(1))
    expect(fake.startOsc).not.toHaveBeenCalled()
  })

  it('skips creating or playing audio when disabled', () => {
    const ctor = vi.fn()
    vi.stubGlobal('AudioContext', ctor)

    const player = createWebAudioDiceSound(false)
    player.unlock?.()
    player.playRollStart({ diceCount: 1, surface: 'plain' })
    player.playDieSettled({ surface: 'plain' })
    player.playRollGrade?.('crit-success')

    expect(ctor).not.toHaveBeenCalled()
  })
})
