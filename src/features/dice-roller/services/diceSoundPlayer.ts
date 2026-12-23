import type { TableField } from '../ui/diceSkins'

export type RollSoundProfile = {
  diceCount: number
  surface: TableField
}

export type DiceSoundPlayer = {
  unlock?: () => void
  // Schedules the bounce/clatter sequence for one roll: several impacts per die, decaying over time.
  playRollStart: (profile: RollSoundProfile) => void
  // Short tap when one die comes to rest.
  playDieSettled: (profile: { surface: TableField }) => void
  // Physics-driven impact sound scaled by collision force (rate-limited).
  playDieCollision?: (profile: { force: number; surface: TableField }) => void
  // Short rattle cluster while shaking dice in a virtual cup.
  playCupRattle?: (profile: { diceCount: number; intensity: number }) => void
  isEnabled: () => boolean
  setEnabled: (enabled: boolean) => void
}

type SurfaceAcoustics = {
  filterFreq: number
  filterQ: number
  toneFreq: number
  decay: number
  gainScale: number
}

// Wood is bright and sharp, felt absorbs highs and sounds soft.
const SURFACE_ACOUSTICS: Record<TableField, SurfaceAcoustics> = {
  plain: { filterFreq: 1800, filterQ: 1.6, toneFreq: 340, decay: 0.05, gainScale: 1 },
  wood: { filterFreq: 2100, filterQ: 1.4, toneFreq: 380, decay: 0.045, gainScale: 1.05 },
  felt: { filterFreq: 950, filterQ: 2.4, toneFreq: 220, decay: 0.08, gainScale: 0.6 },
  lava: { filterFreq: 1600, filterQ: 1.8, toneFreq: 300, decay: 0.06, gainScale: 0.95 },
  'dragon-lair': { filterFreq: 2100, filterQ: 1.4, toneFreq: 380, decay: 0.045, gainScale: 1.05 },
  wilderness: { filterFreq: 1800, filterQ: 1.6, toneFreq: 340, decay: 0.05, gainScale: 1 },
}

const MAX_IMPACTS = 28
const FIRST_IMPACT_DELAY = 0.16

function getAudioContextConstructor(): (typeof AudioContext) | null {
  if (typeof window === 'undefined') return null
  const win = window as Window & { webkitAudioContext?: typeof AudioContext }
  return window.AudioContext ?? win.webkitAudioContext ?? null
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    // Exponentially decaying noise burst for crisp impact.
    const decay = Math.exp((-i / length) * 7)
    data[i] = (Math.random() * 2 - 1) * decay
  }
  return buffer
}

// Impact times (seconds from roll start) for every die: each die bounces a few times with shrinking gaps.
export function computeBounceSchedule(diceCount: number): Array<{ time: number; gain: number }> {
  const dice = Math.max(1, Math.min(diceCount, 10))
  const perDieGainScale = 1 / Math.sqrt(dice)
  const impacts: Array<{ time: number; gain: number }> = []

  for (let die = 0; die < dice; die++) {
    let time = FIRST_IMPACT_DELAY + die * 0.035
    let gap = 0.13
    let gain = 0.5 * perDieGainScale
    for (let bounce = 0; bounce < 4; bounce++) {
      impacts.push({ time, gain })
      time += gap
      gap *= 0.6
      gain *= 0.6
    }
  }

  return impacts
    .sort((a, b) => a.time - b.time)
    .slice(0, MAX_IMPACTS)
}

