import { useMemo } from 'react'
import * as THREE from 'three'
import { B23_F1, B23_SLIDE, ROOMS } from './layout.js'
import { fuse, paint, pipe, rod, V, xform } from './fableGeo.js'
import { bl, bx, ceil, cy, Decor, leaves, plant, quad, receptionDesk, ROOM_P as P } from './RoomsFable.jsx'
import { Decal } from './PosterArt.jsx'

// B23's ground floor (12-14, Shuyang: "把 lobby 改成到 23 一楼，走楼梯上去，还可以加一个下来的滑梯").
// The lobby sits right under the 2F office: you come in by the front door on the south side, the front
// desk is on your left, the stair up runs along the east wall on your right, and at the back the slide
// comes down out of the ceiling.
//
// Coordinates: B23LobbyDecor is lobby-local (y 0 = the lobby floor, x/z shared with the office above);
// B23Slide and its well are office-local (y 0 = the 2F floor, the lobby floor is B23_F1.y below).

// where the front desk stands: receptionDesk() is drawn round (-1, 0), this moves it
export const B23_DESK = { dx: -3.4, dz: 1.3 }

function buildLobby(s, g) {
  const { w, d, h } = ROOMS.b23f1
  const X = w / 2
  const Z = d / 2
  // terrazzo: a pale field, a grid of brass strips and the four company dots inlaid inside the door
  s.push(quad(w - 1.2, d - 1.2, P.sand, 0, 0.004, 0))
  for (let i = -4; i <= 4; i++) s.push(quad(0.04, d - 1.2, P.grey, i * 2, 0.008, 0))
  for (let j = -2; j <= 2; j++) s.push(quad(w - 1.2, 0.04, P.grey, 0, 0.008, j * 2))
  ;[P.blue, P.rust, P.ochre, P.leaf].forEach((c, i) => {
    s.push(xform(paint(new THREE.CircleGeometry(0.5, 20), c), { rot: [-Math.PI / 2, 0, 0], pos: [-1.8 + i * 1.2, 0.012, 3.3] }))
  })
  // door mat, daylight lying on the floor inside the glass
  s.push(quad(2.2, 1.3, P.tealDeep, 0, 0.014, Z - 0.9))
  for (const x of [-1.5, 0, 1.5]) g.push(xform(paint(new THREE.PlaneGeometry(1.1, 2.6), '#e9d2a2'), { rot: [-Math.PI / 2, 0, 0.1], pos: [x + 0.25, 0.016, Z - 2.0] }))

  // the front (south): a glass bay round the doors, white steel grid, solid wall either side
  for (const x of [-2.5, -1.75, 1.75, 2.5]) s.push(bx(0.12, h - 0.1, 0.14, P.steel, x, h / 2, Z - 0.1))
  for (const y of [0.1, 2.3, h - 0.12]) s.push(bx(5.1, 0.12, 0.12, P.steel, 0, y, Z - 0.1))
  for (const x of [-0.95, 0.95]) s.push(bx(0.14, 2.3, 0.2, P.greyPale, x, 1.15, Z - 0.12))
  s.push(bx(0.05, 2.2, 0.08, P.greyPale, 0, 1.15, Z - 0.1))
  for (const x of [-0.45, 0.45]) s.push(bx(0.8, 0.06, 0.06, P.greyDark, x, 1.05, Z - 0.2)) // push bars
  for (const sx of [-1, 1]) s.push(bx(X - 2.56, h, 0.1, P.cream, sx * (X + 2.56) / 2, h / 2, Z - 0.05))

  // base boards, a coloured band behind the desk, the ceiling's beams and light panels (most are dead)
  s.push(bx(0.06, 0.16, d, P.greyDark, -X + 0.04, 0.08, 0))
  s.push(bx(0.06, 0.16, 7.6, P.greyDark, X - 0.04, 0.08, -2.2))
  s.push(bx(w - 6, 0.16, 0.06, P.greyDark, 3, 0.08, -Z + 0.04))
  s.push(bx(0.04, h, 4.6, P.tealDeep, -X + 0.03, h / 2, B23_DESK.dz))
  for (const x of [-3, 0, 3, 6]) s.push(bx(0.2, 0.22, d, P.steel, x, h - 0.11, 0))
  for (const [x, z, on] of [[-4.5, 3, 0], [-1.5, 3, 1], [1.5, 3, 0], [4.5, 3, 0], [-4.5, -1, 1], [-1.5, -1, 0], [1.5, -1, 0], [4.5, -1, 1], [1.5, -4.6, 0], [4.5, -4.6, 0]]) {
    s.push(bx(1.3, 0.04, 0.7, P.greyPale, x, h - 0.03, z))
    ;(on ? g : s).push(bx(1.2, 0.01, 0.6, on ? '#ffeccb' : P.grey, x, h - 0.055, z))
  }

  // front desk on the left as you come in, with its stanchions
  {
    const parts = []
    receptionDesk(parts)
    for (const [x, z] of [[0.6, -1.6], [0.6, 1.6]]) {
      parts.push(cy(0.16, 0.03, P.greyDark, x, 0.015, z, 10))
      parts.push(cy(0.025, 0.95, P.ochre, x, 0.5, z, 6))
      parts.push(bl(0.05, P.ochre, x, 0.99, z))
    }
    parts.push(cy(0.025, 0.95, P.ochre, 0.9, 0.04, 0.2, 6, 0.025, [Math.PI / 2, 0, 0.3]))
    parts.push(rod(V(0.6, 0.9, -1.6), V(0.7, 0.05, -0.4), 0.012, 0.012, P.rust, 4))
    for (const p of parts) s.push(xform(p, { pos: [B23_DESK.dx, 0, B23_DESK.dz] }))
  }

  // waiting corner by the door on the right: two low sofas, a table, magazines
  const sofa = (x, z, ry, c) => {
    const parts = [bx(1.9, 0.36, 0.8, c, 0, 0.3, 0), bx(1.9, 0.5, 0.2, c, 0, 0.62, -0.32), bx(0.2, 0.3, 0.8, c, -0.86, 0.6, 0), bx(0.2, 0.3, 0.8, c, 0.86, 0.6, 0), bx(1.8, 0.1, 0.7, P.charcoal, 0, 0.08, 0)]
    for (const p of parts) s.push(xform(p, { rot: [0, ry, 0], pos: [x, 0, z] }))
  }
  s.push(quad(4.0, 3.0, P.tealPale, 5.0, 0.01, 4.0))
  s.push(quad(3.6, 2.6, P.cream, 5.0, 0.012, 4.0))
  sofa(4.6, 5.3, Math.PI, P.teal)
  sofa(6.9, 3.9, -Math.PI / 2, P.orange)
  s.push(cy(0.5, 0.05, P.woodDark, 4.8, 0.4, 3.8, 14))
  s.push(cy(0.05, 0.4, P.greyDark, 4.8, 0.2, 3.8, 6))
  s.push(bx(0.3, 0.015, 0.4, P.rust, 4.7, 0.435, 3.75, [0, 0.4, 0]))
  s.push(bx(0.3, 0.015, 0.4, P.cream, 4.95, 0.44, 3.9, [0, -0.3, 0]))
  // planters either side of the glass, one still alive
  plant(s, -3.1, 5.3, { h: 1.9, r: 0.36, pot: P.steel })
  plant(s, 3.0, 5.35, { h: 1.6, r: 0.36, pot: P.steel, dry: true })
  plant(s, -8.3, 5.3, { h: 1.3, r: 0.3, pot: P.rust, dry: true })

  // under the stair, where the head room runs out: Julian's mop bucket and a stack of moving totes
  for (const [x, z, n, c] of [[8.5, 1.5, 3, P.blue], [8.45, 2.35, 2, P.blue], [8.5, 0.5, 1, P.greyPale]]) {
    for (let i = 0; i < n; i++) {
      s.push(bx(0.62, 0.3, 0.44, c, x, 0.16 + i * 0.33, z, [0, i * 0.07, 0]))
      s.push(bx(0.66, 0.035, 0.48, P.ochre, x, 0.325 + i * 0.33, z, [0, i * 0.07, 0]))
    }
  }
  s.push(cy(0.17, 0.3, P.ochre, 7.55, 0.15, 0.2, 10, 0.2))
  s.push(rod(V(7.55, 0.05, 0.2), V(7.95, 1.35, 0.05), 0.014, 0.014, P.wood, 5))
  s.push(bx(0.26, 0.05, 0.1, P.greyPale, 7.54, 0.06, 0.2, [0, 0.3, 0]))

  // the mat the slide lands on: faded, scuffed thin in the middle
  const [mx, mz] = B23_SLIDE.mat
  s.push(bx(1.7, 0.05, 1.3, P.tealDeep, mx, 0.03, mz))
  s.push(bx(1.5, 0.052, 1.1, P.tealPale, mx, 0.032, mz))
  s.push(bx(0.7, 0.054, 0.55, '#a9c0b6', mx - 0.25, 0.033, mz, [0, 0.1, 0]))

  // leaves blown in under the door over eleven autumns
  leaves(s, 0.4, 4.4, 22, 3.2, 31)
  leaves(s, -2.6, 2.6, 8, 3, 32)
}

