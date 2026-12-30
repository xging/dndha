export type AccelerationSample = {
  x: number
  y: number
  z: number
  timestamp: number
}

export type ShakeDetectorOptions = {
  /** Linear acceleration magnitude (m/s^2) to count as a shake. */
  shakeThreshold?: number
  /** Stronger spike (m/s^2) while already shaking that triggers an immediate throw. */
  throwThreshold?: number
  /** Minimum ms between rattle ticks (sound + haptics). */
  tickCooldownMs?: number
  /** Minimum number of shake ticks before a throw or pause triggers a roll. */
  minShakeTicks?: number
  /** Pause duration (ms) after shaking before automatically cancelling. */
  releasePauseMs?: number
  /** When true, never auto-throw on spikes; caller triggers roll on finger release. */
  manualReleaseOnly?: boolean
  onShakeStart?: () => void
  onShakeTick?: (intensity: number) => void
  onThrow?: (intensity: number) => void
  onShakeCancel?: () => void
}

export type ShakeDetector = {
  handleSample: (sample: AccelerationSample) => void
  checkTimeout: (now: number) => void
  reset: () => void
  isShaking: () => boolean
}

const DEFAULT_SHAKE_THRESHOLD = 6.5
const DEFAULT_THROW_THRESHOLD = 22
const DEFAULT_TICK_COOLDOWN_MS = 120
const DEFAULT_MIN_SHAKE_TICKS = 3
const DEFAULT_CANCEL_PAUSE_MS = 600

export const createShakeDetector = (options: ShakeDetectorOptions = {}): ShakeDetector => {
  const shakeThreshold = options.shakeThreshold ?? DEFAULT_SHAKE_THRESHOLD
  const throwThreshold = options.throwThreshold ?? DEFAULT_THROW_THRESHOLD
  const tickCooldownMs = options.tickCooldownMs ?? DEFAULT_TICK_COOLDOWN_MS
  const minShakeTicks = options.minShakeTicks ?? DEFAULT_MIN_SHAKE_TICKS
  const releasePauseMs = options.releasePauseMs ?? DEFAULT_CANCEL_PAUSE_MS
  const manualReleaseOnly = options.manualReleaseOnly ?? false

  let shaking = false
  let tickCount = 0
  let lastTickAt = 0
  let lastShakeAt = 0
  let peakIntensity = 0

  const reset = () => {
    const wasShaking = shaking
    shaking = false
    tickCount = 0
    lastTickAt = 0
    lastShakeAt = 0
    peakIntensity = 0
    if (wasShaking) {
      options.onShakeCancel?.()
    }
  }

  const triggerThrow = (intensity: number) => {
    shaking = false
    tickCount = 0
    lastTickAt = 0
    lastShakeAt = 0
    peakIntensity = 0
    options.onThrow?.(intensity)
  }

  const handleSample = (sample: AccelerationSample) => {
    const magnitude = Math.hypot(sample.x, sample.y, sample.z)
    if (!Number.isFinite(magnitude)) return

    if (magnitude >= shakeThreshold) {
      lastShakeAt = sample.timestamp
      peakIntensity = Math.max(peakIntensity, magnitude)

      if (!shaking) {
        shaking = true
        tickCount = 1
        lastTickAt = sample.timestamp
        options.onShakeStart?.()
        options.onShakeTick?.(magnitude)
        return
      }

      if (!manualReleaseOnly && tickCount >= minShakeTicks && magnitude >= throwThreshold) {
        triggerThrow(magnitude)
        return
      }

      if (sample.timestamp - lastTickAt >= tickCooldownMs) {
        tickCount += 1
        lastTickAt = sample.timestamp
        options.onShakeTick?.(magnitude)
      }
      return
    }

    if (shaking && sample.timestamp - lastShakeAt >= releasePauseMs) {
      reset()
    }
  }

  const checkTimeout = (now: number) => {
    if (!shaking) return
    if (now - lastShakeAt >= releasePauseMs) {
      reset()
    }
  }

  return {
    handleSample,
    checkTimeout,
    reset,
    isShaking: () => shaking,
  }
}

type MotionEventWithPermission = typeof DeviceMotionEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

export const isMotionSupported = (): boolean => {
  return typeof window !== 'undefined' && 'DeviceMotionEvent' in window
}

export const requestMotionPermission = async (): Promise<'granted' | 'denied' | 'unsupported'> => {
  if (!isMotionSupported()) return 'unsupported'
  const MotionCtor = window.DeviceMotionEvent as MotionEventWithPermission | undefined
  if (typeof MotionCtor?.requestPermission === 'function') {
    try {
      return await MotionCtor.requestPermission()
    } catch {
      return 'denied'
    }
  }
  return 'granted'
}

export const attachPhoneShakeListener = (options: ShakeDetectorOptions): () => void => {
  if (!isMotionSupported()) return () => {}

  const detector = createShakeDetector(options)
  let lastGravity = { x: 0, y: 0, z: 9.81 }

  const onDeviceMotion = (event: DeviceMotionEvent) => {
    const now = Date.now()
    const linear = event.acceleration
    const lx = linear?.x ?? 0
    const ly = linear?.y ?? 0
    const lz = linear?.z ?? 0
    if (linear && Math.hypot(lx, ly, lz) > 0.01) {
      detector.handleSample({ x: lx, y: ly, z: lz, timestamp: now })
      return
    }

    const withGravity = event.accelerationIncludingGravity
    if (!withGravity) return
    const gx = withGravity.x ?? 0
    const gy = withGravity.y ?? 0
    const gz = withGravity.z ?? 0
    // High-pass filter to strip static gravity when linear acceleration is unavailable.
    const alpha = 0.8
    lastGravity = {
      x: alpha * lastGravity.x + (1 - alpha) * gx,
      y: alpha * lastGravity.y + (1 - alpha) * gy,
      z: alpha * lastGravity.z + (1 - alpha) * gz,
    }
    detector.handleSample({
      x: gx - lastGravity.x,
      y: gy - lastGravity.y,
      z: gz - lastGravity.z,
      timestamp: now,
    })
  }

  const intervalId = window.setInterval(() => {
    detector.checkTimeout(Date.now())
  }, 150)

  window.addEventListener('devicemotion', onDeviceMotion)
  return () => {
    window.removeEventListener('devicemotion', onDeviceMotion)
    window.clearInterval(intervalId)
    detector.reset()
  }
}
