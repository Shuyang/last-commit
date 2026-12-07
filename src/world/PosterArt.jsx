import { useMemo } from 'react'
import { posterTexture } from './posterTextures.js'

// Glue between the scene and posterTextures.js.
// ?oldmodels switches every poster texture back to the plain-text originals.
export const OLD_ART = typeof location !== 'undefined' && new URLSearchParams(location.search).has('oldmodels')

// The poster texture for a name, or null when the old look is asked for.
export function useArt(name) {
  return useMemo(() => (OLD_ART || !name ? null : posterTexture(name)), [name])
}

// A flat picture stuck on something. Only exists in the new look.
export function Decal({ art, p, s, rot = [0, 0, 0], glow = 0.15, rough = 0.9, transparent = false }) {
  const tex = useArt(art)
  if (!tex) return null
  return (
    <mesh position={p} rotation={rot}>
      <planeGeometry args={s} />
      <meshStandardMaterial map={tex} emissive="#fff" emissiveMap={tex} emissiveIntensity={glow} roughness={rough} alphaTest={transparent ? 0.5 : 0} />
    </mesh>
  )
}