export function createWebAudioDiceSound(initialEnabled = true): DiceSoundPlayer {
  let enabled = initialEnabled
  let context: AudioContext | null = null
  let noiseBuffer: AudioBuffer | null = null

  const getOrCreateContext = (): AudioContext | null => {
    if (!enabled) return null
    const AudioCtx = getAudioContextConstructor()
    if (!AudioCtx) return null
    if (!context) {
      context = new AudioCtx()
    }
    return context
  }

  const scheduleImpact = (
    ctx: AudioContext,
    startTime: number,
    gainPeak: number,
    acoustics: SurfaceAcoustics,
  ): void => {
    if (!noiseBuffer) noiseBuffer = createNoiseBuffer(ctx, 0.08)
    const jitter = 1 + (Math.random() - 0.5) * 0.12

    // 1) Filtered noise burst: dice hitting the table.
    const noise = ctx.createBufferSource()
    noise.buffer = noiseBuffer

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(acoustics.filterFreq * jitter, startTime)
    filter.Q.setValueAtTime(acoustics.filterQ, startTime)

    const noiseGain = ctx.createGain()
    const peak = gainPeak * acoustics.gainScale
    noiseGain.gain.setValueAtTime(peak, startTime)
    noiseGain.gain.exponentialRampToValueAtTime(0.001, startTime + acoustics.decay)

    noise.connect(filter)
    filter.connect(noiseGain)
    noiseGain.connect(ctx.destination)
    noise.start(startTime, 0, acoustics.decay + 0.01)

    // 2) Short woody body resonance.
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(acoustics.toneFreq * jitter, startTime)
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(80, acoustics.toneFreq * 0.5),
      startTime + acoustics.decay,
    )

    oscGain.gain.setValueAtTime(peak * 0.4, startTime)
    oscGain.gain.exponentialRampToValueAtTime(0.001, startTime + acoustics.decay)

    osc.connect(oscGain)
    oscGain.connect(ctx.destination)
    osc.start(startTime)
    osc.stop(startTime + acoustics.decay + 0.01)
  }

  const withRunningContext = (play: (ctx: AudioContext) => void): void => {
    try {
      const ctx = getOrCreateContext()
      if (!ctx) return
      if (ctx.state === 'suspended') {
        // Resume first: scheduling on a suspended context would be silent.
        void ctx
          .resume()
          .then(() => {
            if (enabled) play(ctx)
          })
          .catch(() => undefined)
        return
      }
      play(ctx)
    } catch {
      // Ignore audio errors in environments without audio hardware.
    }
  }

  return {
    unlock(): void {
      try {
        const ctx = getOrCreateContext()
        if (!ctx) return
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => undefined)
        }
        // iOS Safari requires starting a silent buffer inside a user gesture to unlock audio output.
        const silent = ctx.createBuffer(1, 1, ctx.sampleRate)
        const source = ctx.createBufferSource()
        source.buffer = silent
        source.connect(ctx.destination)
        source.start(0)
      } catch {
        // Ignore audio errors.
      }
    },

    playRollStart({ diceCount, surface }: RollSoundProfile): void {
      const acoustics = SURFACE_ACOUSTICS[surface]
      const impacts = computeBounceSchedule(diceCount)
      withRunningContext((ctx) => {
        const origin = ctx.currentTime
        for (const impact of impacts) {
          scheduleImpact(ctx, origin + impact.time, impact.gain, acoustics)
        }
      })
    },

    playDieSettled({ surface }: { surface: TableField }): void {
      const acoustics = SURFACE_ACOUSTICS[surface]
      withRunningContext((ctx) => {
        scheduleImpact(ctx, ctx.currentTime, 0.2, acoustics)
      })
    },

    playDieCollision: (() => {
      let lastCollisionAt = 0
      return ({ force, surface }: { force: number; surface: TableField }): void => {
        const now = Date.now()
        if (now - lastCollisionAt < 35) return
        lastCollisionAt = now
        const acoustics = SURFACE_ACOUSTICS[surface]
        const gain = Math.min(0.55, Math.max(0.06, force * 0.045))
        withRunningContext((ctx) => {
          scheduleImpact(ctx, ctx.currentTime, gain, acoustics)
        })
      }
    })(),

    playCupRattle({ diceCount, intensity }: { diceCount: number; intensity: number }): void {
      const acoustics = SURFACE_ACOUSTICS.wood
      const taps = Math.min(3, Math.max(1, diceCount))
      const baseGain = Math.min(0.45, 0.16 + intensity * 0.01)
      withRunningContext((ctx) => {
        const origin = ctx.currentTime
        for (let i = 0; i < taps; i++) {
          scheduleImpact(ctx, origin + i * 0.032, baseGain * (1 - i * 0.18), acoustics)
        }
      })
    },

    isEnabled(): boolean {
      return enabled
    },

    setEnabled(next: boolean): void {
      enabled = next
    },
  }
}
