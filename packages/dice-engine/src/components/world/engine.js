import { Engine } from '@babylonjs/core/Engines/engine'

const createEngine = (canvas) => {
  const engine = new Engine(canvas, true, {
    preserveDrawingBuffer: true,
    stencil: true,
  }, true)

  // Cap hardware scaling at 2x DPR so high-density mobile screens stay sharp without tanking fillrate
  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1
  engine.setHardwareScalingLevel(1 / dpr)

  return engine
}

export { createEngine }