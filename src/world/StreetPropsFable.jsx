import { useMemo } from 'react'
import * as THREE from 'three'
import { box, fuse, paint, rod, V, xform } from './fableGeo.js'
import { LAMPS } from './layout.js'
import { heightAt } from './terrain.js'
import { mulberry32 } from './random.js'

// Remakes of the last first-prototype props outdoors (12-09): the lamp posts, the south gate
// (turnstiles, fence, guard booth), the monitors in the grass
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
// a box whose bottom is a little smaller than its top: a moulded tub drafts inwards so tubs nest
export function draft(w, h, d, c, k = 0.9) {
  const g = box(w, h, d, c)
  const q = g.attributes.position
  for (let i = 0; i < q.count; i++) if (q.getY(i) < 0) q.setXYZ(i, q.getX(i) * k, q.getY(i), q.getZ(i) * k)
  g.computeVertexNormals()
  return g
}
// A plastic moving tote, the kind the movers leave by the hundred (Shuyang 12-13: cartons would
// not have lasted eleven years outdoors; these do): a drafted tub with ribs under a rolled rim,
// a hand hole and a label pocket on each end, and a lid in two interlocking flaps. Sun-chalked.
// `open`: the flaps hang down the sides, rainwater and leaves inside.
const TOTE = [['#8f9a9c', '#737e80'], ['#8fa5b8', '#70869a'], ['#c9b06a', '#a89052'], ['#8f9a9c', '#737e80']]
function movingBox(w, h, d, { open = false, soft = 0, tone = 0 } = {}) {
  const [c, cd] = TOTE[tone % TOTE.length]
  const p = [draft(w - 0.02, h, d - 0.02, c, 0.88).translate(0, h / 2, 0)]
  p.push(bx(w + 0.02, 0.035, d + 0.02, cd, 0, h - 0.03, 0)) // rim
  for (const sz of [-1, 1]) for (let i = -2; i <= 2; i++) p.push(bx(0.02, h * 0.3, 0.02, cd, i * w * 0.2, h * 0.8, sz * (d / 2 - 0.012)))
  for (const sx of [-1, 1]) {
    p.push(bx(0.012, 0.035, d * 0.34, '#3a4244', sx * (w / 2 - 0.012), h * 0.78, 0)) // hand hole
    p.push(bx(0.008, h * 0.2, d * 0.4, '#e6dfcc', sx * (w / 2 - 0.022), h * 0.45, 0, [0, 0, sx * 0.05])) // label pocket
    for (const z of [-d * 0.36, d * 0.36]) p.push(bx(0.02, h * 0.62, 0.02, cd, sx * (w / 2 - 0.02), h * 0.5, z, [0, 0, sx * 0.05]))
  }
  if (open) {
    for (const sz of [-1, 1]) p.push(bx(w - 0.03, 0.014, d * 0.5, cd, 0, h - d * 0.24, sz * (d / 2 + 0.03), [sz * 1.45, 0, 0]))
    p.push(bx(w - 0.07, 0.006, d - 0.07, '#4a5648', 0, h * 0.42, 0)) // standing water
    for (let i = 0; i < 4; i++) p.push(quad(0.07, 0.04, i % 2 ? '#b98a3a' : C.rust, (i - 1.5) * w * 0.16, h * 0.425, ((i * 37) % 10 - 5) * d * 0.05, i * 1.3))
  } else {
    // the two lid flaps, their fingers meshed along the middle
    for (const sz of [-1, 1]) p.push(bx(w + 0.01, 0.022, d * 0.5 - 0.004, c, 0, h + 0.008, sz * d * 0.25, [sz * 0.03, 0, 0]))
    for (let i = -3; i <= 3; i++) p.push(bx(w * 0.09, 0.012, 0.06, i % 2 ? cd : c, i * w * 0.13, h + 0.024, 0))
  }
  if (soft) p.push(xform(paint(new THREE.IcosahedronGeometry(0.07, 0), '#6c7a3a'), { scale: [1.6, 0.3, 1], pos: [w * 0.2, h + 0.03, d * 0.2] })) // moss on the lid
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
// A flat patch seen from both sides (canvas, leaves): three or four corners, one colour.
function sheet(pts, color) {
  const idx = pts.length === 3 ? [0, 1, 2, 2, 1, 0] : [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0]
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(idx.flatMap((i) => [pts[i].x, pts[i].y, pts[i].z]), 3))
  g.computeVertexNormals()
  return paint(g, color)
}

