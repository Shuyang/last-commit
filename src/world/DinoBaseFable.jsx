import { useMemo } from 'react'
import * as THREE from 'three'
import { DINO } from './layout.js'
import { box, cone, fuse, xform } from './fableGeo.js'
import { Decal } from './PosterArt.jsx'

// The foot of the dinosaur plinth's back (the east face, where the signatures are).
// Twenty years of blown soil have banked up against it and gone to grass, the same
// as along every other wall on campus, so nobody looks twice. The oldest signatures
// are on the lowest course, behind it. Scraping the bank away (flags.dinoDig,
// chapter 5) leaves a bare trough, two heaps of earth and the names in daylight.
// Local frame: origin at the plinth centre, the back face is x = 3.2, paving at y = 0.12.

const at = (g, x, y, z, rot) => xform(g, { rot, pos: [x, y, z] })
const SOIL = ['#766c58', '#6f6552', '#7c725d', '#6a614f']
const GRASS = ['#8a8f3c', '#a39440', '#6f8038', '#b39a44', '#7d8a3a']
const DRY = ['#b0822e', '#8a5a26', '#c79a3c']
const FACE = 3.2
const PAVE = 0.12
export const DINO_DIG = { z0: -0.25, z1: 1.45 } // the stretch that gets scraped away, along the face

function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

// height of the bank against the wall at z: low everywhere, a little higher over the names
const bankH = (z) => 0.13 + 0.14 * Math.exp(-(((z - 0.6) / 1.0) ** 2)) + Math.sin(z * 5) * 0.015

function tuft(p, rnd, x, y, z, k = 1) {
  const n = 3 + Math.floor(rnd() * 4)
  for (let i = 0; i < n; i++) {
    const h = (0.07 + rnd() * 0.12) * k
    p.push(at(cone(0.012, h, GRASS[Math.floor(rnd() * GRASS.length)], 3), x + (rnd() - 0.5) * 0.06, y + h / 2 - 0.01, z + (rnd() - 0.5) * 0.06, [(rnd() - 0.5) * 0.7, rnd() * 6, (rnd() - 0.5) * 0.7]))
  }
}

function bankGeo(dug) {
  const p = []
  const rnd = rng(dug ? 88 : 87)
  // the bank: overlapping slabs leaning on the wall, top edge at bankH, toe out on the paving
  for (let z = -1.42; z <= 1.42; z += 0.11) {
    const open = dug && z > DINO_DIG.z0 && z < DINO_DIG.z1
    if (open) continue
    const h = bankH(z) + (rnd() - 0.5) * 0.012
    const run = 0.3 + h * 0.9 + rnd() * 0.05
    const len = Math.hypot(h, run)
    const a = Math.atan2(h, run)
    p.push(at(box(len, 0.05, 0.24, SOIL[rnd() < 0.8 ? 0 : 1]), FACE + run / 2, PAVE + h / 2 - 0.01, z, [0, 0, -a]))
    // grass grows thickest at the top against the wall, thins towards the toe
    for (let k = 0; k < 3; k++) {
      const t = rnd() * rnd()
      if (rnd() < 0.85) tuft(p, rnd, FACE + 0.03 + t * run * 0.8, PAVE + h * (1 - t) + 0.01, z + (rnd() - 0.5) * 0.1, 1.15 - t * 0.5)
    }
    if (rnd() < 0.5) p.push(at(box(0.09, 0.005, 0.06, DRY[Math.floor(rnd() * 3)]), FACE + 0.15 + rnd() * run * 0.7, PAVE + h * 0.5 + 0.03, z, [0.2, rnd() * 6, -a]))
  }
  if (dug) {
    // the scraped trough: a skin of dark earth on the paving, heaps at both ends, clods and torn tufts thrown forward
    p.push(at(box(0.5, 0.012, DINO_DIG.z1 - DINO_DIG.z0, '#4a3c28'), FACE + 0.26, PAVE + 0.006, (DINO_DIG.z0 + DINO_DIG.z1) / 2))
    for (const [z, s] of [[DINO_DIG.z0 - 0.02, 1], [DINO_DIG.z1 + 0.02, 0.85]]) {
      for (let i = 0; i < 9; i++) {
        const r = 0.1 + rnd() * 0.14
        p.push(at(box(r * 1.6, r, r * 1.5, SOIL[i % 4]), FACE + 0.2 + rnd() * 0.45, PAVE + r * 0.4 + rnd() * 0.12 * s, z + (rnd() - 0.5) * 0.3, [rnd(), rnd() * 6, rnd()]))
      }
    }
    for (let i = 0; i < 22; i++) {
      const r = 0.03 + rnd() * 0.06
      const x = FACE + 0.55 + rnd() * 0.75
      const z = DINO_DIG.z0 + rnd() * (DINO_DIG.z1 - DINO_DIG.z0) + (rnd() - 0.5) * 0.5
      p.push(at(box(r * 1.5, r, r * 1.3, SOIL[i % 4]), x, PAVE + r * 0.45, z, [rnd(), rnd() * 6, rnd()]))
      if (i % 4 === 0) for (let k = 0; k < 4; k++) p.push(at(cone(0.012, 0.16, GRASS[(i + k) % GRASS.length], 3), x + (rnd() - 0.5) * 0.05, PAVE + 0.03, z + (rnd() - 0.5) * 0.05, [1.3 + rnd() * 0.4, rnd() * 6, 0]))
    }
    // rootlets and a tide line left on the concrete
    for (let i = 0; i < 12; i++) p.push(at(box(0.004, 0.05 + rnd() * 0.1, 0.004, '#4a3c28'), FACE + 0.006, PAVE + 0.05 + rnd() * 0.25, DINO_DIG.z0 + rnd() * (DINO_DIG.z1 - DINO_DIG.z0), [(rnd() - 0.5) * 0.8, 0, 0]))
  }
  // the same drift round the two back corners, so the back does not look special
  for (const sz of [-1, 1]) {
    for (let x = FACE - 0.05; x > FACE - 1.6; x -= 0.13) {
      const h = 0.12 + rnd() * 0.1
      const run = 0.3 + rnd() * 0.12
      p.push(at(box(0.18, 0.05, Math.hypot(h, run), SOIL[Math.floor(rnd() * 4)]), x, PAVE + h / 2 - 0.01, sz * (1.3 + run / 2), [sz * Math.atan2(h, run), 0, 0]))
      if (rnd() < 0.7) tuft(p, rnd, x, PAVE + h * 0.8, sz * (1.34 + rnd() * 0.1))
    }
  }
  return fuse(p, { jitter: 0.05, seed: dug ? 5 : 4 })
}

const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide })

export function DinoBase({ dug }) {
  const geo = useMemo(() => bankGeo(dug), [dug])
  return (
    <group position={[DINO.x, 0, DINO.z]}>
      <Decal art="sigLow" p={[FACE + 0.007, 0.25, 0.6]} s={[1.6, 0.22]} rot={[0, Math.PI / 2, 0]} glow={0.05} rough={0.95} />
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
    </group>
  )
}
