import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'

export function Effects() {
  return (
    <EffectComposer multisampling={4}>
      <Bloom intensity={0.45} luminanceThreshold={0.75} luminanceSmoothing={0.3} mipmapBlur />
      {/* tone-map first: grading the raw HDR image pushed bright saturated reds and oranges
          below zero, which real GPUs showed as black patches on sunlit walls, leaves and flowers */}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <HueSaturation saturation={0.12} />
      <BrightnessContrast contrast={0.06} />
      <Vignette offset={0.25} darkness={0.55} />
    </EffectComposer>
  )
}
