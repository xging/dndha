export type GravityVector = {
  x: number
  y: number
  z: number
}

export type PhoneTiltListenerOptions = {
  onGravity: (gravity: GravityVector) => void
  /** Base gravity magnitude in m/s^2 (default 9.81). */
  baseGravity?: number
  /** Minimum ms between gravity updates sent to the physics worker (default 40). */
  throttleMs?: number
}

const MAX_TILT_DEG = 35
const DEADZONE_DEG = 4
const SMOOTHING = 0.35
const DEG_TO_RAD = Math.PI / 180

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value))

const applyDeadzone = (deg: number): number => {
  if (Math.abs(deg) <= DEADZONE_DEG) return 0
  return deg > 0 ? deg - DEADZONE_DEG : deg + DEADZONE_DEG
}

/**
 * Converts phone orientation (beta: front-back tilt, gamma: left-right tilt)
 * relative to a calibrated neutral angle into a 3D gravity vector for the tray.
 */
export function tiltToGravity(
  beta: number,
  gamma: number,
  baseBeta: number,
  baseGamma: number,
  baseGravity = 9.81,
): GravityVector {
  if (
    !Number.isFinite(beta) ||
    !Number.isFinite(gamma) ||
    !Number.isFinite(baseBeta) ||
    !Number.isFinite(baseGamma)
  ) {
    return { x: 0, y: -baseGravity, z: 0 }
  }

  const dBeta = clamp(applyDeadzone(beta - baseBeta), -MAX_TILT_DEG, MAX_TILT_DEG)
  const dGamma = clamp(applyDeadzone(gamma - baseGamma), -MAX_TILT_DEG, MAX_TILT_DEG)

  const radX = dGamma * DEG_TO_RAD
  const radZ = dBeta * DEG_TO_RAD

  const x = baseGravity * Math.sin(radX)
  const z = baseGravity * Math.sin(radZ)
  const y = -baseGravity * Math.max(0.5, Math.cos(Math.max(Math.abs(radX), Math.abs(radZ))))

  return { x, y, z }
}

export async function requestOrientationPermission(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') {
    return 'unsupported'
  }
  const orientationEvent = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
    requestPermission?: () => Promise<'granted' | 'denied'>
  }
  if (typeof orientationEvent.requestPermission === 'function') {
    try {
      return await orientationEvent.requestPermission()
    } catch {
      return 'denied'
    }
  }
  return 'granted'
}

export function attachPhoneTiltListener(options: PhoneTiltListenerOptions): () => void {
  if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') {
    return () => undefined
  }

  const baseGravity = options.baseGravity ?? 9.81
  const throttleMs = options.throttleMs ?? 40

  let baseBeta: number | null = null
  let baseGamma: number | null = null
  let smoothed: GravityVector = { x: 0, y: -baseGravity, z: 0 }
  let lastEmitAt = 0

  const handleOrientation = (event: DeviceOrientationEvent) => {
    const { beta, gamma } = event
    if (typeof beta !== 'number' || typeof gamma !== 'number') return
    if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return

    if (baseBeta === null || baseGamma === null) {
      baseBeta = beta
      baseGamma = gamma
      return
    }

    const now = performance.now()
    if (now - lastEmitAt < throttleMs) return
    lastEmitAt = now

    const target = tiltToGravity(beta, gamma, baseBeta, baseGamma, baseGravity)
    smoothed = {
      x: smoothed.x + (target.x - smoothed.x) * SMOOTHING,
      y: smoothed.y + (target.y - smoothed.y) * SMOOTHING,
      z: smoothed.z + (target.z - smoothed.z) * SMOOTHING,
    }
    options.onGravity(smoothed)
  }

  window.addEventListener('deviceorientation', handleOrientation)
  return () => {
    window.removeEventListener('deviceorientation', handleOrientation)
  }
}
