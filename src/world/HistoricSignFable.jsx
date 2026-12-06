import { useMemo } from 'react'
import * as THREE from 'three'
import { box, fuse, xform } from './fableGeo.js'
import { Decal } from './PosterArt.jsx'

// The brown historic-site sign just inside the south gate (art 'historicSign'):
// a routed board between two timber posts with a shingle cap, the way parks do it.
export const HISTORIC_SIGN = { x: 4.6, z: 46.2, yaw: -0.3 }

const at = (g, x, y, z, rot) => xform(g, { rot, pos: [x, y, z] })

function frameGeo() {
  const p = []
  for (const s of [-1, 1]) {
    p.push(at(box(0.16, 2.3, 0.16, s > 0 ? '#5c4630' : '#6b5236'), s * 1.38, 1.15, 0, [0, 0, s * 0.01]))
    p.push(at(box(0.3, 0.12, 0.3, '#8a8478'), s * 1.38, 0.06, 0))
  }
  p.push(at(box(2.6, 1.5, 0.07, '#4a2f1b'), 0, 1.35, 0))
  p.push(at(box(3.1, 0.06, 0.42, '#6d5d49'), 0, 2.33, 0.03, [0.2, 0, 0]))
  p.push(at(box(3.0, 0.05, 0.3, '#7a6a55'), 0, 2.38, -0.1, [-0.25, 0, 0]))
  // dry leaves at the feet
  let s = 5
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 24; i++) p.push(at(box(0.1 + rnd() * 0.06, 0.006, 0.06, ['#b0822e', '#8a5a26', '#c79a3c'][i % 3]), -1.5 + rnd() * 3, 0.01 + rnd() * 0.01, -0.3 + rnd() * 0.7, [0, rnd() * 6.3, 0]))
  return fuse(p, { jitter: 0.07, seed: 23 })
}

const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })

export function HistoricSign() {
  const geo = useMemo(frameGeo, [])
  return (
    <group position={[HISTORIC_SIGN.x, 0, HISTORIC_SIGN.z]} rotation={[0, HISTORIC_SIGN.yaw, 0]}>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      <Decal art="historicSign" p={[0, 1.35, 0.04]} s={[2.5, 1.41]} glow={0.25} />
    </group>
  )
}