// ---- the patio set outside Fe's Kitchen ----------------------------------------------------
// One of the cafeteria's terrace tables, left where it stood beside the B22 entrance: a round
// steel bistro table on a cast foot, its parasol snapped off above the table top and lying on
// its side with half the canvas gone, one chair still pulled out, one on its back.
// Local space: table centre at the origin on the ground, the parasol fell towards +x.
export const PATIO = { x: 5.0, z: -20.3, yaw: 1.0 }
const P = {
  paint: '#4d7f80', // terrace teal, chalky now
  paintPale: '#7fa3a0',
  top: '#d9d2bd',
  canvasA: '#cf8656', // faded terracotta stripe
  canvasADark: '#a9683f',
  canvasB: '#e9dfc4',
  canvasBDark: '#c9bd9c',
  leaf: '#b98a3a',
  moss: '#6c7a3a',
  cup: '#ede6d2',
}
function bistroChair() {
  const p = []
  const leg = (x, z, top) => rod(V(x * 1.15, 0, z * 1.15), V(x, top, z), 0.013, 0.013, C.steelDark, 5)
  p.push(leg(-0.17, 0.17, 0.45), leg(0.17, 0.17, 0.45))
  // back legs run on up into the back frame, leaning a little
  for (const sx of [-1, 1]) {
    p.push(leg(sx * 0.17, -0.17, 0.45))
    p.push(rod(V(sx * 0.17, 0.45, -0.17), V(sx * 0.165, 0.88, -0.23), 0.013, 0.013, C.steelDark, 5))
  }
  p.push(rod(V(-0.165, 0.88, -0.23), V(0.165, 0.88, -0.23), 0.014, 0.014, C.steelDark, 5))
  // seat and back: painted steel slats, two gone from the seat, rust where the paint lifted
  for (let i = 0; i < 6; i++) {
    if (i === 4) continue
    p.push(bx(0.05, 0.012, 0.38, i === 1 ? C.rust : i % 2 ? P.paintPale : P.paint, -0.1625 + i * 0.065, 0.456, 0))
  }
  p.push(bx(0.38, 0.02, 0.02, C.steelDark, 0, 0.445, 0.18), bx(0.38, 0.02, 0.02, C.steelDark, 0, 0.445, -0.18))
  for (let i = 0; i < 3; i++) p.push(bx(0.31, 0.055, 0.01, i === 2 ? P.paintPale : P.paint, 0, 0.6 + i * 0.095, -0.192 - i * 0.013, [-0.14, 0, 0]))
  p.push(bx(0.1, 0.05, 0.004, C.rust, 0.06, 0.6, -0.185, [-0.14, 0, 0]))
  return p
}
function patioParts() {
  const p = []
  const rnd = mulberry32(22)
  // the table: cast foot, column, round top with a rolled rim and the parasol hole
  p.push(cy(0.27, 0.03, C.poleDark, 0, 0.015, 0, 12, 0.25))
  p.push(cy(0.1, 0.07, C.poleDark, 0, 0.06, 0, 10, 0.045))
  p.push(cy(0.032, 0.64, P.paint, 0, 0.4, 0, 8))
  p.push(cy(0.09, 0.03, C.poleDark, 0, 0.7, 0, 8, 0.16))
  p.push(cy(0.45, 0.022, P.top, 0, 0.731, 0, 18))
  p.push(cy(0.46, 0.03, P.paint, 0, 0.722, 0, 18, 0.455))
  p.push(cy(0.05, 0.006, C.poleDark, 0, 0.744, 0, 8))
  // rust blooms and a ring where a cup stood for years; dead leaves, a pad of moss, the cup itself on its side
  for (let i = 0; i < 6; i++) {
    const a = rnd() * 6.28
    const r = 0.12 + rnd() * 0.26
    p.push(xform(paint(new THREE.CircleGeometry(0.03 + rnd() * 0.05, 6), i % 2 ? C.rust : C.rustDark), { rot: [-Math.PI / 2, 0, rnd() * 3], pos: [Math.cos(a) * r, 0.7435 + i * 0.0003, Math.sin(a) * r] }))
  }
  p.push(xform(paint(new THREE.RingGeometry(0.035, 0.045, 10), C.rustDark), { rot: [-Math.PI / 2, 0, 0], pos: [-0.2, 0.7445, 0.18] }))
  p.push(xform(paint(new THREE.IcosahedronGeometry(0.07, 0), P.moss), { scale: [1.3, 0.25, 1], pos: [0.2, 0.745, -0.3] }))
  p.push(cy(0.036, 0.085, P.cup, -0.05, 0.78, -0.27, 8, 0.03, [Math.PI / 2, 0.5, 0]))
  for (let i = 0; i < 5; i++) {
    const a = rnd() * 6.28
    const r = 0.1 + rnd() * 0.3
    p.push(quad(0.07, 0.035, i % 2 ? P.leaf : C.rust, Math.cos(a) * r, 0.747, Math.sin(a) * r, rnd() * 3))
  }
  // the stub of the parasol pole still in its hole, splintered where it snapped
  p.push(cy(0.021, 0.42, C.steel, 0, 0.95, 0, 7))
  p.push(xform(paint(new THREE.ConeGeometry(0.022, 0.09, 4), C.steelDark), { rot: [0, 0, 0.5], pos: [-0.012, 1.19, 0] }))

  // the parasol on its side: axis u from the broken end up to the crown; eight ribs open behind it
  const u = V(0.93, 0.33, 0.16).normalize()
  const e1 = V(0, 1, 0).addScaledVector(u, -u.y).normalize() // "up" across the canopy
  const e2 = new THREE.Vector3().crossVectors(u, e1)
  const R = 1.12
  const DROP = 0.4
  const N = 8
  const dir = (i) => e1.clone().multiplyScalar(Math.cos((i / N) * 6.2832 + 0.25)).addScaledVector(e2, Math.sin((i / N) * 6.2832 + 0.25))
  // bent ribs: the two it landed on folded under, one sprung outwards
  const bend = { 3: [0.78, 0.22], 4: [0.7, 0.3], 5: [0.85, 0.12], 7: [1.05, -0.2] }
  let tips = Array.from({ length: N }, (_, i) => {
    const [k, back] = bend[i] || [1, 0]
    return dir(i).multiplyScalar(R * k).addScaledVector(u, -DROP - back)
  })
  const low = Math.min(...tips.map((t) => t.y))
  const hub = V(0, 0, 0).addScaledVector(u, 0) // set below
  hub.set(1.42, -low + 0.015, 0.25)
  tips = tips.map((t) => t.add(hub))
  const end = hub.clone().addScaledVector(u, -1.12) // the snapped end, resting on the rim of the table
  p.push(rod(end, hub, 0.021, 0.021, C.steel, 7))
  p.push(rod(hub.clone().addScaledVector(u, -0.03), hub.clone().addScaledVector(u, 0.09), 0.045, 0.018, P.canvasADark, 8)) // crown cap
  const runner = hub.clone().addScaledVector(u, -0.52)
  p.push(rod(runner.clone().addScaledVector(u, -0.05), runner.clone().addScaledVector(u, 0.05), 0.034, 0.034, C.steelDark, 7))
  tips.forEach((t, i) => {
    p.push(rod(hub, t, 0.009, 0.007, i % 3 ? C.steelDark : C.rust, 4))
    const mid = hub.clone().lerp(t, 0.5)
    p.push(rod(runner, mid, 0.006, 0.006, C.steelDark, 4))
  })
  // canvas: wide stripes, sun-faded. Panels 0-2 and 7 still stretched, 3 a hanging rag, 6 torn to
  // a strip along its rib; 4 and 5 are gone and leave the bare ribs
  const panel = (i, k0 = 0, k1 = 1, sag = 0.05) => {
    const a = tips[i]
    const b = tips[(i + 1) % N]
    const c = i % 2 ? P.canvasB : P.canvasA
    const cd = i % 2 ? P.canvasBDark : P.canvasADark
    const A0 = hub.clone().lerp(a, k0)
    const B0 = hub.clone().lerp(b, k0)
    const A1 = hub.clone().lerp(a, k1 * 0.86)
    const B1 = hub.clone().lerp(b, k1 * 0.86)
    const A2 = hub.clone().lerp(a, k1)
    const B2 = hub.clone().lerp(b, k1)
    // the cloth bellies in a little between its ribs
    const belly = (m) => m.addScaledVector(u, -sag)
    const M1 = belly(A1.clone().lerp(B1, 0.5))
    const M2 = belly(A2.clone().lerp(B2, 0.5))
    if (k0 === 0) p.push(sheet([hub, A1, M1], c), sheet([hub, M1, B1], c))
    else p.push(sheet([A0, A1, M1, B0], c), sheet([B0, M1, B1], c))
    p.push(sheet([A1, A2, M2, M1], cd), sheet([M1, M2, B2, B1], cd)) // the darker band at the hem
    // scalloped valance
    const down = u.clone().multiplyScalar(-0.09)
    p.push(sheet([A2, A2.clone().lerp(M2, 0.5).add(down), M2], c), sheet([M2, M2.clone().lerp(B2, 0.5).add(down), B2], c))
  }
  panel(0); panel(1); panel(2, 0, 1, 0.08); panel(7, 0, 1, 0.02)
  // 6: a strip still laced to rib 7
  {
    const a = tips[7]
    const b = tips[6]
    const q = (k, t) => hub.clone().lerp(a, k).lerp(hub.clone().lerp(b, k), t)
    p.push(sheet([hub, q(0.55, 0), q(0.5, 0.45)], P.canvasA), sheet([q(0.55, 0), q(1, 0), q(0.9, 0.22), q(0.5, 0.45)], P.canvasA))
  }
  // 3: torn off its ribs, hanging from the crown onto the paving
  {
    const g1 = V(hub.x - 0.25, 0.45, hub.z + 0.42)
    const g2 = V(hub.x - 0.5, 0.02, hub.z + 0.75)
    const g3 = V(hub.x + 0.1, 0.02, hub.z + 0.95)
    const g4 = V(hub.x + 0.12, 0.5, hub.z + 0.5)
    p.push(sheet([hub, g1, g4], P.canvasB), sheet([g1, g2, g3, g4], P.canvasBDark))
  }
  // a scrap of the missing canvas on the ground, and leaves blown in under the canopy
  p.push(sheet([V(0.5, 0.02, 0.95), V(0.95, 0.02, 1.1), V(0.85, 0.07, 1.4), V(0.45, 0.02, 1.25)], P.canvasA))
  for (let i = 0; i < 7; i++) p.push(quad(0.08, 0.04, i % 2 ? P.leaf : C.rust, 0.9 + rnd() * 0.9, 0.02, -0.3 + rnd() * 0.9, rnd() * 3))

  // chairs: one still pulled out from the table, one on its back
  put(p, bistroChair(), [-0.72, 0, 0.3], [0, 1.9, 0])
  put(p, bistroChair(), [0.25, 0.2, -1.05], [-Math.PI / 2 - 0.08, 0.5, 0])
  return p
}
export function Debris() {
  const geo = useMemo(() => {
    const out = []
    const rnd = mulberry32(77)
    // moving totes dropped by B22: a low heap on the paving, clear of the wall
    const spots = [[11.6, -5.2, 0], [12.25, -5.0, 0], [11.9, -5.15, 1], [13.0, -5.3, 0], [13.6, -4.7, 0], [12.9, -4.5, 0], [11.2, -4.4, 0], [13.25, -5.2, 1], [14.3, -5.2, 0]]
    const top = {}
    spots.forEach(([x, z, up], i) => {
      const s = 0.38 + rnd() * 0.22
      const w = s * 1.3
      const y = up ? top[i - 1] || s : 0
      top[i] = s
      put(out, movingBox(w, s, s, { open: i === 4 || i === 6, soft: i % 3 === 1 ? 0.3 : 0, tone: i }), [x, heightAt(x, z) + y + (up ? 0.03 : 0), z], [0, rnd() * 3, i === 5 ? 0.12 : 0])
    })
    // monitors in the long grass west of the plaza: some face down, one propped on its stand
    for (let i = 0; i < 5; i++) {
      const x = -18 + rnd() * 6
      const z = 6 + rnd() * 6
      const y = heightAt(x, z)
      if (i === 2) put(out, deadMonitor(true), [x, y + 0.3, z], [-0.25, rnd() * 3, 0.06])
      else put(out, deadMonitor(i % 2 === 0), [x, y + 0.05 + (i % 2) * 0.03, z], [i % 2 ? -Math.PI / 2 + 0.12 : Math.PI / 2 - 0.1, rnd() * 3, 0])
    }
    return fuse(out, { jitter: 0.05, seed: 77 })
  }, [])
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />
}

export function PatioSet() {
  const geo = useMemo(() => fuse(patioParts(), { jitter: 0.03, seed: 22 }), [])
  return <mesh geometry={geo} material={mat} position={[PATIO.x, heightAt(PATIO.x, PATIO.z), PATIO.z]} rotation={[0, PATIO.yaw, 0]} castShadow receiveShadow />
}
