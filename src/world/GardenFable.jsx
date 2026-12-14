import { useMemo } from 'react'
import * as THREE from 'three'
import { V, ball, box, fuse, paint, pipe, rod, taperPipe, xform } from './fableGeo.js'

// Outdoor furniture and lawn ornaments, built like the other remakes: one merged
// vertex-colour mesh each, flat colour blocks.
//  - ParkBench: slatted timber on cast-iron ends with armrests (plaza benches, the B22 walk, the north bench)
//  - PicnicTable: A-frame table with plank top and two plank seats
//  - Flamingo: the plastic lawn flamingos round the dinosaur

const at = (g, x, y, z, rot) => xform(g, { rot, pos: [x, y, z] })
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })
const gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, flatShading: true })

const SLAT = ['#8c765a', '#7f6a50', '#96805f', '#857055']
const IRON = '#34413d'

// Seat faces +z, seat top at y 0.46. The backrest leans back by `tilt`; the middle back slat is centred at
// (y 0.8, z -0.24) with its front face about 2 cm in front of that, which is where the carved/brass finds sit.
export function benchGeo(w = 1.8, tilt = 0.1, seed = 1) {
  const p = []
  const hw = w / 2
  // seat: five slats following a shallow dish
  const seatZ = [-0.17, -0.075, 0.02, 0.115, 0.2]
  seatZ.forEach((z, i) => {
    const dip = [0.012, 0, -0.004, 0.004, -0.012][i]
    p.push(at(box(w, 0.032, 0.082, SLAT[(i + seed) % 4]), 0, 0.444 + dip, z, [[0.1, 0.03, 0, -0.04, -0.2][i], 0, 0]))
  })
  // back: three slats along the lean
  for (let i = 0; i < 3; i++) {
    const d = (i - 1) * 0.145
    p.push(at(box(w, 0.125, 0.034, SLAT[(i + seed + 1) % 4]), 0, 0.8 + d * Math.cos(tilt), -0.24 - d * Math.sin(tilt), [-tilt, 0, 0]))
  }
  // cast-iron ends: front leg sweeping into the armrest, back leg running up behind the slats, a rail under the seat
  for (const sx of [-1, 1]) {
    const x = sx * (hw - 0.09)
    const top = 0.8 + 0.24 * Math.cos(tilt)
    p.push(pipe([V(x, 0, 0.27), V(x, 0.3, 0.24), V(x, 0.56, 0.27), V(x, 0.66, 0.2), V(x, 0.665, -0.05), V(x, 0.66, -0.25)], 0.022, IRON, 16, 5))
    p.push(pipe([V(x, 0, -0.34), V(x, 0.3, -0.25), V(x, 0.62, -0.262), V(x, top, -0.262 - 0.24 * Math.sin(tilt) - 0.01)], 0.022, IRON, 12, 5))
    p.push(at(box(0.04, 0.035, 0.5, IRON), x, 0.41, 0))
    p.push(at(box(0.07, 0.02, 0.07, IRON), x, 0.01, 0.27))
    p.push(at(box(0.07, 0.02, 0.07, IRON), x, 0.01, -0.34))
    // a scroll under the arm
    p.push(pipe([V(x, 0.43, 0.2), V(x, 0.52, 0.12), V(x, 0.6, 0.16), V(x, 0.64, 0.1)], 0.012, IRON, 8, 4))
  }
  return fuse(p, { jitter: 0.07, seed: 300 + seed })
}

export function ParkBench({ x = 0, y = 0, z = 0, r = 0, w = 1.8, tilt = 0.1, seed = 1 }) {
  const geo = useMemo(() => benchGeo(w, tilt, seed), [w, tilt, seed])
  return <mesh geometry={geo} material={mat} position={[x, y, z]} rotation={[0, r, 0]} castShadow receiveShadow />
}

const PLANK = ['#8a7354', '#7c684d', '#927b5b', '#84704f']

