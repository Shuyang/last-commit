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

// A plastic lawn flamingo on two wire legs. Head towards -x, feet at the origin.
export function flamingoGeo(faded = false) {
  const body = faded ? '#eebfc0' : '#ea7f9c'
  const wing = faded ? '#e0a3a8' : '#d2587c'
  const pale = faded ? '#f5dcd6' : '#f6b3c0'
  const p = []
  // wire legs, pushed into the lawn
  p.push(rod(V(0.0, 0.72, 0.02), V(-0.01, -0.05, 0.03), 0.008, 0.008, '#3a3d3e', 4))
  p.push(rod(V(0.05, 0.72, -0.02), V(0.07, -0.05, -0.03), 0.008, 0.008, '#3a3d3e', 4))
  // body: a fat teardrop, breast forward, tail lifting at the back
  p.push(xform(ball(1, body, 2), { scale: [0.27, 0.165, 0.125], rot: [0, 0, -0.12], pos: [0, 0.8, 0] }))
  p.push(xform(ball(1, body, 1), { scale: [0.16, 0.11, 0.1], rot: [0, 0, 0.5], pos: [-0.17, 0.86, 0] }))
  p.push(rod(V(0.16, 0.8, 0), V(0.4, 0.9, 0), 0.085, 0.012, body, 6))
  // wings: a darker shield on each flank with three feather tips
  for (const s of [-1, 1]) {
    p.push(xform(ball(1, wing, 1), { scale: [0.2, 0.1, 0.025], rot: [0, 0, 0.1], pos: [0.04, 0.83, s * 0.118] }))
    for (let i = 0; i < 3; i++) p.push(rod(V(0.14 + i * 0.03, 0.84 - i * 0.035, s * 0.115), V(0.34 - i * 0.03, 0.88 - i * 0.05, s * 0.07), 0.03, 0.006, i % 2 ? wing : pale, 4))
  }
  // neck: an S from the breast up to the head
  p.push(taperPipe([V(-0.2, 0.86, 0), V(-0.37, 0.98, 0), V(-0.36, 1.12, 0), V(-0.24, 1.2, 0), V(-0.19, 1.31, 0), V(-0.26, 1.4, 0)], 0.052, 0.03, body, 18, 6))
  // head, bill (pale base, black hooked tip), eye
  p.push(xform(ball(0.052, body, 1), { scale: [1.15, 0.95, 0.9], pos: [-0.28, 1.405, 0] }))
  p.push(rod(V(-0.31, 1.4, 0), V(-0.39, 1.365, 0), 0.034, 0.027, '#f1e4cc', 6))
  p.push(rod(V(-0.385, 1.37, 0), V(-0.415, 1.285, 0), 0.027, 0.006, '#232526', 6))
  for (const s of [-1, 1]) {
    p.push(xform(ball(0.012, '#f3d86a', 0), { pos: [-0.3, 1.42, s * 0.042] }))
    p.push(xform(ball(0.006, '#1b1c1d', 0), { pos: [-0.303, 1.421, s * 0.052] }))
  }
  return fuse(p, { jitter: 0.04, seed: faded ? 341 : 340 })
}

let FL = null
export function Flamingo({ position, rotation = 0, tipped = false, faded = false }) {
  const geo = useMemo(() => {
    if (!FL) FL = [flamingoGeo(false), flamingoGeo(true)]
    return FL[faded ? 1 : 0]
  }, [faded])
  return (
    <group position={position} rotation={tipped ? [Math.PI / 2 - 0.12, rotation, 0] : [0, rotation, 0]}>
      <mesh geometry={geo} material={gloss} position={[0, tipped ? 0.12 : 0, 0]} castShadow />
    </group>
  )
}
