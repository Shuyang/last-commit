import { useMemo } from 'react'
import * as THREE from 'three'
import { box, fuse, paint, pipe, rod, V, xform } from './fableGeo.js'
import { LAMPS } from './layout.js'
import { heightAt } from './terrain.js'
import { mulberry32 } from './random.js'

// Remakes of the last first-prototype props outdoors (12-09): the lamp posts, the south gate
// (turnstiles, fence, guard booth), the server rack by the north walk, the monitors in the grass
// and the moving boxes by B22. Same places and sizes as before, so colliders, terrain flats and
// everything stuck on them (AP boxes, the note ledge, the RV graffiti, name plates) still fit.
// One merged vertex-colour mesh each, flat poster colours, never pure black.

const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.08, flatShading: true })
const bx = (w, h, d, c, x, y, z, rot) => xform(box(w, h, d, c), { rot, pos: [x, y, z] })
const cy = (r, h, c, x, y, z, seg = 10, r2 = r, rot) => xform(paint(new THREE.CylinderGeometry(r2, r, h, seg), c), { rot, pos: [x, y, z] })
const quad = (w, d, c, x, y, z, ry = 0) => xform(paint(new THREE.PlaneGeometry(w, d), c), { rot: [-Math.PI / 2, 0, ry], pos: [x, y, z] })
// move a list of parts as one piece
const put = (out, parts, pos, rot) => { for (const g of parts) out.push(xform(g, { rot, pos })) }

const C = {
  pole: '#3d5a56', // campus green-grey paint
  poleDark: '#2c4441',
  hood: '#34504c',
  lens: '#eadfc2',
  rust: '#9a5f3a',
  rustDark: '#6e4a33',
  concrete: '#b3ad9e',
  concreteDark: '#8f8a7d',
  steel: '#c5c8c4',
  steelDark: '#8d9391',
  cream: '#e6dfcc',
  creamDark: '#cfc6b0',
  teal: '#3f6f73',
  tealDeep: '#274b50',
  glass: '#33505a',
  card: '#c09a62',
  cardDark: '#a07f4e',
  tape: '#d8c69a',
  case: '#62777c',
  caseDark: '#485c61',
  unit: '#9aa3a6',
  unitPale: '#c2c7c4',
  screen: '#22363c',
  g4: ['#3d7fc0', '#d2523c', '#e8b030', '#4f9a5a'],
}

// ---- lamp post ------------------------------------------------------------------------
// A 4.4 m pedestrian lamp: concrete footing, bolted base, tapered pole with a collar, a wide
// shallow hood over a pale lens. Dead since 2035; rust runs down from the collar and the hood.
function lampParts(seed = 1) {
  const p = []
  p.push(cy(0.2, 0.14, C.concrete, 0, 0.07, 0, 10, 0.18))
  p.push(cy(0.13, 0.05, C.poleDark, 0, 0.165, 0, 8))
  for (let i = 0; i < 4; i++) p.push(cy(0.016, 0.03, C.rust, Math.cos(i * 1.57 + 0.78) * 0.105, 0.2, Math.sin(i * 1.57 + 0.78) * 0.105, 5))
  p.push(cy(0.085, 0.5, C.poleDark, 0, 0.44, 0, 8, 0.07)) // flared foot
  p.push(cy(0.07, 3.5, C.pole, 0, 2.44, 0, 8, 0.045))
  p.push(cy(0.075, 0.05, C.poleDark, 0, 0.72, 0, 8))
  p.push(cy(0.06, 0.06, C.poleDark, 0, 3.2 - 0.6, 0, 8))
  // neck, yoke and hood
  p.push(cy(0.045, 0.16, C.poleDark, 0, 4.27, 0, 8, 0.06))
  p.push(cy(0.36, 0.1, C.hood, 0, 4.42, 0, 12, 0.2))
  p.push(cy(0.37, 0.035, C.poleDark, 0, 4.355, 0, 12))
  p.push(cy(0.2, 0.05, C.hood, 0, 4.49, 0, 10, 0.08))
  p.push(cy(0.025, 0.07, C.poleDark, 0, 4.55, 0, 6, 0.012))
  p.push(cy(0.2, 0.09, C.lens, 0, 4.3, 0, 10, 0.3)) // the bowl of the lens under the hood
  // rust runs
  const rnd = mulberry32(seed * 131)
  for (let i = 0; i < 3; i++) {
    const a = rnd() * 6.28
    const y = 1.2 + rnd() * 2.2
    const r = 0.07 - (y - 0.69) * 0.0071 + 0.002
    p.push(bx(0.02, 0.3 + rnd() * 0.5, 0.006, C.rust, Math.sin(a) * r, y, Math.cos(a) * r, [0, a, 0]))
  }
  return p
}
export function LampPosts() {
  const geo = useMemo(() => {
    const out = []
    LAMPS.forEach((l, i) => put(out, lampParts(i + 1), [l.x, heightAt(l.x, l.z), l.z], [l.tilt * 0.4, 0, l.tilt]))
    return fuse(out, { jitter: 0.05, seed: 3 })
  }, [])
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />
}

