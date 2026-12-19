import { useMemo } from 'react'
import * as THREE from 'three'
import { DINO } from './layout.js'
import { ball, box, cone, fuse, xform } from './fableGeo.js'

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
export const DINO_DIG = { z0: -1.42, z1: 1.42 } // scraped away along the whole face (user 12-19: only half was dug; was z -0.25..1.45)

function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

// height of the drift against the wall at z: a few centimetres everywhere, a hand higher over the names
const bankH = (z) => 0.07 + 0.2 * Math.exp(-(((z - 0.6) / 0.85) ** 4)) + Math.sin(z * 3.1) * 0.012
// how far it runs out over the paving: a soft, wavy toe
const bankRun = (z) => 0.3 + bankH(z) * 1.5 + Math.sin(z * 4.3 + 1) * 0.05 + Math.sin(z * 9.1) * 0.02

function tuft(p, rnd, x, y, z, k = 1) {
  const n = 3 + Math.floor(rnd() * 3)
  for (let i = 0; i < n; i++) {
    const h = (0.08 + rnd() * 0.12) * k
    p.push(at(cone(0.012, h, GRASS[Math.floor(rnd() * GRASS.length)], 3), x + (rnd() - 0.5) * 0.05, y + h / 2 - 0.01, z + (rnd() - 0.5) * 0.05, [(rnd() - 0.5) * 0.6, rnd() * 6, (rnd() - 0.5) * 0.6]))
  }
}

// One smooth skin of earth leaning on the wall, in two flat tones (darker and damper against the
// concrete, paler and dustier at the toe). `skip` leaves out the scraped stretch.
function driftGeo(z0, z1, skip) {
  const pos = []
  const col = []
  const inner = new THREE.Color('#6b6450')
  const outer = new THREE.Color('#7f7a68')
  const quad = (a, b, c, d, color) => {
    for (const v of [a, b, c, a, c, d]) { pos.push(v[0], v[1], v[2]); col.push(color.r, color.g, color.b) }
  }
  const STEP = 0.1
  for (let z = z0; z < z1 - 1e-6; z += STEP) {
    const za = z
    const zb = Math.min(z1, z + STEP)
    if (skip && za >= skip[0] - 1e-6 && zb <= skip[1] + 1e-6) continue
    const P = (zz) => {
      const h = bankH(zz)
      const run = bankRun(zz)
      return { top: [FACE, PAVE + h, zz], mid: [FACE + run * 0.45, PAVE + h * 0.42, zz], toe: [FACE + run, PAVE + 0.004, zz] }
    }
    const A = P(za)
    const B = P(zb)
    quad(A.top, A.mid, B.mid, B.top, inner)
    quad(A.mid, A.toe, B.toe, B.mid, outer)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}

function bankGeo(dug) {
  const p = []
  const rnd = rng(dug ? 88 : 87)
  // Dense, uneven grass rooted across the drift; digging removes the rooted cover too.
  for (let i = 0; i < 64; i++) {
    const z = -1.38 + rnd() * 2.76
    if (dug && z > DINO_DIG.z0 - 0.05 && z < DINO_DIG.z1 + 0.05) continue
    const t = 0.05 + rnd() * 0.85
    const surface = t <= 0.45 ? 1 - (t / 0.45) * 0.58 : 0.42 * (1 - (t - 0.45) / 0.55)
    tuft(p, rnd, FACE + t * bankRun(z), PAVE + bankH(z) * surface, z, 0.8 + rnd() * 0.9)
  }
  for (let i = 0; i < 5; i++) {
    const z = -1.3 + rnd() * 2.6
    if (dug && z > DINO_DIG.z0 && z < DINO_DIG.z1) continue
    p.push(at(box(0.09, 0.005, 0.06, DRY[i % 3]), FACE + 0.1 + rnd() * 0.3, PAVE + bankH(z) * 0.5 + 0.02, z, [0.2, rnd() * 6, -0.4]))
  }
  if (dug) {
    // scraped clear: a dark damp patch on the paving with a ragged edge, the earth pushed into two low
    // heaps at the ends, a few clods and torn tufts in front
    const L = DINO_DIG.z1 - DINO_DIG.z0
    p.push(at(box(0.42, 0.006, L, '#4f4a3c'), FACE + 0.21, PAVE + 0.004, (DINO_DIG.z0 + DINO_DIG.z1) / 2))
    for (let i = 0; i < 9; i++) p.push(at(box(0.16 + rnd() * 0.14, 0.006, 0.14 + rnd() * 0.12, '#4f4a3c'), FACE + 0.42 + rnd() * 0.08, PAVE + 0.004, DINO_DIG.z0 + (i + 0.5) * (L / 9), [0, rnd() * 3, 0]))
    for (const [z, k] of [[DINO_DIG.z0 - 0.08, 1], [DINO_DIG.z1 + 0.08, 0.85]]) {
      // (12-15 zh blind run: the heaps stood half inside the plinth and read as black boulders)
      // low spreading heaps, clear of the face, in the drift's own two tones
      p.push(xform(ball(1, '#8a8168', 1), { scale: [0.3 * k, 0.12 * k, 0.27 * k], pos: [FACE + 0.52, PAVE + 0.02, z] }))
      p.push(xform(ball(1, '#9a917a', 1), { scale: [0.2 * k, 0.07 * k, 0.18 * k], pos: [FACE + 0.8, PAVE + 0.01, z + 0.08] }))
      p.push(xform(ball(1, '#8a8168', 1), { scale: [0.16 * k, 0.06 * k, 0.2 * k], pos: [FACE + 0.3, PAVE + 0.01, z + (z < 0.5 ? -0.12 : 0.12)] }))
    }
    for (let i = 0; i < 7; i++) {
      const r = 0.03 + rnd() * 0.035
      const x = FACE + 0.6 + rnd() * 0.5
      const z = DINO_DIG.z0 + rnd() * L
      p.push(at(box(r * 1.5, r, r * 1.3, i % 2 ? '#6b6450' : '#7f7a68'), x, PAVE + r * 0.45, z, [rnd(), rnd() * 6, rnd()]))
      if (i % 3 === 0) for (let k = 0; k < 4; k++) p.push(at(cone(0.012, 0.15, GRASS[(i + k) % GRASS.length], 3), x + (rnd() - 0.5) * 0.05, PAVE + 0.03, z + (rnd() - 0.5) * 0.05, [1.3 + rnd() * 0.4, rnd() * 6, 0]))
    }
  }
  return fuse(p, { jitter: 0.04, seed: dug ? 5 : 4 })
}

const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide })

export function DinoBase({ dug }) {
  const geo = useMemo(() => bankGeo(dug), [dug])
  const drift = useMemo(() => driftGeo(-1.42, 1.42, dug ? [DINO_DIG.z0, DINO_DIG.z1] : null), [dug])
  return (
    <group position={[DINO.x, 0, DINO.z]}>
      <mesh geometry={drift} material={mat} receiveShadow />
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
    </group>
  )
}
