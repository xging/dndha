import { Color3 } from '@babylonjs/core/Maths/math.color'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent'

const defaultOptions = {
  enableShadows: true
}

const createLights = (options = defaultOptions) => {
  const { enableShadows, shadowTransparency, intensity, scene } = options

  // Warm key light casting soft shadows onto the table
  const d_light = new DirectionalLight("DirectionalLight", new Vector3(-0.3, -1, 0.4), scene)
  d_light.position = new Vector3(-50, 65, -50)
  d_light.diffuse = new Color3(1.0, 0.98, 0.94)
  d_light.specular = new Color3(1.0, 0.99, 0.96)
  d_light.intensity = 0.78 * intensity

  // Soft ambient fill with a subtle ground bounce so shaded die faces keep depth instead of going black
  const h_light = new HemisphericLight("HemisphericLight", new Vector3(1, 1, 0), scene)
  h_light.diffuse = new Color3(0.95, 0.97, 1.0)
  h_light.groundColor = new Color3(0.28, 0.26, 0.24)
  h_light.intensity = 0.45 * intensity

  // Subtle rim light from the opposite side to catch bevels and edges
  const rim_light = new DirectionalLight("RimLight", new Vector3(0.4, -0.6, -0.5), scene)
  rim_light.diffuse = new Color3(0.88, 0.93, 1.0)
  rim_light.specular = new Color3(0.9, 0.95, 1.0)
  rim_light.intensity = 0.22 * intensity

  if(enableShadows){
    d_light.shadowMinZ = 1
    d_light.shadowMaxZ = 70
    d_light.shadowGenerator = new ShadowGenerator(2048, d_light)
    d_light.shadowGenerator.usePercentageCloserFiltering = true
    d_light.shadowGenerator.filteringQuality = ShadowGenerator.QUALITY_MEDIUM
    d_light.shadowGenerator.bias = 0.002
    d_light.shadowGenerator.normalBias = 0.02
    d_light.shadowGenerator.darkness = shadowTransparency
  }

  return {directional: d_light, hemispheric: h_light, rim: rim_light}
}

export { createLights }