// The lamp that fell across the B22 path (the fuse donor in chapter 2): same lamp, lying along +z
// from its torn-up footing, the hood dented, the lens beside it. Local to FALLEN_LAMP.
export function FallenLampBody() {
  const geo = useMemo(() => {
    const out = []
    // lying: the pole's +y becomes +z
    put(out, lampParts(9).slice(1), [0, 0.03, -0.2], [Math.PI / 2, 0, 0.04])
    // the footing it tore out of, tipped, with a clod of soil
    out.push(cy(0.2, 0.16, C.concrete, -0.05, 0.06, -0.32, 10, 0.18, [0.5, 0, 0.2]))
    out.push(xform(paint(new THREE.IcosahedronGeometry(0.2, 0), C.rustDark), { scale: [1.2, 0.4, 1], pos: [-0.1, 0.02, -0.5] }))
    // a shard of the lens
    out.push(quad(0.22, 0.14, C.lens, 0.35, 0.012, 4.2, 0.6))
    return fuse(out, { jitter: 0.05, seed: 9 })
  }, [])
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />
}

// ---- the south gate ----------------------------------------------------------------------
// Waist-high tripod turnstiles in brushed steel, a picket fence either side, and the guard booth.
function turnstile(x) {
  const p = []
  p.push(bx(0.34, 0.06, 1.0, C.steelDark, 0, 0.03, 0)) // kick plinth
  p.push(bx(0.28, 0.86, 0.92, C.steel, 0, 0.49, 0))
  p.push(bx(0.3, 0.05, 0.96, C.steelDark, 0, 0.945, 0)) // lid
  p.push(bx(0.3, 0.012, 0.3, C.tealDeep, 0, 0.976, 0.3, [0.0, 0, 0])) // reader pad, on the side you walk in from
  p.push(cy(0.05, 0.004, C.lens, 0, 0.984, 0.3, 10))
  p.push(bx(0.006, 0.5, 0.7, C.steelDark, 0.143, 0.5, 0)) // inset side panel
  C.g4.forEach((c, i) => p.push(bx(0.008, 0.035, 0.035, c, 0.146, 0.84, -0.09 + i * 0.06)))
  // hub and its three arms: no power, so the top arm has dropped
  p.push(cy(0.075, 0.1, C.steelDark, 0.19, 0.8, 0, 10, 0.06, [0, 0, -Math.PI / 2]))
  p.push(rod(V(0.22, 0.8, 0), V(0.52, 0.42, 0.04), 0.017, 0.017, C.steel, 6))
  p.push(rod(V(0.22, 0.8, 0), V(0.46, 0.62, -0.33), 0.017, 0.017, C.steel, 6))
  p.push(rod(V(0.22, 0.8, 0), V(0.46, 0.62, 0.33), 0.017, 0.017, C.steel, 6))
  // a dead status lamp, grime at the foot
  p.push(bx(0.06, 0.02, 0.1, C.poleDark, 0, 0.98, -0.34))
  p.push(bx(0.285, 0.14, 0.925, C.concreteDark, 0, 0.13, 0))
  return p.map((g) => xform(g, { pos: [x, 0, 0] }))
}
function fenceRun(sx) {
  const p = []
  const rnd = mulberry32(sx > 0 ? 11 : 23)
  // posts every 2 m from 3 to 15, two rails, pickets with pointed tops; a few are bent or gone
  for (let i = 0; i < 7; i++) {
    const x = sx * (3 + i * 2)
    p.push(bx(0.09, 1.38, 0.09, C.poleDark, x, 0.69, 0))
    p.push(xform(paint(new THREE.ConeGeometry(0.075, 0.09, 4), C.poleDark), { rot: [0, Math.PI / 4, 0], pos: [x, 1.425, 0] }))
    p.push(bx(0.16, 0.05, 0.16, C.concrete, x, 0.025, 0))
  }
  for (const y of [0.32, 1.12]) p.push(bx(12, 0.05, 0.04, C.pole, sx * 9, y, 0))
  for (let k = 0; k < 60; k++) {
    const x = sx * (3.1 + k * 0.2)
    if (Math.abs(((Math.abs(x) - 3) % 2)) < 0.06) continue
    const t = rnd()
    if (t < 0.07) continue
    const lean = t < 0.16 ? (rnd() - 0.5) * 0.5 : 0
    p.push(rod(V(x, 0.2, 0), V(x + lean * 0.4, 1.28, lean * 0.3), 0.012, 0.012, t > 0.85 ? C.rust : C.pole, 4))
  }
  return p
}
function boothParts() {
  const p = []
  const W = 2.2
  const H = 2.5
  // plinth, body, corner trims
  p.push(bx(W + 0.16, 0.22, W + 0.16, C.concrete, 0, 0.11, 0))
  p.push(bx(W, H, W, C.cream, 0, H / 2, 0))
  p.push(bx(W + 0.012, 0.7, W + 0.012, C.teal, 0, 0.57, 0)) // painted dado
  p.push(bx(W + 0.02, 0.05, W + 0.02, C.tealDeep, 0, 0.94, 0))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(bx(0.08, H, 0.08, C.creamDark, sx * (W / 2), H / 2, sz * (W / 2)))
  // roof: fascia, overhang, a shallow cap, a dead beacon and an aerial
  p.push(bx(W + 0.5, 0.16, W + 0.5, C.tealDeep, 0, H + 0.08, 0))
  p.push(bx(W + 0.62, 0.05, W + 0.62, C.concreteDark, 0, H + 0.185, 0))
  p.push(bx(W - 0.2, 0.08, W - 0.2, C.concreteDark, 0, H + 0.25, 0))
  p.push(cy(0.07, 0.12, C.rust, 0.6, H + 0.35, -0.5, 8, 0.05))
  p.push(rod(V(-0.7, H + 0.29, 0.6), V(-0.74, H + 1.3, 0.62), 0.012, 0.006, C.steelDark, 4))
  // west face (the walk): the service window, dark glass in a deep frame with a sliding sash
  const fw = -W / 2 - 0.012
  p.push(bx(0.02, 1.0, 1.72, C.creamDark, fw, 1.55, 0))
  p.push(bx(0.024, 0.9, 1.6, C.glass, fw - 0.004, 1.55, 0))
  p.push(bx(0.03, 0.9, 0.05, C.creamDark, fw - 0.006, 1.55, 0.02))
  p.push(bx(0.028, 0.04, 1.6, C.creamDark, fw - 0.006, 1.32, 0))
  // the ledge Ian left the note on, and its two brackets (same place as before)
  p.push(bx(0.32, 0.05, 1.7, C.concrete, -1.25, 1.06, 0))
  for (const z of [-0.6, 0.6]) {
    p.push(bx(0.05, 0.05, 0.05, C.steelDark, -1.14, 0.95, z))
    p.push(rod(V(-1.11, 0.84, z), V(-1.38, 1.035, z), 0.018, 0.018, C.steelDark, 4))
  }
  // north face: a window; east face (the road): the door with a small pane and a step
  p.push(bx(1.3, 1.0, 0.02, C.creamDark, 0, 1.55, -W / 2 - 0.012))
  p.push(bx(1.18, 0.88, 0.024, C.glass, 0, 1.55, -W / 2 - 0.016))
  p.push(bx(0.04, 0.88, 0.03, C.creamDark, 0, 1.55, -W / 2 - 0.02))
  const fe = W / 2 + 0.012
  p.push(bx(0.02, 2.02, 0.92, C.creamDark, fe, 1.23, 0.3))
  p.push(bx(0.024, 1.94, 0.82, C.teal, fe + 0.004, 1.23, 0.3))
  p.push(bx(0.028, 0.5, 0.5, C.glass, fe + 0.006, 1.75, 0.3))
  p.push(bx(0.05, 0.03, 0.12, C.steelDark, fe + 0.03, 1.15, 0.0))
  p.push(bx(0.4, 0.12, 1.0, C.concrete, W / 2 + 0.2, 0.06, 0.3))
  // weather: rust tears under the roof, a downpipe, grime along the foot
  const rnd = mulberry32(5)
  for (let i = 0; i < 7; i++) {
    const z = -1 + rnd() * 2
    p.push(bx(0.006, 0.25 + rnd() * 0.5, 0.03 + rnd() * 0.03, C.rust, fw + 0.008 - 0.012, 2.3 - rnd() * 0.15, z))
  }
  for (let i = 0; i < 5; i++) p.push(bx(0.03 + rnd() * 0.03, 0.25 + rnd() * 0.4, 0.006, C.rust, -0.9 + rnd() * 1.8, 2.3 - rnd() * 0.1, -W / 2 - 0.004))
  p.push(cy(0.035, 2.3, C.creamDark, W / 2 + 0.05, 1.25, -W / 2 + 0.12, 6))
  return p
}
export function GateFable() {
  const geo = useMemo(() => {
    const out = []
    for (const sx of [-1, 1]) out.push(...fenceRun(sx))
    for (const tx of [-1.6, 0, 1.6]) out.push(...turnstile(tx))
    put(out, boothParts(), [4.4, 0, 0.6])
    return fuse(out, { jitter: 0.045, seed: 17 })
  }, [])
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />
}