export function picnicGeo(seed = 1) {
  const p = []
  // top: five planks, one sprung a little
  for (let i = 0; i < 5; i++) p.push(at(box(2.0, 0.045, 0.15, PLANK[(i + seed) % 4]), 0, 0.752, -0.32 + i * 0.16, i === (seed % 5) ? [0.03, 0.012, 0] : undefined))
  // seats: two planks each side
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) p.push(at(box(2.0, 0.045, 0.14, PLANK[(i + seed + 2) % 4]), 0, 0.452, s * (0.62 + i * 0.15)))
  // A-frames: crossed legs, a seat bearer, a cleat under the top
  for (const x of [-0.72, 0.72]) {
    for (const s of [-1, 1]) {
      const a = V(x, 0.73, s * 0.26)
      const b = V(x, 0, s * 0.74)
      const len = a.distanceTo(b)
      const ang = Math.atan2(b.z - a.z, a.y - b.y)
      p.push(at(box(0.05, len, 0.11, '#75614a'), x, 0.365, s * 0.5, [ang, 0, 0]))
    }
    p.push(at(box(0.05, 0.1, 1.62, '#6d5a44'), x + 0.05, 0.38, 0))
    p.push(at(box(0.05, 0.08, 0.76, '#6d5a44'), x + 0.05, 0.69, 0))
    // bolts
    for (const s of [-1, 1]) p.push(at(box(0.012, 0.03, 0.03, '#3b3f40'), x + 0.08, 0.38, s * 0.52))
  }
  // long diagonal braces from the seat bearers up to the middle of the top
  for (const sx of [-1, 1]) {
    const a = V(sx * 0.66, 0.38, 0)
    const b = V(sx * 0.12, 0.72, 0)
    p.push(rod(a, b, 0.03, 0.03, '#6d5a44', 4))
  }
  return fuse(p, { jitter: 0.08, seed: 320 + seed })
}

export function PicnicTable({ x, z, r, seed = 1, y = 0 }) {
  const geo = useMemo(() => picnicGeo(seed), [seed])
  return <mesh geometry={geo} material={mat} position={[x, y, z]} rotation={[0, r, 0]} castShadow receiveShadow />
}

// A plastic lawn flamingo: a simple one-piece blow-moulded toy on two wire legs, sun-faded after
// twenty years outside (user 12-07: keep it simple, close to the first version, and faded).
// Head towards -x, feet at the origin. `faded` is the even paler, chalkier one.
export function flamingoGeo(faded = false) {
  const body = faded ? '#f3dcd6' : '#efc0c0'
  const p = []
  // two wire legs
  p.push(rod(V(0.0, 0.7, 0.015), V(-0.01, -0.08, 0.02), 0.007, 0.007, '#4a4a48', 3))
  p.push(rod(V(0.04, 0.7, -0.015), V(0.06, -0.08, -0.02), 0.007, 0.007, '#4a4a48', 3))
  // body: a teardrop, blunt at the breast, pointed at the tail
  p.push(xform(ball(1, body, 1), { scale: [0.26, 0.15, 0.12], pos: [0, 0.8, 0] }))
  p.push(rod(V(0.12, 0.8, 0), V(0.42, 0.84, 0), 0.1, 0.012, body, 6))
  // a thin S neck, a small head, a bill with a dark tip
  p.push(taperPipe([V(-0.2, 0.84, 0), V(-0.33, 0.96, 0), V(-0.3, 1.1, 0), V(-0.2, 1.19, 0), V(-0.21, 1.3, 0)], 0.034, 0.024, body, 10, 5))
  p.push(xform(ball(0.045, body, 0), { pos: [-0.23, 1.33, 0] }))
  p.push(rod(V(-0.26, 1.33, 0), V(-0.34, 1.27, 0), 0.024, 0.008, faded ? '#8a8482' : '#5e5a5a', 4))
  // small: about knee high (user 12-07, after the reference photo)
  return xform(fuse(p, { jitter: 0.02, seed: faded ? 341 : 340 }), { scale: 0.55 })
}

let FL = null
export function Flamingo({ position, rotation = 0, tipped = false, faded = false }) {
  const geo = useMemo(() => {
    if (!FL) FL = [flamingoGeo(false), flamingoGeo(true)]
    return FL[faded ? 1 : 0]
  }, [faded])
  return (
    // tipped: turned to its heading first, then laid over on its side about its own long axis, so the
    // whole bird rests on the ground whichever way it points (it used to tip about the world x axis:
    // tail or head went into the ground, Shuyang 12-14)
    <group position={[position[0], position[1] + (tipped ? 0.022 : 0), position[2]]} rotation={[0, rotation, 0]}>
      <mesh geometry={geo} material={gloss} rotation={[tipped ? Math.PI / 2 - 0.12 : 0, 0, 0]} castShadow />
    </group>
  )
}