export const B23LobbyDecor = () => <Decor build={buildLobby} seed={23} />

// ---------------------------------------------------------------------------- the slide
// An open stainless trough (Shuyang's reference photo 12-14: open top, rolled lip, slim posts, a tight
// curve down through the floor), swept along B23_SLIDE.path. Seen from above it turns clockwise, so
// the middle of the spiral is on the rider's right and the outer wall, on the left, stands higher.
const TR = 0.4
const OUT = -1.62 // how far the wall wraps round, outer (left) side, radians from the bottom
const INN = 1.12

function sample() {
  const curve = new THREE.CatmullRomCurve3(B23_SLIDE.path.map((p) => V(...p)), false, 'centripetal')
  const n = 180
  const up = V(0, 1, 0)
  const out = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const p = curve.getPoint(t)
    const T = curve.getTangent(t)
    const S = T.clone().cross(up).normalize()
    const U = S.clone().cross(T).normalize()
    out.push({ p, S, U, T })
  }
  return out
}

function troughGeo(frames) {
  const seg = 18
  const pos = []
  const col = []
  const idx = []
  const base = new THREE.Color()
  const lerp = (a, b, k) => base.set(a).lerp(new THREE.Color(b), k)
  frames.forEach(({ p, S, U }, i) => {
    // the run-in and the run-out are shallower than the turns
    const k = Math.min(1, i / 14, (frames.length - 1 - i) / 14)
    const a0 = -1.2 + (OUT + 1.2) * k
    const a1 = 1.12 + (INN - 1.12) * k
    const seam = i % 15 === 7 ? 0.78 : 1
    for (let j = 0; j <= seg; j++) {
      const a = a0 + ((a1 - a0) * j) / seg
      const v = p.clone().addScaledVector(S, Math.sin(a) * TR).addScaledVector(U, TR - Math.cos(a) * TR)
      pos.push(v.x, v.y, v.z)
      // brushed steel in flat bands: a dull seat, bright flanks, a white streak high on the outer wall
      const f = Math.abs(a)
      const c = f < 0.3 ? lerp('#9aa3a3', '#b9c1c0', f / 0.3) : f < 0.8 ? lerp('#b9c1c0', '#e6ebe8', (f - 0.3) / 0.5) : f < 1.1 ? lerp('#e6ebe8', '#ffffff', (f - 0.8) / 0.3) : lerp('#dfe5e3', '#aab3b3', Math.min(1, (f - 1.1) / 0.5))
      col.push(c.r * seam, c.g * seam, c.b * seam)
    }
  })
  for (let i = 0; i < frames.length - 1; i++) {
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j
      const b = a + seg + 1
      idx.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

function frameGeo(frames) {
  const s = []
  const [cx, cz] = B23_SLIDE.centre
  const steel = '#dfe2da'
  const dark = '#8f9692'
  // rolled lips along both edges
  const edge = (side) => frames.map(({ p, S, U }, i) => {
    const k = Math.min(1, i / 14, (frames.length - 1 - i) / 14)
    const a = side < 0 ? -1.2 + (OUT + 1.2) * k : 1.12 + (INN - 1.12) * k
    return p.clone().addScaledVector(S, Math.sin(a) * TR).addScaledVector(U, TR - Math.cos(a) * TR)
  })
  s.push(pipe(edge(-1), 0.026, '#f4f4ec', 180, 6))
  s.push(pipe(edge(1), 0.026, '#f4f4ec', 180, 6))
  // one slim mast up the middle of the spiral, an arm out to a saddle under the trough every quarter turn
  s.push(cy(0.055, -B23_F1.y + 0.9, steel, cx, B23_F1.y / 2 + 0.45, cz, 10))
  s.push(cy(0.16, 0.02, dark, cx, B23_F1.y + 0.01, cz, 12))
  s.push(bl(0.07, steel, cx, 0.9, cz))
  for (let i = 22; i < frames.length - 16; i += 16) {
    const { p, S, U } = frames[i]
    const under = p.clone().addScaledVector(U, -0.03).addScaledVector(S, 0.12)
    s.push(rod(V(cx, under.y - 0.08, cz), under, 0.024, 0.02, steel, 6))
    s.push(xform(paint(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 8), dark), { pos: [under.x, under.y, under.z] }))
  }
  // two short posts under the run-out, one under the entry
  for (const i of [frames.length - 3, frames.length - 12]) {
    const { p } = frames[i]
    s.push(rod(V(p.x, B23_F1.y, p.z), V(p.x, p.y - 0.01, p.z), 0.022, 0.022, steel, 6))
    s.push(cy(0.09, 0.015, dark, p.x, B23_F1.y + 0.008, p.z, 10))
  }

  // the well in the 2F floor: slab edge, a steel guard rail on the two open sides, a gate bar at the entry
  const { x0, x1, z0, z1 } = B23_F1.well
  s.push(bx(0.06, 0.2, z1 - z0, P.greyPale, x1 + 0.03, -0.1, (z0 + z1) / 2))
  s.push(bx(x1 - x0, 0.2, 0.06, P.greyPale, (x0 + x1) / 2, -0.1, z1 + 0.03))
  s.push(bx(x1 - x0, 0.2, 0.06, P.greyPale, (x0 + x1) / 2, -0.1, z0 - 0.03))
  const gate = x0 + 0.92 // the rail starts here; west of it is the way in
  const rail = [V(gate, 0, z1 + 0.04), V(x1 + 0.04, 0, z1 + 0.04), V(x1 + 0.04, 0, z0)]
  for (let k = 0; k < 2; k++) {
    const a = rail[k]
    const b = rail[k + 1]
    const n = Math.round(a.distanceTo(b) / 0.52)
    for (let i = 0; i <= n; i++) {
      const q = a.clone().lerp(b, i / n)
      s.push(rod(q, q.clone().setY(1.02), 0.016, 0.016, steel, 5))
    }
    for (const y of [1.02, 0.55, 0.12]) s.push(rod(a.clone().setY(y), b.clone().setY(y), y > 1 ? 0.026 : 0.012, y > 1 ? 0.026 : 0.012, y > 1 ? P.ochre : steel, 5))
  }
  // the grab bar you duck under to sit down, and the post the sign is bolted to
  s.push(rod(V(x0 + 0.04, 0, z1 + 0.04), V(x0 + 0.04, 1.32, z1 + 0.04), 0.02, 0.02, steel, 6))
  s.push(rod(V(gate, 1.02, z1 + 0.04), V(gate, 1.32, z1 + 0.04), 0.02, 0.02, steel, 6))
  s.push(rod(V(x0 + 0.04, 1.32, z1 + 0.04), V(gate, 1.32, z1 + 0.04), 0.024, 0.024, P.rust, 6))
  s.push(bx(0.62, 0.36, 0.02, P.greyDark, gate + 0.42, 1.3, z1 + 0.075))
  // a step plate at the lip so the carpet does not fray
  s.push(bx(0.9, 0.012, 0.16, dark, x0 + 0.46, 0.007, z1 + 0.1))
  return fuse(s, { jitter: 0.012, seed: 77 })
}

const troughMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.25, side: THREE.DoubleSide })
const frameMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.15, flatShading: true })

// where the sign hangs (office-local): on the rail beside the way in, facing south
export const B23_SLIDE_SIGN = [B23_F1.well.x0 + 1.34, 1.3, B23_F1.well.z1 + 0.09]

export function B23Slide() {
  const { trough, frame } = useMemo(() => {
    const f = sample()
    return { trough: troughGeo(f), frame: frameGeo(f) }
  }, [])
  return (
    <>
      <mesh geometry={trough} material={troughMat} castShadow receiveShadow />
      <mesh geometry={frame} material={frameMat} castShadow />
      <Decal art="slideSign" p={B23_SLIDE_SIGN} s={[0.58, 0.32]} glow={0.2} />
    </>
  )
}