// ---- left-behind debris ------------------------------------------------------------------
// A cardboard moving box: taped seam, one corner crushed, flaps if open.
function movingBox(w, h, d, { open = false, soft = 0 } = {}) {
  const p = [bx(w, h, d, C.card, 0, h / 2, 0)]
  p.push(bx(w + 0.004, 0.02, d + 0.004, C.cardDark, 0, 0.01, 0)) // damp foot
  if (open) {
    p.push(bx(w, 0.006, d * 0.5, C.card, 0, h + d * 0.17, -d / 2 - d * 0.14, [0.95, 0, 0]))
    p.push(bx(w, 0.006, d * 0.5, C.cardDark, 0, h - 0.03, d / 2 + d * 0.22, [-2.2, 0, 0]))
    p.push(bx(w * 0.5, 0.006, d, C.card, w / 2 + w * 0.18, h + 0.04, 0, [0, 0, 0.6]))
    p.push(bx(w - 0.02, 0.01, d - 0.02, '#5a4630', 0, h - 0.05, 0))
  } else {
    p.push(bx(0.07, 0.006, d + 0.006, C.tape, 0, h + 0.002, 0))
    p.push(bx(0.07, h * 0.3, 0.006, C.tape, 0, h * 0.86, d / 2 + 0.002))
    p.push(bx(0.07, h * 0.3, 0.006, C.tape, 0, h * 0.86, -d / 2 - 0.002))
    p.push(bx(w * 0.4, h * 0.3, 0.005, '#e6dfcc', w * 0.15, h * 0.5, d / 2 + 0.002)) // label
  }
  if (soft) p.push(bx(w * 0.5, h * 0.5, d * 0.5, C.cardDark, w * 0.27, h * 0.78, d * 0.27, [0.2, 0.3, soft]))
  return p
}
// A flat monitor that has lain in the grass for years: panel in a bezel, the stand still on it.
function deadMonitor(face) {
  const p = []
  p.push(bx(0.6, 0.36, 0.035, C.caseDark, 0, 0, 0))
  p.push(bx(0.55, 0.31, 0.006, C.screen, 0, 0.005, 0.019))
  p.push(bx(0.26, 0.2, 0.03, C.case, 0, 0, -0.03)) // the bulge on the back
  p.push(bx(0.07, 0.24, 0.03, C.steelDark, 0, -0.16, -0.055))
  p.push(bx(0.26, 0.018, 0.18, C.steelDark, 0, -0.29, -0.02))
  // a crack across the glass, moss in one corner
  p.push(bx(0.4, 0.008, 0.002, C.unitPale, 0.05, 0.03, 0.0225, [0, 0, 0.5]))
  p.push(bx(0.2, 0.008, 0.002, C.unitPale, -0.1, -0.06, 0.0225, [0, 0, -0.4]))
  p.push(xform(paint(new THREE.IcosahedronGeometry(0.06, 0), '#6c7a3a'), { scale: [1, 0.6, 0.3], pos: [face ? 0.22 : -0.22, -0.13, face ? 0.02 : -0.02] }))
  return p
}
// The server rack on its side by the north walk (built standing, 0.7 x 2.0 x 1.0, then laid down).
function rackParts() {
  const p = []
  const W = 0.7
  const H = 2.0
  const D = 1.0
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(bx(0.05, H, 0.05, C.caseDark, sx * (W / 2 - 0.025), H / 2, sz * (D / 2 - 0.025)))
  p.push(bx(W, 0.05, D, C.caseDark, 0, 0.025, 0))
  p.push(bx(W, 0.05, D, C.caseDark, 0, H - 0.025, 0))
  p.push(bx(0.02, H - 0.1, D - 0.1, C.case, -W / 2 + 0.01, H / 2, 0)) // one side panel still on
  p.push(bx(W - 0.1, H - 0.1, 0.02, C.case, 0, H / 2, -D / 2 + 0.01)) // the back door
  // what is still racked: servers with vent grilles and handles, a few empty bays
  const rnd = mulberry32(4)
  for (let i = 0; i < 12; i++) {
    const y = 0.14 + i * 0.148
    if (i === 3 || i === 8) continue
    const pulled = i === 6 ? 0.28 : 0
    const c = i % 3 === 0 ? C.unitPale : C.unit
    p.push(bx(W - 0.12, 0.125, D - 0.2, c, 0, y, 0.04 + pulled))
    p.push(bx(W - 0.2, 0.07, 0.008, C.screen, -0.03, y, D / 2 - 0.055 + pulled))
    for (const sx of [-1, 1]) p.push(bx(0.02, 0.08, 0.03, C.steelDark, sx * (W / 2 - 0.09), y, D / 2 - 0.045 + pulled))
    p.push(bx(0.02, 0.02, 0.01, C.g4[Math.floor(rnd() * 4)], W / 2 - 0.13, y + 0.03, D / 2 - 0.05 + pulled))
  }
  // cables hanging out of the back
  for (let i = 0; i < 4; i++) {
    const x = -0.2 + i * 0.13
    p.push(pipe([V(x, 0.5 + i * 0.3, -D / 2 + 0.05), V(x + 0.05, 0.3 + i * 0.25, -D / 2 - 0.2), V(x - 0.1 + i * 0.08, 0.1 + i * 0.3, -D / 2 - 0.45 - i * 0.05)], 0.012, [C.g4[0], C.rust, C.g4[2], C.caseDark][i], 8, 4))
  }
  return p
}
export function Debris() {
  const geo = useMemo(() => {
    const out = []
    const rnd = mulberry32(77)
    // moving boxes dropped at the B22 entrance: a low heap on the paving, clear of the wall
    const spots = [[11.6, -5.2, 0], [12.25, -5.0, 0], [11.9, -5.15, 1], [13.0, -5.3, 0], [13.6, -4.7, 0], [12.9, -4.5, 0], [11.2, -4.4, 0], [13.25, -5.2, 1], [14.3, -5.2, 0]]
    const top = {}
    spots.forEach(([x, z, up], i) => {
      const s = 0.38 + rnd() * 0.22
      const w = s * 1.3
      const y = up ? top[i - 1] || s : 0
      top[i] = s
      put(out, movingBox(w, s, s, { open: i === 4 || i === 6, soft: i % 3 === 1 ? 0.3 : 0 }), [x, heightAt(x, z) + y, z], [0, rnd() * 3, i === 5 ? 0.12 : 0])
    })
    // monitors in the long grass west of the plaza: some face down, one propped on its stand
    for (let i = 0; i < 5; i++) {
      const x = -18 + rnd() * 6
      const z = 6 + rnd() * 6
      const y = heightAt(x, z)
      if (i === 2) put(out, deadMonitor(true), [x, y + 0.3, z], [-0.25, rnd() * 3, 0.06])
      else put(out, deadMonitor(i % 2 === 0), [x, y + 0.05 + (i % 2) * 0.03, z], [i % 2 ? -Math.PI / 2 + 0.12 : Math.PI / 2 - 0.1, rnd() * 3, 0])
    }
    // the rack by the north walk, on its side (collider: layout.js)
    put(out, rackParts().map((g) => xform(g, { pos: [0, -1.0, 0] })), [4.2, heightAt(4.2, -19) + 0.35, -19], [0, 0.4, Math.PI / 2])
    // its other side panel, flat in the grass next to it
    out.push(bx(0.9, 0.02, 1.9, C.case, 5.3, heightAt(5.3, -18.1) + 0.03, -18.2, [0, 0.4 + Math.PI / 2 + 0.2, 0.04]))
    return fuse(out, { jitter: 0.05, seed: 77 })
  }, [])
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />
}
