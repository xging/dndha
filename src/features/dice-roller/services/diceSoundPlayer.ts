import type { RollGrade } from '../domain/rollGrade'
import { TABLE_FIELD_DEFINITIONS, type SurfaceAcoustics, type TableField } from '../ui/diceSkins'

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
  // Short cue for the revealed result; a normal roll stays silent.
  playRollGrade?: (grade: RollGrade) => void
  isEnabled: () => boolean
  setEnabled: (enabled: boolean) => void
}

// Acoustics live with the table-field definitions (ui/diceSkins.ts), so a new
// surface only needs one registry entry. Wood is bright and sharp, felt
// absorbs highs and sounds soft.
const SURFACE_ACOUSTICS = Object.fromEntries(
  TABLE_FIELD_DEFINITIONS.map((field) => [field.id, field.acoustics]),
) as Record<TableField, SurfaceAcoustics>

type GradeNote = {
  wave: OscillatorType
  // Seconds from the start of the cue.
  at: number
  duration: number
  from: number
  // End pitch of a glide; the note is steady without it.
  to?: number
  gain: number
}

// Optional recorded audio files per grade; falls back to GRADE_CUES if unavailable.
const GRADE_AUDIO_FILES: Partial<Record<RollGrade, string>> = {
  'crit-success': '/assets/sounds/crit-success.mp3',
}

// Success is a rising major arpeggio with a ringing top, fail is a low falling groan.
// Low and high are quiet two-note hints that must not compete with the criticals.
const GRADE_CUES: Record<RollGrade, readonly GradeNote[]> = {
  'crit-success': [
    { wave: 'triangle', at: 0, duration: 0.35, from: 523.25, gain: 0.2 },
    { wave: 'triangle', at: 0.09, duration: 0.35, from: 659.25, gain: 0.2 },
    { wave: 'triangle', at: 0.18, duration: 0.4, from: 783.99, gain: 0.2 },
    { wave: 'triangle', at: 0.27, duration: 1.1, from: 1046.5, gain: 0.24 },
    { wave: 'sine', at: 0.27, duration: 1.3, from: 2093, gain: 0.07 },
  ],
  high: [
    { wave: 'sine', at: 0, duration: 0.16, from: 587.33, gain: 0.08 },
    { wave: 'sine', at: 0.08, duration: 0.26, from: 783.99, gain: 0.08 },
  ],
  normal: [],
  low: [
    { wave: 'sine', at: 0, duration: 0.16, from: 392, gain: 0.08 },
    { wave: 'sine', at: 0.09, duration: 0.26, from: 311.13, gain: 0.08 },
  ],
  // Pitched so that phone speakers, which cut deep bass, still reproduce it.
  'crit-fail': [
    { wave: 'sawtooth', at: 0, duration: 0.9, from: 220, to: 98, gain: 0.13 },
    { wave: 'sawtooth', at: 0, duration: 0.9, from: 233.08, to: 103.83, gain: 0.1 },
    { wave: 'triangle', at: 0, duration: 0.3, from: 130, to: 60, gain: 0.3 },
  ],
}

const MAX_IMPACTS = 28
const FIRST_IMPACT_DELAY = 0.16

const getAudioContextConstructor = (): (typeof AudioContext) | null => {
  if (typeof window === 'undefined') return null
  const win = window as Window & { webkitAudioContext?: typeof AudioContext }
  return window.AudioContext ?? win.webkitAudioContext ?? null
}

const createNoiseBuffer = (ctx: AudioContext, durationSec: number): AudioBuffer => {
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
export const computeBounceSchedule = (diceCount: number): Array<{ time: number; gain: number }> => {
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

export const createWebAudioDiceSound = (initialEnabled = true): DiceSoundPlayer => {
  let enabled = initialEnabled
  let context: AudioContext | null = null
  let noiseBuffer: AudioBuffer | null = null
  const gradeBuffers = new Map<RollGrade, AudioBuffer>()
  const gradeBufferLoads = new Map<RollGrade, Promise<AudioBuffer | null>>()

  const loadGradeBuffer = (ctx: AudioContext, grade: RollGrade): Promise<AudioBuffer | null> => {
    const cached = gradeBuffers.get(grade)
    if (cached) return Promise.resolve(cached)
    const pending = gradeBufferLoads.get(grade)
    if (pending) return pending

    const url = GRADE_AUDIO_FILES[grade]
    if (!url || typeof fetch !== 'function' || typeof ctx.decodeAudioData !== 'function') {
      return Promise.resolve(null)
    }

    const promise = fetch(url)
      .then((response) => (response.ok ? response.arrayBuffer() : null))
      .then((data) => (data ? ctx.decodeAudioData(data) : null))
      .then((buffer) => {
        if (buffer) gradeBuffers.set(grade, buffer)
        return buffer
      })
      .catch(() => null)
      .finally(() => {
        gradeBufferLoads.delete(grade)
      })

    gradeBufferLoads.set(grade, promise)
    return promise
  }

  const playSynthesizedGrade = (ctx: AudioContext, grade: RollGrade): void => {
    const notes = GRADE_CUES[grade]
    for (const note of notes) {
      const start = ctx.currentTime + note.at
      const end = start + note.duration
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = note.wave
      osc.frequency.setValueAtTime(note.from, start)
      if (note.to !== undefined) osc.frequency.exponentialRampToValueAtTime(note.to, end)
      // The short attack avoids a click at the start of the note.
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(note.gain, start + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, end)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(end + 0.01)
    }
  }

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
        // Warm up recorded grade clips so they are ready when a critical lands.
        for (const grade of Object.keys(GRADE_AUDIO_FILES) as RollGrade[]) {
          void loadGradeBuffer(ctx, grade)
        }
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

    playRollGrade(grade: RollGrade): void {
      const hasFile = Boolean(GRADE_AUDIO_FILES[grade])
      const notes = GRADE_CUES[grade]
      if (!hasFile && notes.length === 0) return

      withRunningContext((ctx) => {
        if (!hasFile) {
          playSynthesizedGrade(ctx, grade)
          return
        }

        const playBuffer = (buffer: AudioBuffer) => {
          if (!enabled) return
          const source = ctx.createBufferSource()
          source.buffer = buffer
          source.connect(ctx.destination)
          source.start(ctx.currentTime)
        }

        const cached = gradeBuffers.get(grade)
        if (cached) {
          playBuffer(cached)
          return
        }

        void loadGradeBuffer(ctx, grade).then((buffer) => {
          if (!enabled) return
          if (buffer) {
            playBuffer(buffer)
          } else {
            playSynthesizedGrade(ctx, grade)
          }
        })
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
