import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { B23_F1, deskShift, OFFICE_EMPTY, OFFICE_HALL, ROOMS } from './layout.js'
import { useGame } from '../game/store.js'
import { ball, box, fuse, paint, pipe, rod, V, xform } from './fableGeo.js'
import { strawHat } from './RoomPropsFable.jsx'
import { Decal } from './PosterArt.jsx'

// The stair opening in the B23 2F floor (office-local): top step at z1, the flight goes down towards -z.
// The live machine in the B23 basement (basement-local): desk against the north wall, west of the cot's head.
// mon = centre of the monitor's screen, yaw turns it towards the cot; pc = centre of the tower case's foot.
export const DESKTOP = { x: 2.75, z: -4.62, top: 0.74, yaw: 0.68, mon: [2.85, 1.12, -4.62], pc: [2.3, 0, -4.66] }
// a point on the monitor: lx to the screen's right as you face it, lz out of the screen
export const onMonitor = (lx, y, lz = 0) => [DESKTOP.mon[0] + Math.cos(DESKTOP.yaw) * lx + Math.sin(DESKTOP.yaw) * lz, y, DESKTOP.mon[2] - Math.sin(DESKTOP.yaw) * lx + Math.cos(DESKTOP.yaw) * lz]

export const OFFICE_STAIR = { x0: 8.05, x1: 8.95, z0: 0.3, z1: 3.5 }

// Interior dressing, built the same way as the outdoor remakes: every room is
// one merged vertex-colour mesh (plus one unlit mesh for lamps and sun patches).
// Flat colour blocks from a small palette, like a screen-printed park poster.
// Story props (Prismbook, big screen, notes, cabinet, LEDs) stay in Rooms.jsx;
// everything here is in room-local coordinates and sits inside <Shell>.

export const OLD_ROOMS = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('oldmodels')

const P = {
  cream: '#efe6d0',
  paper: '#f6f0e0',
  sand: '#d9c9a3',
  tan: '#b89a6c',
  wood: '#a07a4e',
  woodDark: '#6e5238',
  orange: '#d8874a',
  rust: '#b5533c',
  ochre: '#d2a03c',
  teal: '#3f6f73',
  tealDeep: '#234a50',
  tealPale: '#8fb3ad',
  sage: '#7f9a6a',
  leaf: '#55793f',
  leafDry: '#a8924a',
  blue: '#3d6f9e',
  purple: '#5f5a96',
  grey: '#9a978c',
  greyPale: '#c9c5b8',
  greyDark: '#5b5a55',
  charcoal: '#2c2e2f',
  steel: '#f1ede2',
  black: '#17191a',
}

// A lived-in camper: sun-aged timber, cream enamel and faded woven fabrics.
const RV_PALETTE = {
  ...P, cream: '#e2d0ad', paper: '#eaddc5', sand: '#c9ae7e', tan: '#ae8a5e',
  wood: '#946c44', woodDark: '#63462f', rust: '#a56750', orange: '#bf895a',
  ochre: '#bd9a58', teal: '#6b7964', tealDeep: '#4b5e50', tealPale: '#a8ac8c',
  blue: '#73818a', purple: '#85716b', sage: '#929570', grey: '#a19580',
  greyPale: '#c8bca5', greyDark: '#726758', steel: '#d9ceba',
}

const bx = (w, h, d, c, x, y, z, rot) => xform(box(w, h, d, c), { rot, pos: [x, y, z] })
const cy = (r, h, c, x, y, z, seg = 10, r2 = r, rot) => xform(paint(new THREE.CylinderGeometry(r2, r, h, seg), c), { rot, pos: [x, y, z] })
const bl = (r, c, x, y, z, s) => xform(ball(r, c, 0), { scale: s, pos: [x, y, z] })
// flat quad lying on the floor (or any y)
const quad = (w, d, c, x, y, z, ry = 0) => xform(paint(new THREE.PlaneGeometry(w, d), c), { rot: [-Math.PI / 2, 0, ry], pos: [x, y, z] })

// seeded 0..1
const rng = (seed) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const SPINES = [P.rust, P.teal, P.ochre, P.blue, P.tealDeep, P.purple, P.sage, P.orange, P.cream, P.woodDark, P.greyDark]

// An office bookcase against the south wall (front faces -z): timber carcass, back panel,
// five bays of real-looking books (mixed sizes, title bands, leaners, flat stacks), binders and a few boxes.
// 1.8 wide, 1.9 high, 0.36 deep: the trophy and other finds stand on its top at y 1.9.
function bookcase(s, x, z, seed, spines) {
  const r = rng(seed)
  const W = 1.8
  const D = 0.36
  const H = 1.9
  const front = z - D / 2
  s.push(bx(W, 0.1, D - 0.04, P.woodDark, x, 0.05, z + 0.02)) // plinth
  for (const sx of [-1, 1]) s.push(bx(0.045, H - 0.1, D, P.wood, x + sx * (W / 2 - 0.0225), 0.1 + (H - 0.1) / 2, z))
  s.push(bx(W + 0.04, 0.045, D + 0.03, P.wood, x, H - 0.0225, z - 0.005))
  s.push(bx(W - 0.08, H - 0.16, 0.02, P.woodDark, x, 0.96, z + D / 2 - 0.02))
  const ys = [0.1, 0.47, 0.83, 1.19, 1.54]
  for (const y of ys) s.push(bx(W - 0.09, 0.035, D - 0.03, P.wood, x, y + 0.0175, z - 0.005))
  const x0 = x - W / 2 + 0.06
  const x1 = x + W / 2 - 0.06
  ys.forEach((y0, bay) => {
    const y = y0 + 0.035
    const room = (bay === 4 ? H - 0.045 : ys[bay + 1]) - y - 0.02
    let cx = x0
    const kind = (bay + seed) % 5
    while (cx < x1 - 0.05) {
      const left = x1 - cx
      const t = r()
      if (kind === 1 && cx === x0) {
        // a row of lever-arch binders: white spines, colour labels, finger holes
        const n = 5 + Math.floor(r() * 3)
        for (let i = 0; i < n; i++) {
          const c = [P.paper, P.greyPale, P.charcoal][i % 3 === 2 ? 2 : i % 2]
          s.push(bx(0.07, 0.3, 0.26, c, cx + 0.036, y + 0.15, front + 0.15))
          s.push(bx(0.045, 0.09, 0.004, SPINES[(i + seed) % 5], cx + 0.036, y + 0.2, front + 0.018))
          s.push(cy(0.011, 0.004, P.greyDark, cx + 0.036, y + 0.06, front + 0.018, 8, 0.011, [Math.PI / 2, 0, 0]))
          cx += 0.074
        }
        cx += 0.03
      } else if (t < 0.1 && left > 0.4) {
        // storage box with a label and a lid
        const w = 0.3 + r() * 0.08
        const h = Math.min(room - 0.02, 0.2 + r() * 0.06)
        s.push(bx(w, h, 0.27, P.tan, cx + w / 2, y + h / 2, front + 0.155))
        s.push(bx(w + 0.015, 0.035, 0.285, P.sand, cx + w / 2, y + h - 0.0175, front + 0.155))
        s.push(bx(0.12, 0.06, 0.004, P.paper, cx + w / 2, y + h * 0.45, front + 0.018))
        cx += w + 0.03
      } else if (t < 0.22 && left > 0.36) {
        // books lying flat in a pile
        const n = 3 + Math.floor(r() * 3)
        let yy = y
        for (let i = 0; i < n; i++) {
          const th = 0.028 + r() * 0.03
          const w = 0.24 + r() * 0.06
          s.push(bx(w, th, 0.19 + r() * 0.04, SPINES[Math.floor(r() * SPINES.length)], cx + 0.16 + (r() - 0.5) * 0.02, yy + th / 2, front + 0.14, [0, (r() - 0.5) * 0.25, 0]))
          yy += th
        }
        cx += 0.34
      } else if (t < 0.3 && left > 0.25) {
        cx += 0.08 + r() * 0.1 // a gap
      } else {
        // a run of upright books, the last one leaning on the rest
        const n = 4 + Math.floor(r() * 7)
        for (let i = 0; i < n && cx < x1 - 0.05; i++) {
          const th = 0.03 + r() * 0.04
          const h = Math.min(room, 0.19 + r() * 0.11)
          const d = 0.16 + r() * 0.07
          const c = SPINES[Math.floor(r() * SPINES.length)]
          const lean = i === n - 1 && r() < 0.6 && x1 - cx > 0.16
          if (lean) {
            s.push(bx(th, h, d, c, cx + th / 2 + h * 0.13, y + h * 0.49, front + 0.03 + d / 2, [0, 0, 0.27]))
            cx += th + h * 0.27
          } else {
            s.push(bx(th, h, d, c, cx + th / 2, y + h / 2, front + 0.03 + d / 2))
            // the title on the spine is drawn by BookcaseTitles (OfficePropsFable.jsx): u from the left as you face the case
            if (th > 0.03 && spines) spines.push({ u: x + W / 2 - (cx + th), v: y, w: th, h, color: c })
            cx += th + 0.002
          }
        }
        cx += 0.012
      }
    }
  })
  // on top: an archive box, a rolled poster, a dead plant in a pot
  const side = seed % 2 ? 1 : -1
  s.push(bx(0.42, 0.26, 0.3, P.tan, x - side * 0.5, H + 0.13, z))
  s.push(bx(0.435, 0.04, 0.315, P.sand, x - side * 0.5, H + 0.245, z))
  s.push(bx(0.14, 0.07, 0.004, P.paper, x - side * 0.5, H + 0.11, z - 0.152))
  s.push(cy(0.035, 0.7, P.paper, x - side * 0.05, H + 0.036, z + 0.06, 8, 0.035, [0, 0.2, Math.PI / 2]))
}

// The two office bookcases and where their spines are (for the titles).
export const OFFICE_BOOKCASES = [{ x: -6, seed: 11 }, { x: -3.2, seed: 29 }]
export function bookcaseSpines(x, z, seed) {
  const s = []
  const spines = []
  bookcase(s, x, z, seed, spines)
  for (const g of s) g.dispose()
  return spines
}

// The snack rack beside the coffee counter, against the west wall (front faces +x):
// wire shelves, baskets and tubs that were emptied years ago, a few packets nobody wanted.
function snackRack(s, x, z) {
  const W = 1.0 // along z
  const D = 0.38
  const H = 1.65
  for (const dz of [-1, 1]) for (const dx of [-1, 1]) s.push(bx(0.03, H, 0.03, P.greyDark, x + dx * (D / 2 - 0.015), H / 2, z + dz * (W / 2 - 0.015)))
  const ys = [0.18, 0.56, 0.94, 1.3]
  for (const y of ys) {
    s.push(bx(D, 0.02, W, P.greyPale, x, y, z))
    s.push(bx(0.02, 0.05, W - 0.04, P.greyDark, x + D / 2 - 0.01, y + 0.03, z))
  }
  s.push(bx(D, 0.02, W, P.greyDark, x, H, z))
  // shelf 4: three clear tubs with scoops, one still a third full of something beige
  for (const [dz, fill, c] of [[-0.32, 0.03, P.ochre], [0, 0.09, P.sand], [0.32, 0, P.rust]]) {
    s.push(cy(0.11, 0.24, P.tealPale, x, ys[3] + 0.13, z + dz, 10, 0.12))
    s.push(cy(0.125, 0.025, P.charcoal, x, ys[3] + 0.262, z + dz, 10))
    if (fill) s.push(cy(0.112, fill, c, x + 0.001, ys[3] + 0.012 + fill / 2, z + dz, 10, 0.113))
  }
  // shelf 3: baskets of bars and chip bags
  for (const [dz, c] of [[-0.25, P.wood], [0.25, P.wood]]) {
    s.push(bx(0.3, 0.12, 0.44, c, x, ys[2] + 0.07, z + dz))
    s.push(bx(0.26, 0.02, 0.4, P.woodDark, x, ys[2] + 0.125, z + dz))
  }
  for (const [dz, c, ry] of [[-0.36, P.orange, 0.2], [-0.24, P.teal, -0.1], [-0.13, P.ochre, 0.3], [0.2, P.purple, 0.1]]) s.push(bx(0.14, 0.03, 0.06, c, x + 0.03, ys[2] + 0.15, z + dz, [0, ry, 0.15]))
  s.push(bx(0.05, 0.2, 0.15, P.rust, x + 0.02, ys[2] + 0.2, z + 0.34, [0.1, 0.3, 0.1]))
  // shelf 2: cereal boxes, a tipped one, instant noodle cups
  for (const [dz, c, h] of [[-0.38, P.blue, 0.3], [-0.29, P.ochre, 0.28], [-0.2, P.rust, 0.3]]) {
    s.push(bx(0.2, h, 0.075, c, x, ys[1] + 0.01 + h / 2, z + dz))
    s.push(bx(0.004, 0.08, 0.05, P.cream, x + 0.101, ys[1] + h * 0.7, z + dz))
  }
  s.push(bx(0.2, 0.075, 0.28, P.sage, x + 0.02, ys[1] + 0.048, z + 0.02, [0, 0.25, 0]))
  for (const [dz, dy] of [[0.28, 0], [0.4, 0], [0.34, 0.1]]) {
    s.push(cy(0.04, 0.1, P.paper, x + 0.03, ys[1] + 0.06 + dy, z + dz, 8, 0.055))
    s.push(cy(0.057, 0.012, P.orange, x + 0.03, ys[1] + 0.115 + dy, z + dz, 8))
  }
  // bottom: a crate of sparkling water cans and a flattened carton
  s.push(bx(0.3, 0.16, 0.42, P.teal, x, ys[0] + 0.09, z - 0.2))
  for (let i = 0; i < 6; i++) s.push(cy(0.03, 0.11, i % 2 ? P.tealPale : P.steel, x - 0.07 + (i % 2) * 0.14, ys[0] + 0.2, z - 0.34 + Math.floor(i / 2) * 0.13, 8))
  s.push(bx(0.3, 0.02, 0.4, P.tan, x, ys[0] + 0.022, z + 0.25, [0, 0.15, 0]))
}

const flatMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05, flatShading: true })
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })

function Decor({ build, seed = 1 }) {
  const { solid, glow, sun } = useMemo(() => {
    const s = []
    const g = []
    const n = []
    build(s, g, n)
    return {
      solid: fuse(s, { jitter: build === buildRV ? 0.055 : 0.025, seed, stain: build === buildRV ? { color: '#927552', mask: (x, y, z, r) => y < 0.15 ? 0.08 + r * 0.12 : r < 0.15 ? 0.07 : 0 } : null }),
      glow: g.length ? fuse(g, { jitter: 0 }) : null,
      sun: n.length ? fuse(n, { jitter: 0 }) : null,
    }
  }, [build, seed])
  const time = useGame((st) => st.time)
  return (
    <>
      <mesh geometry={solid} material={flatMat} castShadow receiveShadow />
      {glow && <mesh geometry={glow} material={glowMat} />}
      {/* sunlight lying on the floor: only while there is sun */}
      {sun && time !== 'night' && <mesh geometry={sun} material={glowMat} />}
    </>
  )
}

const ceil = (w, d, c, x, y, z) => xform(paint(new THREE.PlaneGeometry(w, d), c), { rot: [Math.PI / 2, 0, 0], pos: [x, y, z] })

// A pot with something growing (or dried out) in it.
function plant(s, x, z, { h = 1.2, dry = false, pot = P.rust, r = 0.22, y: y0 = 0 } = {}) {
  const n0 = s.length
  s.push(cy(r * 0.8, r * 1.5, pot, x, r * 0.75, z, 8, r))
  s.push(cy(r * 0.9, 0.04, P.woodDark, x, r * 1.5, z, 8))
  const c = dry ? P.leafDry : P.leaf
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + x
    const t = 0.35 + (i % 3) * 0.22
    s.push(rod(V(x, r * 1.5, z), V(x + Math.cos(a) * 0.25 * t * 2, r * 1.5 + h * t, z + Math.sin(a) * 0.25 * t * 2), 0.012, 0.008, P.woodDark, 4))
    s.push(bl(0.16 + (i % 2) * 0.06, i % 2 ? c : dry ? P.tan : P.sage, x + Math.cos(a) * 0.5 * t, r * 1.5 + h * t, z + Math.sin(a) * 0.5 * t, [1, 0.7, 1]))
  }
  if (y0) for (let i = n0; i < s.length; i++) s[i].translate(0, y0, 0)
}

// A small pot on a desk (12-09: the big-pot recipe scaled down stood on the floor under the desk and
// read as nothing). Terracotta pot in a saucer, cracked dry soil; `dead` = bare brown stems that
// have flopped over the rim and a few curled leaves on the desk around it.
function deskPlant(s, x, z, dead, y = 0.766) {
  const r = 0.062
  s.push(cy(r * 1.15, 0.012, P.rust, x, y + 0.006, z, 10, r * 1.25))
  s.push(cy(r * 0.72, 0.1, P.orange, x, y + 0.06, z, 10, r))
  s.push(cy(r * 1.06, 0.022, P.rust, x, y + 0.115, z, 10, r * 1.06))
  s.push(cy(r * 0.9, 0.006, dead ? P.tan : P.woodDark, x, y + 0.122, z, 8))
  const top = y + 0.124
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + x * 3
    const reach = 0.07 + (i % 3) * 0.035
    const mid = V(x + Math.cos(a) * reach * 0.6, top + (dead ? 0.09 - (i % 2) * 0.03 : 0.12), z + Math.sin(a) * reach * 0.6)
    const tip = V(x + Math.cos(a) * reach * 1.5, top + (dead ? -0.03 + (i % 3) * 0.03 : 0.2), z + Math.sin(a) * reach * 1.5)
    s.push(rod(V(x, top, z), mid, 0.005, 0.004, dead ? P.woodDark : P.leaf, 4))
    s.push(rod(mid, tip, 0.004, 0.002, dead ? P.woodDark : P.leaf, 4))
    const lc = dead ? [P.leafDry, P.tan, P.wood][i % 3] : [P.leaf, P.sage][i % 2]
    s.push(xform(paint(new THREE.PlaneGeometry(0.055, 0.03), lc), { rot: [-0.9 + (i % 3) * 0.5, a, 0.4], pos: [tip.x, tip.y, tip.z] }))
    s.push(xform(paint(new THREE.PlaneGeometry(0.045, 0.026), lc), { rot: [0.7 - (i % 2) * 0.6, a + 1, -0.3], pos: [mid.x, mid.y, mid.z] }))
  }
  // what it dropped
  if (dead) for (let i = 0; i < 6; i++) {
    const a = i * 1.7 + z
    s.push(quad(0.045, 0.024, [P.leafDry, P.tan][i % 2], x + Math.cos(a) * (0.11 + (i % 3) * 0.03), y + 0.002 + i * 0.0004, z + Math.sin(a) * (0.1 + (i % 2) * 0.04), a))
  }
}

// A few leaves blown in under a door.
function leaves(s, x, z, n, spread, seed = 1) {
  let k = seed * 9301
  const rnd = () => ((k = (k * 49297 + 233280) % 233281) / 233281)
  for (let i = 0; i < n; i++) {
    const c = [P.orange, P.ochre, P.rust, P.leafDry][i % 4]
    s.push(quad(0.1 + rnd() * 0.08, 0.06 + rnd() * 0.05, c, x + (rnd() - 0.5) * spread, 0.012, z + (rnd() - 0.5) * spread, rnd() * 3))
  }
}

function chair(s, x, z, ry, c = P.teal, fallen = false) {
  const parts = []
  parts.push(bx(0.46, 0.07, 0.44, c, 0, 0.46, 0))
  parts.push(bx(0.44, 0.5, 0.06, c, 0, 0.86, -0.2, [-0.12, 0, 0]))
  parts.push(cy(0.03, 0.4, P.greyDark, 0, 0.24, 0, 6))
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    parts.push(rod(V(0, 0.06, 0), V(Math.cos(a) * 0.28, 0.04, Math.sin(a) * 0.28), 0.02, 0.02, P.greyDark, 4))
  }
  for (const g of parts) s.push(xform(g, fallen ? { rot: [0, ry, Math.PI / 2], pos: [x, 0.24, z] } : { rot: [0, ry, 0], pos: [x, 0, z] }))
}

// ------------------------------------------------------------------ RV
// A pleated curtain panel hanging from (x, top, z0): it runs `dir` along z for about 0.24 m, the folds
// zigzag towards the room (rs = which way the room is along x), pinched in at a tie-back two thirds down.
function curtain(s, x, top, z0, dir, rs, len) {
  const N = 8
  const rows = [[0, 1], [0.62, 0.55], [0.66, 0.5], [1, 0.95]]
  const quad3 = (a, b, c, d, col) => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...a, ...b, ...c, ...a, ...c, ...d]), 3))
    g.computeVertexNormals()
    return paint(g, col)
  }
  const pt = (i, r) => {
    const [t, wd] = rows[r]
    return [x - rs * (i % 2 ? 0.028 : 0.004), top - t * len, z0 + dir * (i / N) * 0.26 * wd]
  }
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < N; i++) {
    s.push(quad3(pt(i, r), pt(i + 1, r), pt(i + 1, r + 1), pt(i, r + 1), i % 2 ? '#b5533c' : '#9c4432'))
  }
  // hem band and the tie-back
  for (let i = 0; i < N; i++) {
    const a = pt(i, 3)
    const b = pt(i + 1, 3)
    s.push(quad3([a[0] - rs * 0.002, a[1] + 0.07, a[2]], [b[0] - rs * 0.002, b[1] + 0.07, b[2]], [b[0] - rs * 0.002, b[1] + 0.03, b[2]], [a[0] - rs * 0.002, a[1] + 0.03, a[2]], P.cream))
  }
  s.push(bx(0.045, 0.03, 0.15, P.cream, x - rs * 0.016, top - 0.64 * len, z0 + dir * 0.068))
}
// the short frill along the top of the window
function valance(s, x, y, z, width, rs) {
  const n = Math.round(width / 0.06)
  for (let i = 0; i < n; i++) {
    const z0 = z - width / 2 + (i / n) * width
    const z1 = z - width / 2 + ((i + 1) / n) * width
    const g = new THREE.BufferGeometry()
    const xa = x - rs * (i % 2 ? 0.03 : 0.008)
    const xb = x - rs * (i % 2 ? 0.008 : 0.03)
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([xa, y, z0, xb, y, z1, xb, y - 0.11, z1, xa, y, z0, xb, y - 0.11, z1, xa, y - 0.11, z0]), 3))
    g.computeVertexNormals()
    s.push(paint(g, i % 2 ? '#b5533c' : '#9c4432'))
  }
}

// A trailer window as trailers have them (user 12-09: "mind the RV window-frame style"): one
// radius-cornered aluminium frame clamped through the wall, a black rubber gasket inside it, and a
// sliding half behind a centre bar with a little latch. Built facing +z, then turned to its wall;
// the pane itself (RVWindowsFable) sits just behind, its square corners hidden by the round ones.
const roundRect = (o, w, h, r) => {
  const x = w / 2, y = h / 2
  o.moveTo(-x + r, -y)
  o.lineTo(x - r, -y); o.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
  o.lineTo(x, y - r); o.absarc(x - r, y - r, r, 0, Math.PI / 2, false)
  o.lineTo(-x + r, y); o.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
  o.lineTo(-x, -y + r); o.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)
  return o
}
const ring = (w, h, r, t, depth, c) => {
  const sh = roundRect(new THREE.Shape(), w, h, r)
  sh.holes.push(roundRect(new THREE.Path(), w - 2 * t, h - 2 * t, Math.max(0.01, r - t)))
  return paint(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 5 }), c)
}
function rvWindowFrame(s, ww, hh, pos, ry) {
  const put = (geo, x = 0, y = 0, z = 0) => s.push(xform(xform(geo, { pos: [x, y, z] }), { rot: [0, ry, 0], pos }))
  put(ring(ww + 0.1, hh + 0.1, 0.12, 0.05, 0.03, P.greyPale)) // the clamp ring on the wall
  put(ring(ww + 0.012, hh + 0.012, 0.076, 0.022, 0.022, P.charcoal)) // rubber gasket
  put(box(0.026, hh - 0.02, 0.024, P.greyPale), 0, 0, 0.014) // centre bar of the slider
  put(box(0.008, hh - 0.02, 0.006, P.charcoal), 0.017, 0, 0.012)
  put(box(ww / 2 - 0.02, 0.014, 0.012, P.greyDark), ww / 4, -hh / 2 + 0.03, 0.012) // the sliding half's bottom rail
  put(box(0.02, 0.06, 0.02, P.charcoal), 0.035, -0.04, 0.024) // latch
  for (const dx of [-ww * 0.3, ww * 0.3]) put(box(0.03, 0.006, 0.004, P.greyDark), dx, -hh / 2 - 0.022, 0.03) // weep slots
}

function buildRV(s, g, sun) {
  const P = RV_PALETTE
  const { w, d, h } = ROOMS.rv
  const X = w / 2
  const Z = d / 2
  // lino floor: two-tone checks down the aisle, a rug by the bed
  for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) s.push(quad(0.55, 0.6, P.tan, -X + 0.275 + j * 0.55, 0.006, -Z + 0.31 + i * 0.6))
  s.push(quad(0.62, 1.5, P.rust, 0.15, 0.012, -1.6))
  s.push(quad(0.48, 1.3, P.ochre, 0.15, 0.014, -1.6))
  s.push(quad(0.34, 1.1, P.rust, 0.15, 0.016, -1.6))
  // wood wainscot and a trim line on both long walls
  for (const sx of [-1, 1]) {
    s.push(bx(0.02, 0.85, d, P.wood, sx * (X - 0.012), 0.425, 0))
    s.push(bx(0.03, 0.04, d, P.woodDark, sx * (X - 0.016), 0.86, 0))
  }
  s.push(bx(w, 0.85, 0.02, P.wood, 0, 0.425, -Z + 0.012))
  // ceiling: ribs, roof hatch, strip lamp
  for (let z = -3; z <= 3; z += 1.5) s.push(bx(w, 0.03, 0.05, P.sand, 0, h - 0.02, z))
  s.push(bx(0.6, 0.04, 0.6, P.greyPale, 0, h - 0.02, 1.9))
  g.push(bx(0.5, 0.01, 0.5, '#fff3d6', 0, h - 0.045, 1.9))
  s.push(bx(0.16, 0.05, 1.1, P.greyPale, 0, h - 0.03, -1.2))
  g.push(bx(0.1, 0.01, 1.0, '#ffe2b0', 0, h - 0.06, -1.2))

  // window frames, sills and curtains (the glass itself is in Rooms.jsx)
  const win = (sx, z, ww, y, hh, sides = [-1, 1]) => {
    const x = sx * (X - 0.03)
    rvWindowFrame(s, ww, hh, [sx * (X - 0.002), y, z], -sx * Math.PI / 2)
    s.push(rod(V(x - sx * 0.03, y + hh / 2 + 0.08, z - ww / 2 - 0.15), V(x - sx * 0.03, y + hh / 2 + 0.08, z + ww / 2 + 0.15), 0.008, 0.008, P.greyDark, 4))
    // curtains: thin pleated cloth gathered at each side and tied back, a short valance on the rail
    for (const e of sides) curtain(s, x - sx * 0.04, y + hh / 2 + 0.07, z + e * (ww / 2 + 0.06), -e, sx, hh + 0.2)
    valance(s, x - sx * 0.045, y + hh / 2 + 0.075, z, ww + 0.3, sx)
  }
  win(-1, -1.6, 1.2, 1.5, 0.6)
  win(1, 1.6, 1.0, 1.5, 0.6, [1]) // the vest hangs where the other curtain would be
  // rear window: the same frame, facing down the aisle
  rvWindowFrame(s, 1.0, 0.5, [0, 1.4, -Z + 0.002], 0)
  sun.push(quad(0.5, 0.9, '#ffd9a0', 0.35, 0.02, -1.5, 0.3))

  // the bed (user 12-07: a real bed, not a fold-down bench): base with drawer fronts, mattress,
  // sheet turned down, striped blanket, pillow at the back-window end.
  // user 12-09: widened to a 0.9 m single (x -1.1 .. -0.2) so it clearly sleeps an adult.
  s.push(bx(0.9, 0.4, 2.6, P.wood, -0.65, 0.2, -2.3))
  // (the three drawer fronts and the table drawer are RVDrawers: they slide)
  s.push(bx(0.9, 0.13, 2.58, P.cream, -0.65, 0.465, -2.3)) // mattress
  s.push(bx(0.91, 0.02, 2.59, P.tealPale, -0.65, 0.41, -2.3)) // piping
  s.push(bx(0.89, 0.02, 0.62, P.paper, -0.65, 0.54, -3.25)) // sheet at the head
  // blanket: broad stripes across the bed from the foot up to the turned-down sheet, hanging over the aisle side
  const stripes = [P.rust, P.cream, P.teal, P.ochre, P.cream, P.rust, P.tealDeep, P.cream, P.ochre, P.rust, P.cream, P.teal]
  stripes.forEach((c, i) => {
    const z = -1.03 - i * 0.158 - 0.079
    s.push(bx(0.9, 0.035, 0.158, c, -0.65, 0.55, z))
    s.push(bx(0.02, 0.16, 0.158, c, -0.192, 0.475, z))
  })
  s.push(bx(0.9, 0.05, 0.14, P.paper, -0.65, 0.565, -2.99)) // the sheet folded back over the blanket
  s.push(bx(0.02, 0.1, 0.14, P.paper, -0.192, 0.52, -2.99))
  // pillow in its case, dented; a cushion against the wall; a book face down; a wool hat
  s.push(bx(0.62, 0.1, 0.36, P.paper, -0.66, 0.6, -3.32, [0.06, 0.08, 0]))
  s.push(bx(0.54, 0.04, 0.3, P.cream, -0.66, 0.655, -3.32, [0.06, 0.08, 0]))
  s.push(bx(0.1, 0.3, 0.34, P.orange, -1.0, 0.72, -2.55, [0, 0, 0.25]))
  s.push(bx(0.02, 0.2, 0.24, P.ochre, -0.945, 0.73, -2.55, [0, 0, 0.25]))
  s.push(bx(0.2, 0.012, 0.14, P.tealDeep, -0.5, 0.578, -1.9, [0, 0.4, 0.5]))
  s.push(bx(0.2, 0.012, 0.14, P.tealDeep, -0.52, 0.578, -1.82, [0, 0.4, -0.5]))
  s.push(bl(0.085, P.rust, -0.7, 0.6, -1.3, [1, 0.6, 1]))
  s.push(bl(0.03, P.cream, -0.7, 0.66, -1.3))
  // slippers on the rug, fairy lights under the shelf
  for (const [dx, r] of [[0, 0.2], [0.13, -0.1]]) {
    s.push(bx(0.09, 0.03, 0.22, P.sage, 0.05 + dx, 0.03, -1.9, [0, r, 0]))
    s.push(bx(0.095, 0.05, 0.11, P.leaf, 0.05 + dx - Math.sin(r) * 0.05, 0.055, -1.95, [0, r, 0]))
  }
  for (let i = 0; i < 9; i++) {
    const z = -3.4 + i * 0.27
    g.push(bl(0.018, i % 3 === 1 ? '#ffb070' : '#ffe0a0', -0.87, 1.9 - (i % 2) * 0.03, z))
    if (i < 8) s.push(rod(V(-0.87, 1.92 - (i % 2) * 0.03, z), V(-0.87, 1.92 - ((i + 1) % 2) * 0.03, z + 0.27), 0.003, 0.003, P.charcoal, 3))
  }
  // shelf over the bed: books, a radio, a jar
  s.push(bx(0.24, 0.03, 2.4, P.wood, -0.97, 1.95, -2.3))
  ;[P.rust, P.teal, P.ochre, P.cream, P.blue, P.rust, P.sage].forEach((c, i) => s.push(bx(0.16, 0.2 + (i % 3) * 0.03, 0.05, c, -0.97, 2.07 + (i % 3) * 0.015, -3.3 + i * 0.062, i === 6 ? [0.3, 0, 0] : undefined)))
  s.push(bx(0.14, 0.16, 0.28, P.charcoal, -0.97, 2.045, -2.2))
  s.push(bx(0.01, 0.1, 0.12, P.greyPale, -0.895, 2.05, -2.26))
  s.push(rod(V(-0.97, 2.12, -2.08), V(-0.9, 2.28, -1.95), 0.004, 0.004, P.greyPale, 3))
  s.push(cy(0.05, 0.13, P.tealPale, -0.97, 2.03, -1.6, 8))

  // table: top, leg, the drawer under it, mug and notebook
  s.push(bx(0.9, 0.05, 0.7, P.wood, -0.55, 0.72, 0.1))
  s.push(bx(0.92, 0.02, 0.72, P.woodDark, -0.55, 0.69, 0.1))
  s.push(cy(0.04, 0.7, P.greyDark, -0.55, 0.35, 0.1, 8))
  s.push(cy(0.2, 0.03, P.greyDark, -0.55, 0.015, 0.1, 10))
  s.push(bx(0.4, 0.02, 0.56, P.woodDark, -0.31, 0.675, 0.1))
  s.push(cy(0.04, 0.09, P.rust, -0.85, 0.79, 0.33, 8))
  s.push(bx(0.2, 0.015, 0.28, P.tealDeep, -0.75, 0.753, -0.12, [0, 0.3, 0]))
  s.push(rod(V(-0.68, 0.765, -0.2), V(-0.6, 0.765, -0.02), 0.006, 0.006, P.ochre, 4))
  // a folding stool at the table
  s.push(cy(0.17, 0.04, P.orange, -0.5, 0.45, 0.85, 10))
  for (let i = 0; i < 3; i++) s.push(rod(V(-0.5, 0.44, 0.85), V(-0.5 + Math.cos(i * 2.1) * 0.16, 0, 0.85 + Math.sin(i * 2.1) * 0.16), 0.014, 0.014, P.greyDark, 4))

  // galley: counter with doors, sink, two-ring hob, cupboards above
  s.push(bx(0.6, 0.86, 1.4, P.cream, 0.8, 0.43, -2.6))
  s.push(bx(0.64, 0.04, 1.44, P.woodDark, 0.8, 0.88, -2.6))
  for (const z of [-2.95, -2.25]) {
    s.push(bx(0.02, 0.6, 0.6, P.sand, 0.495, 0.42, z))
    s.push(bx(0.03, 0.12, 0.03, P.greyDark, 0.48, 0.6, z + 0.22))
  }
  s.push(bx(0.36, 0.015, 0.4, P.greyPale, 0.82, 0.905, -3.02))
  s.push(bx(0.28, 0.02, 0.3, P.greyDark, 0.82, 0.9, -3.02))
  s.push(rod(V(1.0, 0.9, -3.02), V(1.0, 1.08, -3.02), 0.012, 0.012, P.greyPale, 5))
  s.push(rod(V(1.0, 1.08, -3.02), V(0.88, 1.06, -3.02), 0.012, 0.012, P.greyPale, 5))
  s.push(bx(0.34, 0.02, 0.56, P.charcoal, 0.8, 0.91, -2.35))
  for (const z of [-2.48, -2.22]) s.push(cy(0.09, 0.012, P.greyDark, 0.8, 0.925, z, 10))
  // kettle on the hob
  s.push(cy(0.085, 0.13, P.tealPale, 0.8, 1.0, -2.22, 10, 0.06))
  s.push(rod(V(0.86, 1.02, -2.22), V(0.95, 1.07, -2.22), 0.012, 0.008, P.tealPale, 4))
  s.push(rod(V(0.75, 1.07, -2.22), V(0.85, 1.07, -2.22), 0.008, 0.008, P.charcoal, 4))
  // tiles behind the hob
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) s.push(bx(0.012, 0.2, 0.2, (i + j) % 2 ? P.tealPale : P.cream, X - 0.02, 1.02 + j * 0.21, -3.2 + i * 0.21))
  s.push(bx(0.3, 0.5, 1.4, P.wood, 0.95, 1.95, -2.6))
  for (const z of [-2.95, -2.25]) s.push(bx(0.02, 0.4, 0.62, P.tan, 0.79, 1.95, z))
  // small fridge by the door end of the counter, a crate of tins on top
  s.push(bx(0.55, 0.82, 0.5, P.greyPale, 0.8, 0.41, -1.55))
  s.push(bx(0.02, 0.74, 0.44, P.paper, 0.52, 0.42, -1.55))
  s.push(bx(0.03, 0.2, 0.03, P.greyDark, 0.5, 0.6, -1.36))
  s.push(bx(0.3, 0.14, 0.3, P.wood, 0.85, 0.89, -1.55))
  for (const [dx, dz, c] of [[-0.07, -0.07, P.rust], [0.07, -0.05, P.ochre], [0, 0.08, P.teal]]) s.push(cy(0.045, 0.1, c, 0.85 + dx, 0.99, -1.55 + dz, 8))

  // door (+x, z = 0): frame, window, handle, mat and boots
  for (const dz of [-0.41, 0.41]) s.push(bx(0.05, 1.96, 0.06, P.woodDark, X - 0.03, 0.98, dz))
  s.push(bx(0.05, 0.06, 0.88, P.woodDark, X - 0.03, 1.97, 0))
  s.push(bx(0.02, 1.86, 0.74, P.cream, X - 0.015, 0.95, 0))
  g.push(bx(0.012, 0.42, 0.34, '#cfe2ea', X - 0.03, 1.5, 0))
  s.push(bx(0.03, 0.46, 0.38, P.greyPale, X - 0.022, 1.5, 0))
  s.push(bx(0.06, 0.04, 0.14, P.greyDark, X - 0.05, 0.98, -0.28))
  s.push(quad(0.4, 0.6, P.tealDeep, X - 0.3, 0.01, 0))
  for (const dz of [0.52, 0.66]) {
    s.push(bx(0.24, 0.09, 0.1, P.woodDark, X - 0.2, 0.045, dz, [0, 0.15, 0]))
    s.push(bx(0.1, 0.22, 0.1, P.woodDark, X - 0.13, 0.15, dz, [0, 0.15, 0]))
  }
  // hooks by the door: only the vest hangs here (Rooms.jsx); the jacket that covered the door is gone (user 12-09)
  s.push(bx(0.03, 0.06, 1.0, P.woodDark, X - 0.02, 1.8, 1.05))
  for (const z of [0.95, 1.45]) s.push(bx(0.05, 0.04, 0.02, P.greyDark, X - 0.045, 1.8, z))

  // front end: a work shelf across the nose with maps, radio, tools and a plant
  s.push(bx(w, 0.05, 0.7, P.wood, 0, 0.8, Z - 0.35))
  s.push(bx(w, 0.76, 0.04, P.tan, 0, 0.4, Z - 0.68))
  for (const x of [-0.55, 0.55]) s.push(bx(0.03, 0.1, 0.03, P.greyDark, x, 0.5, Z - 0.71))
  s.push(bx(0.02, 0.76, 0.03, P.woodDark, 0, 0.4, Z - 0.705))
  // corkboard with a map of the campus and pinned notes
  s.push(bx(1.5, 0.8, 0.03, P.tan, 0, 1.5, Z - 0.02))
  for (const [x0, y0, x1, y1] of [[-0.76, 1.1, 0.76, 1.1], [-0.76, 1.9, 0.76, 1.9]]) s.push(bx(x1 - x0, 0.03, 0.04, P.woodDark, 0, y0, Z - 0.03))
  for (const x of [-0.76, 0.76]) s.push(bx(0.03, 0.83, 0.04, P.woodDark, x, 1.5, Z - 0.03))
  // radio, mug of pens, toolbox, a tomato seedling tray
  s.push(bx(0.34, 0.2, 0.14, P.rust, -0.7, 0.925, Z - 0.3))
  s.push(bx(0.14, 0.12, 0.01, P.cream, -0.78, 0.94, Z - 0.375))
  s.push(cy(0.03, 0.012, P.cream, -0.6, 0.94, Z - 0.375, 8, 0.03, [Math.PI / 2, 0, 0]))
  s.push(rod(V(-0.56, 1.02, Z - 0.3), V(-0.42, 1.4, Z - 0.26), 0.005, 0.005, P.greyPale, 3))
  s.push(cy(0.045, 0.1, P.teal, -0.25, 0.875, Z - 0.25, 8))
  for (const [dx, c] of [[-0.015, P.ochre], [0.015, P.rust], [0, P.charcoal]]) s.push(rod(V(-0.25 + dx, 0.9, Z - 0.25), V(-0.25 + dx * 3, 1.03, Z - 0.24), 0.005, 0.005, c, 3))
  s.push(bx(0.42, 0.16, 0.2, P.blue, 0.72, 0.905, Z - 0.3, [0, -0.2, 0]))
  s.push(bx(0.2, 0.03, 0.04, P.charcoal, 0.72, 1.0, Z - 0.3, [0, -0.2, 0]))
  s.push(bx(0.4, 0.06, 0.24, P.woodDark, 0.2, 0.855, Z - 0.3))
  for (let i = 0; i < 4; i++) {
    s.push(rod(V(0.06 + i * 0.09, 0.88, Z - 0.3), V(0.06 + i * 0.09, 0.98 + (i % 2) * 0.04, Z - 0.3), 0.005, 0.005, P.leaf, 3))
    s.push(bl(0.035, P.leaf, 0.06 + i * 0.09, 1.0 + (i % 2) * 0.04, Z - 0.3))
  }
  // lived-in: binoculars and a thermos on the shelf, a rolled map, a backpack, a ukulele, a hanging plant
  for (const dx of [-0.035, 0.035]) s.push(cy(0.028, 0.11, P.charcoal, -0.42 + dx, 0.88, Z - 0.48, 8, 0.022))
  s.push(bx(0.05, 0.03, 0.03, P.greyDark, -0.42, 0.89, Z - 0.48))
  s.push(cy(0.04, 0.24, P.sage, 0.42, 0.945, Z - 0.5, 8))
  s.push(cy(0.042, 0.05, P.greyPale, 0.42, 1.08, Z - 0.5, 8, 0.03))
  s.push(cy(0.03, 0.6, P.paper, -0.1, 0.855, Z - 0.56, 8, 0.03, [0, 0.3, Math.PI / 2]))
  s.push(bx(0.02, 0.062, 0.062, P.rust, -0.1, 0.855, Z - 0.56, [0, 0.3, 0]))
  // backpack slumped against the cupboard, straps out
  s.push(bl(0.2, P.rust, 0.72, 0.24, Z - 0.92, [0.9, 1.2, 0.6]))
  s.push(bx(0.22, 0.16, 0.06, P.orange, 0.72, 0.18, Z - 1.05, [-0.15, 0, 0]))
  s.push(bx(0.3, 0.05, 0.2, P.woodDark, 0.72, 0.46, Z - 0.92, [0.1, 0, 0]))
  for (const dx of [-0.08, 0.08]) s.push(rod(V(0.72 + dx, 0.42, Z - 0.8), V(0.72 + dx * 1.6, 0.02, Z - 1.18), 0.012, 0.012, P.charcoal, 4))
  // ukulele leaning in the corner by the west wall
  s.push(cy(0.11, 0.06, P.wood, -0.98, 0.16, 2.72, 12, 0.11, [0, 0, Math.PI / 2 - 0.2]))
  s.push(cy(0.085, 0.06, P.wood, -0.95, 0.3, 2.72, 12, 0.085, [0, 0, Math.PI / 2 - 0.2]))
  s.push(cy(0.03, 0.005, P.charcoal, -0.925, 0.26, 2.72, 8, 0.03, [0, 0, Math.PI / 2 - 0.2]))
  s.push(rod(V(-0.95, 0.36, 2.72), V(-1.03, 0.72, 2.72), 0.016, 0.014, P.woodDark, 4))
  s.push(bx(0.03, 0.09, 0.05, P.woodDark, -1.04, 0.76, 2.72, [0, 0, 0.2]))
  // a trailing pothos in a hanging pot by the east window
  s.push(rod(V(0.86, h, 2.6), V(0.86, h - 0.34, 2.6), 0.003, 0.003, P.charcoal, 3))
  s.push(cy(0.08, 0.11, P.orange, 0.86, h - 0.4, 2.6, 8, 0.06))
  for (let i = 0; i < 11; i++) {
    const a = i * 1.9
    const drop = 0.05 + (i % 4) * 0.11
    s.push(bl(0.04, i % 3 ? P.leaf : P.sage, 0.86 + Math.cos(a) * 0.09, h - 0.36 - drop, 2.6 + Math.sin(a) * 0.09, [1, 0.5, 1]))
  }
  // wall clock (stopped) and a thermometer between the fridge and the door
  s.push(cy(0.13, 0.03, P.woodDark, X - 0.03, 1.72, -0.86, 16, 0.13, [0, 0, Math.PI / 2]))
  s.push(cy(0.11, 0.032, P.paper, X - 0.032, 1.72, -0.86, 16, 0.11, [0, 0, Math.PI / 2]))
  s.push(bx(0.006, 0.075, 0.012, P.charcoal, X - 0.05, 1.75, -0.86))
  s.push(bx(0.006, 0.012, 0.06, P.charcoal, X - 0.05, 1.72, -0.835))
  s.push(bx(0.012, 0.3, 0.06, P.cream, X - 0.02, 1.35, -1.08))
  s.push(bx(0.014, 0.16, 0.012, P.rust, X - 0.022, 1.3, -1.08))
  // galley bits: a tea towel on the fridge handle, plates in a rack, mugs on hooks under the cupboard
  s.push(bx(0.012, 0.28, 0.14, P.cream, 0.485, 0.5, -1.36))
  for (const y of [0.42, 0.52]) s.push(bx(0.014, 0.03, 0.142, P.rust, 0.484, y, -1.36))
  for (let i = 0; i < 4; i++) s.push(cy(0.085, 0.008, i % 2 ? P.cream : P.tealPale, 0.9, 0.99, -3.3 + i * 0.03, 10, 0.085, [Math.PI / 2 - 0.15, 0, 0]))
  s.push(bx(0.2, 0.02, 0.18, P.greyDark, 0.9, 0.905, -3.27))
  for (const [z, c] of [[-2.9, P.ochre], [-2.75, P.teal], [-2.6, P.rust]]) {
    s.push(cy(0.038, 0.075, c, 0.77, 1.67, z, 8))
    s.push(bx(0.008, 0.03, 0.008, P.greyDark, 0.77, 1.725, z))
  }
  // a crate of books under the table end, a pair of boots is already by the door
  s.push(bx(0.3, 0.2, 0.36, P.wood, -0.86, 0.1, 0.72))
  ;[P.rust, P.blue, P.cream, P.sage, P.ochre].forEach((c, i) => s.push(bx(0.22, 0.03 + (i % 2) * 0.01, 0.05, c, -0.86, 0.22, 0.58 + i * 0.065, [0.2, 0, Math.PI / 2])))

  // a string of small lamps across the nose
  for (let i = 0; i < 7; i++) {
    const x = -0.9 + i * 0.3
    const y = 2.1 - Math.sin((i / 6) * Math.PI) * 0.12
    g.push(bl(0.028, i % 2 ? '#ffd27a' : '#ff9a55', x, y, Z - 0.06))
    if (i < 6) s.push(rod(V(x, y + 0.02, Z - 0.06), V(x + 0.3, 2.12 - Math.sin(((i + 1) / 6) * Math.PI) * 0.12, Z - 0.06), 0.003, 0.003, P.charcoal, 3))
  }
  // Modest wear follows use: grain and scratches on horizontal timber, scuffs in the aisle.
  const wear = rng(1946)
  for (const [cx, y, cz, width, depth] of [[-0.55, 0.746, 0.1, 0.83, 0.64], [0.8, 0.902, -2.6, 0.56, 1.32]]) {
    for (let i = 0; i < 30; i++) {
      const z = cz + (wear() - 0.5) * depth
      s.push(quad(0.06 + wear() * width * 0.4, 0.002 + wear() * 0.003,
        i % 4 ? '#a58054' : '#745136', cx + (wear() - 0.5) * width * 0.5, y, z, (wear() - 0.5) * 0.04))
    }
  }
  // A faded mug ring on the table, broken rather than a clean decorative circle.
  for (let i = 0; i < 20; i++) if (i % 7 !== 0) {
    const a = i / 20 * Math.PI * 2
    s.push(quad(0.013, 0.003, '#876643', -0.77 + Math.cos(a) * 0.046, 0.747, 0.29 + Math.sin(a) * 0.046, -a))
  }
  for (let i = 0; i < 22; i++) s.push(quad(0.015 + wear() * 0.04, 0.045 + wear() * 0.11,
    i % 3 ? '#aa9270' : '#756248', 0.07 + (wear() - 0.5) * 0.54, 0.009, -3.1 + wear() * 6.3, (wear() - 0.5) * 0.4))
  // Worn cabinet edges, small brass-coloured handles polished by hands.
  for (const z of [-2.95, -2.25]) {
    s.push(bx(0.003, 0.008, 0.47, '#d0af7b', 0.483, 0.716, z))
    s.push(bx(0.032, 0.07, 0.032, '#a58a59', 0.478, 0.6, z + 0.22))
  }
  // Fine seams on the old blanket; the colour is faded, the bedding still cared for.
  for (const x of [-1.075, -0.525]) for (let i = 0; i < 28; i++) s.push(quad(0.003, 0.025, '#cbb994', x, 0.57, -2.9 + i * 0.062))

}

// ------------------------------------------------------------------ B21 lobby
// The front desk (long axis along z, visitors stand on its +x side), centred on (-1, 0): the B21 lobby
// had it first, the B23 ground floor has it now (B23LobbyFable.jsx shifts it into place).
export function receptionDesk(s) {
  // reception desk: long counter, four coloured front panels, a lower visitor shelf
  s.push(bx(1.2, 1.06, 4, P.paper, -1, 0.53, 0))
  s.push(bx(1.4, 0.06, 4.2, P.woodDark, -1, 1.1, 0))
  ;[P.blue, P.rust, P.ochre, P.leaf].forEach((c, i) => s.push(bx(0.03, 0.8, 0.9, c, -0.385, 0.55, -1.5 + i * 1.0)))
  s.push(bx(0.3, 0.04, 4.0, P.wood, -0.25, 0.86, 0))
  // dead monitor facing the receptionist's side: bezel, dark glass, neck and foot (12-09: was a bare slab)
  for (const g of [bx(0.035, 0.34, 0.54, P.greyDark, 0, 0.26, 0), bx(0.006, 0.29, 0.49, P.tealDeep, -0.019, 0.265, 0), bx(0.03, 0.16, 0.07, P.greyDark, 0.03, 0.1, 0), bx(0.2, 0.016, 0.28, P.greyDark, 0.02, 0.008, 0), bx(0.004, 0.02, 0.05, P.greyPale, 0.019, 0.12, 0)]) s.push(xform(g, { rot: [0, 0.2, 0], pos: [-1.25, 1.13, -1.0] }))
  // desk phone: wedge base, handset in its cradle, keypad, a curl of cord
  for (const g of [bx(0.22, 0.05, 0.24, P.greyPale, 0, 0.025, 0, [0, 0, 0.12]), bx(0.05, 0.035, 0.22, P.greyDark, -0.075, 0.07, 0, [0, 0, 0.12]), bx(0.06, 0.03, 0.05, P.greyDark, -0.075, 0.062, -0.09), bx(0.06, 0.03, 0.05, P.greyDark, -0.075, 0.062, 0.09), bx(0.1, 0.006, 0.12, P.charcoal, 0.04, 0.062, 0.02, [0, 0, 0.12]), bx(0.1, 0.02, 0.05, P.tealPale, 0.04, 0.066, -0.08, [0, 0, 0.12])]) s.push(xform(g, { rot: [0, -0.3, 0], pos: [-1.0, 1.13, 0.2] }))
  for (let i = 0; i < 6; i++) s.push(cy(0.012, 0.012, P.greyDark, -1.12 - i * 0.012, 1.14, 0.32 + i * 0.018, 6))
  s.push(cy(0.07, 0.16, P.tealPale, -0.9, 1.21, -0.5, 8)) // pen pot
  s.push(bx(0.5, 0.05, 0.12, P.cream, -0.8, 1.155, 1.75)) // "sign in" tent card
  chair(s, -2.0, -0.8, 1.2, P.greyDark)
  chair(s, -2.2, 0.9, 0, P.greyDark, true)
}

function buildLobby(s, g, sun) {
  const { w, d, h } = ROOMS.lobby
  const X = w / 2
  const Z = d / 2
  // terrazzo: a pale field, a darker border and the four company dots inlaid by the door
  s.push(quad(w - 1.2, d - 1.2, P.sand, 0, 0.004, 0))
  for (let i = -3; i <= 3; i++) s.push(quad(0.04, d - 1.2, P.grey, i * 2, 0.008, 0))
  for (let j = -2; j <= 2; j++) s.push(quad(w - 1.2, 0.04, P.grey, 0, 0.008, j * 2))
  ;[P.blue, P.rust, P.ochre, P.leaf].forEach((c, i) => {
    s.push(xform(paint(new THREE.CircleGeometry(0.55, 20), c), { rot: [-Math.PI / 2, 0, 0], pos: [4.2, 0.012, -1.95 + i * 1.3] }))
  })
  sun.push(ceil(w, d, '#d6cfbd', 0, h - 0.31, 0))
  // sun through the glass front
  for (const z of [-3.6, -1.2, 1.2, 3.6]) sun.push(xform(paint(new THREE.PlaneGeometry(3.4, 1.9), '#ffe0a8'), { rot: [-Math.PI / 2, 0, 0.18], pos: [5.2, 0.016, z + 0.3] }))

  // glass front (+x): white steel grid in front of the bright pane, door frame in the middle
  for (let z = -Z + 0.5; z <= Z - 0.4; z += 1.5) s.push(bx(0.14, 4.8, 0.12, P.steel, X - 0.1, 2.5, z))
  for (const y of [0.12, 1.65, 3.2, 4.85]) s.push(bx(0.12, 0.12, d - 1, P.steel, X - 0.1, y, 0))
  s.push(bx(0.2, 2.5, 0.14, P.greyPale, X - 0.12, 1.25, -0.95))
  s.push(bx(0.2, 2.5, 0.14, P.greyPale, X - 0.12, 1.25, 0.95))
  s.push(bx(0.2, 0.14, 2.04, P.greyPale, X - 0.12, 2.5, 0))
  s.push(bx(0.06, 0.06, 0.8, P.greyDark, X - 0.2, 1.05, -0.45))
  s.push(bx(0.06, 0.06, 0.8, P.greyDark, X - 0.2, 1.05, 0.45))
  s.push(quad(1.4, 2.2, P.tealDeep, X - 1.0, 0.014, 0))
  // upper wall above the glass, a mezzanine edge with railing along the back and sides
  s.push(bx(0.16, 0.9, d, P.cream, X - 0.08, 5.5, 0))
  for (const sz of [-1, 1]) {
    s.push(bx(w, 0.3, 0.5, P.cream, 0, 3.25, sz * (Z - 0.25)))
    s.push(bx(w, 0.05, 0.05, P.steel, 0, 4.35, sz * (Z - 0.48)))
    for (let x = -X + 0.5; x < X; x += 1.25) s.push(bx(0.04, 1.0, 0.04, P.steel, x, 3.88, sz * (Z - 0.48)))
    s.push(bx(w, 0.03, 0.03, P.steel, 0, 3.85, sz * (Z - 0.48)))
  }
  // coloured accent wall behind the screen, base boards
  s.push(bx(0.04, h, 2.2, P.purple, -X + 0.03, h / 2, -4.8))
  s.push(bx(0.04, h, 2.2, P.ochre, -X + 0.03, h / 2, 4.8))
  s.push(bx(0.06, 0.16, d, P.greyDark, -X + 0.04, 0.08, 0))
  for (const sz of [-1, 1]) s.push(bx(w, 0.16, 0.06, P.greyDark, 0, 0.08, sz * (Z - 0.04)))
  // ceiling: beams and round pendant lamps on long rods
  for (let x = -6; x <= 6; x += 3) s.push(bx(0.2, 0.3, d, P.steel, x, h - 0.15, 0))
  for (const [x, z, drop] of [[-3.5, -2.5, 1.6], [-3.5, 2.5, 2.0], [0.5, -3, 2.2], [0.5, 3, 1.5], [3.8, 0, 1.9]]) {
    s.push(rod(V(x, h, z), V(x, h - drop, z), 0.012, 0.012, P.charcoal, 4))
    s.push(bl(0.32, P.paper, x, h - drop - 0.25, z, [1, 0.8, 1]))
    g.push(bl(0.2, '#fff0cf', x, h - drop - 0.4, z, [1, 0.3, 1]))
  }

  receptionDesk(s)

  // waiting corner: two low sofas, a table, magazines, a floor lamp
  const sofa = (x, z, ry, c) => {
    const parts = [bx(1.9, 0.36, 0.8, c, 0, 0.3, 0), bx(1.9, 0.5, 0.2, c, 0, 0.62, -0.32), bx(0.2, 0.3, 0.8, c, -0.86, 0.6, 0), bx(0.2, 0.3, 0.8, c, 0.86, 0.6, 0), bx(1.8, 0.1, 0.7, P.charcoal, 0, 0.08, 0)]
    for (const p of parts) s.push(xform(p, { rot: [0, ry, 0], pos: [x, 0, z] }))
  }
  sofa(3.2, 4.6, Math.PI, P.teal)
  sofa(5.4, 3.1, -Math.PI / 2, P.orange)
  s.push(cy(0.5, 0.05, P.woodDark, 3.4, 0.4, 3.0, 14))
  s.push(cy(0.05, 0.4, P.greyDark, 3.4, 0.2, 3.0, 6))
  s.push(bx(0.3, 0.015, 0.4, P.rust, 3.3, 0.435, 2.95, [0, 0.4, 0]))
  s.push(bx(0.3, 0.015, 0.4, P.cream, 3.55, 0.44, 3.1, [0, -0.3, 0]))
  s.push(quad(4.2, 3.2, P.tealPale, 3.8, 0.01, 3.4))
  s.push(quad(3.8, 2.8, P.cream, 3.8, 0.012, 3.4))
  // big planters by the glass, one alive and climbing, one dried out
  plant(s, 6.9, 5.1, { h: 2.2, r: 0.38, pot: P.steel })
  plant(s, 6.9, -5.1, { h: 1.8, r: 0.38, pot: P.steel, dry: true })
  plant(s, -6.9, 5.2, { h: 1.4, r: 0.3, pot: P.rust, dry: true })
  // ivy that came in through a broken pane and runs along the floor
  for (let i = 0; i < 9; i++) {
    s.push(bl(0.2 + (i % 3) * 0.06, i % 2 ? P.leaf : P.sage, 7.5 - i * 0.22 - (i % 2) * 0.2, 0.1 + (i % 3) * 0.05, 3.2 + i * 0.25, [1, 0.5, 1]))
  }
  for (let i = 0; i < 6; i++) s.push(bl(0.18, i % 2 ? P.leaf : P.sage, X - 0.2, 0.5 + i * 0.5, 3.6 + (i % 2) * 0.35, [0.4, 1, 1]))

  // the display racks that fell over, and what was on them
  for (let i = 0; i < 3; i++) {
    const ry = 0.2 * i
    const parts = [bx(2.2, 0.06, 0.5, P.greyPale, 0, 0, 0), bx(0.05, 0.4, 0.5, P.greyDark, -1.08, 0.2, 0), bx(0.05, 0.4, 0.5, P.greyDark, 1.08, 0.2, 0), bx(2.2, 0.03, 0.03, P.greyDark, 0, 0.4, 0.22)]
    for (const p of parts) s.push(xform(p, { rot: [0, ry, 0.3], pos: [2 + i * 0.6, 0.22, -3.5 + i * 0.2] }))
  }
  for (let i = 0; i < 9; i++) s.push(quad(0.22, 0.3, [P.rust, P.teal, P.ochre, P.paper][i % 4], 1.2 + ((i * 37) % 30) / 10, 0.02 + i * 0.001, -2.6 + ((i * 53) % 14) / 10, i))
  // stanchions, one down
  for (const [x, z] of [[0.6, -1.6], [0.6, 1.6]]) {
    s.push(cy(0.16, 0.03, P.greyDark, x, 0.015, z, 10))
    s.push(cy(0.025, 0.95, P.ochre, x, 0.5, z, 6))
    s.push(bl(0.05, P.ochre, x, 0.99, z))
  }
  s.push(cy(0.025, 0.95, P.ochre, 0.9, 0.04, 0.2, 6, 0.025, [Math.PI / 2, 0, 0.3]))
  s.push(rod(V(0.6, 0.9, -1.6), V(0.7, 0.05, -0.4), 0.012, 0.012, P.rust, 4))
  leaves(s, 6.2, 0.2, 26, 3.4, 3)
  leaves(s, 2.5, -1, 10, 5, 5)
}

// ------------------------------------------------------------------ B23 2F office
const SCREEN = '#8d9690' // the one screen fabric, a tired grey-green
function deskParts(item, cleared = false) {
  const p = []
  p.push(bx(2.2, 0.05, 1, '#e3d2ac', 0, 0.74, 0)) // maple laminate, gone a little yellow
  p.push(bx(2.21, 0.052, 0.02, P.wood, 0, 0.74, 0.5)) // edge band, front and both ends
  for (const x of [-1.1, 1.1]) p.push(bx(0.02, 0.052, 1, P.wood, x, 0.74, 0))
  p.push(bx(2.2, 0.03, 0.03, P.greyPale, 0, 0.7, 0.47))
  // cable grommet, and the pale patch where a second monitor stood for years
  p.push(cy(0.035, 0.004, P.charcoal, -0.7, 0.767, -0.3, 8))
  if (!cleared) p.push(xform(paint(new THREE.PlaneGeometry(0.3, 0.2), '#efe2c4'), { rot: [-Math.PI / 2, 0, 0.1], pos: [-0.55, 0.7665, -0.18] }))
  for (const x of [-1.04, 1.04]) {
    p.push(bx(0.05, 0.72, 0.06, P.greyDark, x, 0.36, -0.42))
    p.push(bx(0.05, 0.72, 0.06, P.greyDark, x, 0.36, 0.42))
    p.push(bx(0.05, 0.05, 0.9, P.greyDark, x, 0.05, 0))
  }
  // drawer pedestal
  p.push(bx(0.42, 0.56, 0.6, P.greyPale, 0.76, 0.3, 0.12))
  for (const y of [0.16, 0.34, 0.5]) p.push(bx(0.36, 0.14, 0.02, P.sand, 0.76, y, 0.43))
  // monitor on a stand, dead
  p.push(bx(0.62, 0.4, 0.04, P.charcoal, 0, 1.03, -0.35))
  p.push(bx(0.56, 0.34, 0.01, P.black, 0, 1.03, -0.325))
  p.push(bx(0.06, 0.2, 0.04, P.greyDark, 0, 0.84, -0.37))
  p.push(bx(0.26, 0.02, 0.18, P.greyDark, 0, 0.775, -0.35))
  // low screen at the back of the desk, in the team colour
  p.push(bx(2.3, 0.55, 0.06, SCREEN, 0, 1.05, -0.47)) // every desk screen is the same fabric now (Shuyang 12-14); `item` colours the team's bunting and chairs
  p.push(bx(2.3, 0.72, 0.04, P.greyPale, 0, 0.42, -0.47))
  // the screen's frame: cap rail, end posts, the seams between its three fabric panels
  p.push(bx(2.34, 0.03, 0.075, P.greyPale, 0, 1.335, -0.47))
  for (const x of [-1.16, 1.16]) p.push(bx(0.03, 0.6, 0.075, P.greyPale, x, 1.05, -0.47))
  for (const x of [-0.385, 0.385]) p.push(bx(0.012, 0.54, 0.066, P.greyDark, x, 1.05, -0.47))
  return p
}

// A cleared desk: no monitor, no chair (the movers took them), cable stubs, clean prints in the dust.
const FADED = ['#b9ad8c', '#a9b3a6', '#b7a79a', '#a3adb3', '#b3ab9d', '#aeb0a0']

export function emptyDesk(k) {
  const p = []
  p.push(bx(2.2, 0.05, 1, '#dccba6', 0, 0.74, 0))
  p.push(bx(2.21, 0.052, 0.02, P.wood, 0, 0.74, 0.5))
  for (const x of [-1.1, 1.1]) p.push(bx(0.02, 0.052, 1, P.wood, x, 0.74, 0))
  for (const x of [-1.04, 1.04]) {
    p.push(bx(0.05, 0.72, 0.06, P.greyDark, x, 0.36, -0.42))
    p.push(bx(0.05, 0.72, 0.06, P.greyDark, x, 0.36, 0.42))
    p.push(bx(0.05, 0.05, 0.9, P.greyDark, x, 0.05, 0))
  }
  // pedestal: the drawers were emptied, on some desks one was left pulled out
  p.push(bx(0.42, 0.56, 0.6, P.greyPale, 0.76, 0.3, 0.12))
  for (const [i, y] of [0.16, 0.34, 0.5].entries()) p.push(bx(0.36, 0.14, 0.02, P.sand, 0.76, y, k % 5 === i ? 0.62 : 0.43))
  if (k % 5 < 3) p.push(bx(0.36, 0.02, 0.2, P.greyDark, 0.76, [0.1, 0.28, 0.44][k % 5], 0.52))
  // the low screen at the back, its colour gone to the same tired grey as its neighbours
  p.push(bx(2.3, 0.55, 0.06, SCREEN, 0, 1.05, -0.47))
  p.push(bx(2.3, 0.72, 0.04, P.greyPale, 0, 0.42, -0.47))
  p.push(bx(2.34, 0.03, 0.075, P.greyPale, 0, 1.335, -0.47))
  for (const x of [-1.16, 1.16]) p.push(bx(0.03, 0.6, 0.075, P.greyPale, x, 1.05, -0.47))
  // dust over the top, with the clean prints of a monitor foot and a keyboard
  p.push(quad(2.16, 0.96, '#cdbd98', 0, 0.7665, 0))
  p.push(quad(0.27, 0.19, '#e6d7b2', -0.05 + (k % 3) * 0.12, 0.767, -0.3))
  p.push(quad(0.46, 0.16, '#e2d3ae', (k % 4) * 0.08 - 0.1, 0.767, 0.14, ((k % 3) - 1) * 0.06))
  // cable grommet with the stubs of what was unplugged
  p.push(cy(0.035, 0.004, P.charcoal, -0.7, 0.768, -0.3, 8))
  p.push(pipe([V(-0.7, 0.75, -0.3), V(-0.69, 0.81, -0.29), V(-0.62, 0.79, -0.24 + (k % 3) * 0.04), V(-0.52, 0.772, -0.2)], 0.006, P.charcoal, 8, 4))
  if (k % 2) p.push(pipe([V(-0.71, 0.75, -0.31), V(-0.74, 0.8, -0.3), V(-0.82, 0.775, -0.22)], 0.005, P.greyPale, 6, 4))
  // the movers' tag: a strip of blue tape on the corner
  if (k % 3 !== 1) p.push(quad(0.14, 0.045, '#4f78a6', 0.9, 0.7675, 0.4, 0.2))
  return p
}

function buildOffice(s, g, sun) {
  const { w, d, h } = ROOMS.office
  const X = w / 2
  const Z = d / 2
  // carpet tiles in two warm greys (like the reference photo) with a walkway band down the middle
  // (the two tiles at the slide well in the north-west corner are left out or cut to fit: B23_F1.well)
  for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) if ((i * 3 + j * 5) % 4 === 0 && !(i < 2 && j < 2)) s.push(quad(2, 2, '#5e5a4e', -X + 1 + i * 2, 0.005, -Z + 1 + j * 2))
  s.push(quad(1, 2, '#5e5a4e', -5.5, 0.005, -3), quad(1, 0.7, '#5e5a4e', -6.5, 0.005, -2.35))
  s.push(quad(w - 2.4, 1.3, P.sand, -1.2, 0.007, 0.1))
  // ceiling grid with lit and dead panels; a couple of tiles have dropped
  for (let x = -8; x <= 8; x += 2) s.push(bx(0.05, 0.03, d, P.greyPale, x, h - 0.015, 0))
  for (let z = -4; z <= 4; z += 2) s.push(bx(w, 0.03, 0.05, P.greyPale, 0, h - 0.015, z))
  for (const [x, z, on] of [[-5, -1, 1], [-1, -1, 1], [3, -1, 0], [-5, 3, 0], [-1, 3, 1], [3, 3, 1], [7, 1, 0]]) {
    s.push(bx(1.2, 0.04, 0.6, P.greyPale, x, h - 0.03, z))
    ;(on ? g : s).push(bx(1.1, 0.01, 0.5, on ? '#fff1d2' : P.grey, x, h - 0.055, z))
  }
  // the ceiling tiles' daylight, the blinds and the sun on the carpet are in OfficeLightFable.jsx
  s.push(bx(1.9, 0.04, 1.9, P.charcoal, 3, h + 0.01, 5))
  s.push(bx(1.2, 0.04, 0.9, P.paper, 2.6, 0.03, 4.9, [0, 0.4, 0]))
  s.push(bx(0.7, 0.04, 0.9, P.paper, 3.5, 0.05, 4.4, [0.06, -0.7, 0]))
  for (let i = 0; i < 3; i++) s.push(rod(V(2.6 + i * 0.3, h, 4.8 + i * 0.1), V(2.5 + i * 0.35, h - 0.5 - i * 0.2, 4.9), 0.01, 0.01, P.charcoal, 3))

  // window wall (north): mullions, sill, radiator shelf (blinds: OfficeLightFable.jsx)
  for (let x = -8; x <= 8; x += 2) s.push(bx(0.1, 1.7, 0.1, P.steel, x, 1.8, -Z + 0.06))
  s.push(bx(w - 2, 0.08, 0.1, P.steel, 0, 2.62, -Z + 0.06))
  // the sill and the cladding under it stop either side of the bay at x -5: that bay is the door to
  // the B22 footbridge (BridgeDoorFable.jsx), its mullions run to the floor as the door's jambs
  for (const [xa, xb] of [[-X + 0.9, -6.05], [-3.95, X - 0.9]]) {
    s.push(bx(xb - xa, 0.06, 0.3, P.paper, (xa + xb) / 2, 0.98, -Z + 0.16))
    s.push(bx(xb - xa, 0.95, 0.2, P.greyPale, (xa + xb) / 2, 0.48, -Z + 0.12))
  }
  for (const x of [-6, -4]) s.push(bx(0.1, 0.95, 0.1, P.steel, x, 0.475, -Z + 0.06))
  for (const x of [-6.05, -3.95]) s.push(bx(0.02, 0.98, 0.3, P.paper, x, 0.5, -Z + 0.16)) // end caps of the cladding
  // base boards and an accent stripe on the long back wall
  // (both stop at the opening into the hall of cleared desks, x OFFICE_HALL.x0..x1)
  // (the long back wall is gone, 12-14: the floor runs on to the meeting rooms' glass, OfficeHallFable.jsx)
  s.push(bx(0.05, 0.12, d, P.greyDark, -X + 0.03, 0.06, 0))

  // six desks: one colour per person
  const team = [[-5, -2, P.ochre], [0, -2, P.rust], [5, -2, P.teal], [-5, 2.2, P.blue], [0, 2.2, P.purple], [5, 2.2, P.sage]]
  for (const [x, z, c] of team) for (const p of deskParts(c, x === 5 && z === -2)) s.push(xform(p, { pos: [x, 0, z] }))
  chair(s, -5.2, -1.1, 0.3, P.ochre)
  chair(s, 0.3, -1.05, -0.5, P.rust)
  chair(s, 5.0, -1.3, Math.PI, P.teal) // Asha's: pushed in square under the desk she wiped clean, its back out to the aisle (Shuyang 12-14: it stood the wrong way round, back through the desk)
  chair(s, -4.7, 3.1, 0.1, P.blue)
  chair(s, 0.1, 3.15, 3.0, P.purple)
  chair(s, 5.3, 3.3, -0.8, P.sage)
  // what each of them left: a straw hat, drumsticks, a phone, a keyboard, a book (Asha's desk: nothing)
  s.push(...strawHat(-4.5, 0.772, -1.9))
  s.push(rod(V(0.3, 0.785, -2.05), V(0.7, 0.785, -1.8), 0.012, 0.007, P.wood, 5))
  s.push(rod(V(0.32, 0.785, -1.78), V(0.72, 0.8, -1.95), 0.012, 0.007, P.wood, 5))
  s.push(bx(0.08, 0.012, 0.15, P.charcoal, -4.6, 0.772, 2.0, [0, 0.4, 0]))
  s.push(bx(0.46, 0.03, 0.16, P.charcoal, 0, 0.785, 2.35))
  // Olu's swimming book, left open face up (12-14 playtest: Dimitri says "open", the model was shut)
  s.push(bx(0.52, 0.012, 0.33, P.blue, 5.4, 0.772, 2.3))
  for (const sx of [-1, 1]) s.push(bx(0.246, 0.03, 0.31, P.paper, 5.4 + sx * 0.126, 0.795, 2.3, [0, 0, sx * 0.03]))
  // ordinary desk life: mugs, paper trays, a desk plant, a headset. None of it on Asha's desk by the
  // window (5, -2): the script (3-1 item 5) has it cleared, only the TODO note on the monitor (Rooms.jsx);
  // user 12-11: no glass and no pale second-monitor mark either
  for (const [x, z, c] of [[-5.7, -1.8, P.rust], [-0.6, -1.7, P.teal], [-5.6, 2.5, P.ochre], [0.7, 2.6, P.sage]]) s.push(cy(0.04, 0.09, c, x, 0.81, z, 8))
  for (const [x, z] of [[-0.7, -2.2], [4.3, 2.0], [-5.8, 2.0]]) {
    s.push(bx(0.26, 0.06, 0.34, P.greyDark, x, 0.795, z))
    s.push(bx(0.22, 0.02, 0.3, P.paper, x, 0.83, z, [0, 0.1, 0]))
  }
  deskPlant(s, -5.72, -2.22, true) // the one with Jiho Seo's tag in it (names.js planttag); was on Asha's desk until 12-11
  deskPlant(s, -0.78, 1.93, true)
  // sticky notes on the screens
  for (const [x, z, c] of [[-5.5, -2.435, P.ochre], [-5.2, -2.435, P.orange], [0.6, -2.435, P.ochre], [4.5, 1.765, P.tealPale], [0.5, 1.765, P.orange], [-0.2, 1.765, P.ochre]]) s.push(bx(0.09, 0.09, 0.005, c, x, 1.12 + ((x * 10) % 3) * 0.04, z))

  // whiteboard frame and tray on the west wall; a sofa and bean bag under it
  s.push(bx(0.03, 1.5, 3.1, P.greyPale, -X + 0.09, 1.6, 0))
  s.push(bx(0.1, 0.03, 2.6, P.greyPale, -X + 0.15, 0.86, 0))
  for (const [z, c] of [[-0.6, P.blue], [-0.4, P.rust], [0.5, P.leaf]]) s.push(bx(0.02, 0.02, 0.12, c, -X + 0.16, 0.885, z))
  s.push(bl(0.45, P.orange, -7.7, 0.3, 0.9, [1, 0.6, 1])) // out of the slide well's corner (12-14)
  s.push(bl(0.4, P.teal, -7.4, 0.26, 3.8, [1, 0.6, 1]))
  // shelves on the back wall with binders and boxes, a recycling bin, a water cooler
  bookcase(s, -6, Z + 2.05, 11)
  bookcase(s, -3.2, Z + 2.05, 29)
  snackRack(s, -X + 0.24, 3.55)
  s.push(cy(0.2, 0.5, P.blue, 3.25, 0.25, Z + 1.9, 10, 0.24)) // (the water cooler stands in the hall now)
  // a round meeting table by the windows on the east side, chairs pushed back
  s.push(cy(0.7, 0.05, P.wood, 5.6, 0.74, -4.4, 16))
  s.push(cy(0.06, 0.72, P.greyDark, 5.6, 0.37, -4.4, 6))
  s.push(cy(0.35, 0.03, P.greyDark, 5.6, 0.02, -4.4, 10))
  chair(s, 4.6, -4.3, 1.4, P.greyDark)
  chair(s, 6.1, -3.4, -2.6, P.greyDark)

  // stairwell partition: door frame, exit sign, a notice board
  s.push(bx(0.06, 2.1, 0.1, P.greyDark, 7.38, 1.05, 3.1))
  s.push(bx(0.06, 0.1, 1.2, P.greyDark, 7.38, 2.15, 3.65))
  g.push(bx(0.03, 0.16, 0.42, '#7fe0a0', 7.37, 2.4, 3.65))
  s.push(bx(0.03, 0.9, 1.3, P.tan, 7.38, 1.6, -1.5))
  for (const [z, y, c] of [[-1.9, 1.75, P.paper], [-1.5, 1.55, P.ochre], [-1.15, 1.8, P.tealPale], [-1.6, 1.3, P.paper]]) s.push(bx(0.01, 0.26, 0.2, c, 7.36, y, z))
  // printer with a sheet stuck in the tray, paper boxes beside it (moved out of the stairwell 12-06)
  s.push(bx(0.9, 0.7, 0.7, P.greyPale, 6.95, 0.35, -5.3))
  s.push(bx(0.8, 0.3, 0.6, P.paper, 6.95, 0.85, -5.3))
  s.push(bx(0.5, 0.03, 0.3, P.charcoal, 6.95, 1.0, -5.35))
  s.push(bx(0.36, 0.01, 0.3, P.paper, 6.95, 0.78, -4.9, [0.25, 0, 0]))
  g.push(bx(0.03, 0.02, 0.01, '#ffb040', 7.25, 0.92, -4.99))
  s.push(bx(0.4, 0.26, 0.3, P.tan, 6.3, 0.13, -5.5))
  s.push(bx(0.4, 0.26, 0.3, P.tan, 6.25, 0.39, -5.52, [0, 0.2, 0]))
  // the stairwell behind the partition: one straight flight along the east wall, down to the B23 lobby
  // (ROOMS.b23f1, 3.4 m below; OFFICE_STAIR is the hole in this floor, layout.js B23_F1.stair the ramp)
  {
    const { x0, x1, z0, z1 } = OFFICE_STAIR
    const n = B23_F1.stair.steps
    const rise = -B23_F1.y / n
    const run = (z1 - B23_F1.stair.foot[2]) / n
    const xm = (x0 + x1) / 2
    for (let i = 0; i < n - 1; i++) {
      // step i counts down from the landing; each is a tread on a riser
      const y = -rise * (i + 1)
      const z = z1 - run * (i + 0.5)
      s.push(bx(x1 - x0, 0.04, run + 0.02, i % 2 ? P.grey : P.greyPale, xm, y, z))
      s.push(bx(x1 - x0, rise, 0.03, P.greyDark, xm, y - rise / 2, z + run / 2))
      s.push(bx(x1 - x0, 0.012, 0.04, P.ochre, xm, y + 0.027, z + run / 2 - 0.03))
    }
    s.push(bx(x1 - x0, rise, 0.03, P.greyDark, xm, B23_F1.y + rise / 2, z1 - run * (n - 1)))
    // the two stringers the treads sit on, and the slab edge round the opening
    const zf = B23_F1.stair.foot[2]
    const len = Math.hypot(z1 - zf, B23_F1.y)
    const tilt = -Math.atan2(-B23_F1.y, z1 - zf)
    for (const x of [x0 - 0.02, x1 + 0.01]) s.push(bx(0.05, 0.26, len, P.steel, x, B23_F1.y / 2 - 0.16, (z1 + zf) / 2, [tilt, 0, 0]))
    s.push(bx(0.06, 0.2, z1 - z0, P.greyPale, x0 - 0.03, -0.1, (z0 + z1) / 2))
    s.push(bx(x1 - x0 + 0.1, 0.2, 0.06, P.greyPale, xm, -0.1, z0 - 0.03))
    // balusters and a handrail on the open side all the way down, a rail on the wall side
    const at = (z) => -((z1 - z) / (z1 - zf)) * -B23_F1.y
    for (let z = z0 - 0.35; z > zf; z -= run * 2) s.push(rod(V(x0 - 0.04, at(z), z), V(x0 - 0.04, at(z) + 0.95, z), 0.014, 0.014, P.steel, 5))
    s.push(rod(V(x0 - 0.04, at(z0) + 0.95, z0), V(x0 - 0.04, B23_F1.y + 0.95, zf), 0.025, 0.025, P.ochre, 5))
    s.push(rod(V(x0 - 0.04, B23_F1.y, zf - 0.05), V(x0 - 0.04, B23_F1.y + 0.97, zf - 0.05), 0.03, 0.03, P.steel, 6))
    s.push(rod(V(x1 - 0.05, 0.95, z1 - 0.1), V(x1 - 0.05, B23_F1.y + 0.95, zf), 0.02, 0.02, P.ochre, 5))
    // guard rail round the opening on this floor (west side and north end)
    for (let z = z0; z <= z1 - 0.2; z += 0.55) s.push(rod(V(x0 - 0.04, 0, z), V(x0 - 0.04, 1.0, z), 0.018, 0.018, P.steel, 5))
    s.push(rod(V(x0 - 0.04, 1.0, z0 - 0.02), V(x0 - 0.04, 1.0, z1 - 0.2), 0.025, 0.025, P.ochre, 5))
    s.push(rod(V(x0 - 0.04, 0.5, z0 - 0.02), V(x0 - 0.04, 0.5, z1 - 0.2), 0.012, 0.012, P.steel, 4))
    s.push(rod(V(x0 - 0.04, 1.0, z0 - 0.02), V(x1, 1.0, z0 - 0.02), 0.025, 0.025, P.ochre, 5))
    s.push(rod(V(x0 - 0.04, 0.5, z0 - 0.02), V(x1, 0.5, z0 - 0.02), 0.012, 0.012, P.steel, 4))
    // the strip north of the opening is closed off: a wall with a fire-hose cabinet
    // its west end stops inside the partition (x 7.4–7.6): ending flush with the partition's face drew a
    // flickering vertical seam beside the OKR poster (user 12-07, z-fighting)
    s.push(bx(x1 + 0.05 - 7.5, 3.18, 0.08, P.paper, (x1 + 0.05 + 7.5) / 2, 1.59, z0 - 0.5))
    s.push(bx(0.5, 0.7, 0.1, P.rust, x0 + 0.2, 1.3, z0 - 0.44))
    // nosing strip at the top step
    s.push(bx(x1 - x0, 0.012, 0.06, P.ochre, xm, 0.008, z1 + 0.03))
  }
  leaves(s, 6.5, 5.2, 12, 2.2, 7)
  // 12-14: the team's desks stand butted together now (layout.js deskShift). Everything above was laid
  // out round the old desk spots, so each small thing that stood on or by a desk moves with its desk.
  for (const list of [s, g]) {
    for (const part of list) {
      part.computeBoundingBox()
      const b = part.boundingBox
      if (b.max.y < 0.02 || b.max.y > 2.0 || b.max.x - b.min.x > 2.6 || b.max.z - b.min.z > 2.6) continue
      const dx = deskShift((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2)
      if (dx) part.translate(dx, 0, 0)
    }
  }
  // colour for the team now that the screens are all one grey: a string of little flags along the top
  // of each row's screens, in the six desk colours, a couple missing
  {
    const cols = [P.ochre, P.rust, P.teal, P.blue, P.purple, P.sage]
    for (const [zf, skip] of [[-2 - 0.47 + 0.04, 99], [2.2 - 0.47 + 0.04, -5.6]]) {
      s.push(rod(V(-6.72, 1.325, zf), V(-0.08, 1.325, zf), 0.004, 0.004, P.paper, 3))
      for (let i = 0; i < 30; i++) {
        const x = -6.6 + i * 0.22
        if (i % 11 === 7 || Math.abs(x - skip) < 0.32) continue
        s.push(xform(paint(new THREE.ConeGeometry(0.07, 0.14, 3).toNonIndexed(), cols[(i * 5 + (zf > 0 ? 2 : 0)) % 6]), { scale: [1, 1, 0.08], rot: [Math.PI, 0, ((i % 3) - 1) * 0.08], pos: [x, 1.25, zf + 0.004] }))
      }
    }
  }
  // the block of cleared desks beside the team's
  OFFICE_EMPTY.forEach(([x, z], k) => { for (const p of emptyDesk(k + 2)) s.push(xform(p, { pos: [x, 0, z] })) })
}

// ------------------------------------------------------------------ B23 basement
function rackParts() {
  const p = []
  p.push(bx(0.8, 2, 1, P.charcoal, 0, 1, 0))
  p.push(bx(0.72, 1.86, 0.02, P.black, 0, 1.0, 0.505))
  for (let i = 0; i < 9; i++) {
    const y = 0.2 + i * 0.2
    p.push(bx(0.66, 0.15, 0.02, i % 4 === 3 ? P.greyDark : '#3a4144', 0, y, 0.515))
    p.push(bx(0.2, 0.03, 0.01, P.black, -0.18, y, 0.527))
  }
  p.push(bx(0.84, 0.05, 1.04, P.greyDark, 0, 2.02, 0))
  for (const x of [-0.38, 0.38]) p.push(bx(0.03, 1.9, 0.03, P.greyDark, x, 1.0, 0.52))
  return p
}

function buildBasement(s, g) {
  const { w, d, h } = ROOMS.basement
  const X = w / 2
  const Z = d / 2
  // raised floor tiles, a few lifted; yellow hazard line around the live machine
  for (let x = -6; x <= 6; x += 1) s.push(quad(0.03, d, P.greyDark, x + 0.5, 0.005, 0))
  for (let z = -4; z <= 4; z += 1) s.push(quad(w, 0.03, P.greyDark, 0, 0.005, z + 0.5))
  s.push(bx(0.98, 0.04, 0.98, P.grey, 0.5, 0.06, 3, [0.08, 0.3, 0.05]))
  s.push(quad(0.96, 0.96, P.black, 1, 0.008, 3))
  for (let i = 0; i < 9; i++) s.push(quad(0.3, 0.1, i % 2 ? P.ochre : P.charcoal, 1.55 + i * 0.3, 0.01, -2.75))
  for (let i = 0; i < 5; i++) s.push(quad(0.1, 0.3, i % 2 ? P.ochre : P.charcoal, 1.45, 0.01, -2.9 - i * 0.3))

  // the two rows of dark racks
  for (const z of [-2, 1.6]) for (const x of [-5, -4, -3, -2, -1]) for (const p of rackParts()) s.push(xform(p, { pos: [x, 0, z] }))
  // the one machine that never went off: an old desktop on a small desk by the head of the cot (script 3-5).
  // The monitor is turned towards the cot; its text, the sticky note and the power LED are in Rooms.jsx (DESKTOP).
  {
    const { x, z, top, yaw, mon, pc } = DESKTOP
    s.push(bx(1.2, 0.04, 0.62, P.wood, x, top - 0.02, z))
    s.push(bx(1.1, 0.1, 0.02, P.woodDark, x, top - 0.09, z + 0.27))
    for (const dx of [-0.55, 0.55]) for (const dz of [-0.26, 0.26]) s.push(bx(0.045, top - 0.04, 0.045, P.greyDark, x + dx, (top - 0.04) / 2, z + dz))
    s.push(bx(1.06, 0.02, 0.02, P.greyDark, x, 0.16, z - 0.26))
    // tower case: beige, a drive bay, a floppy slot, vents; standing at the west end of the desk
    s.push(bx(0.2, 0.42, 0.44, P.sand, pc[0], top + 0.21, pc[2]))
    s.push(bx(0.16, 0.035, 0.006, P.greyPale, pc[0], top + 0.36, pc[2] + 0.222))
    s.push(bx(0.16, 0.035, 0.006, P.greyPale, pc[0], top + 0.31, pc[2] + 0.222))
    s.push(bx(0.1, 0.008, 0.007, P.charcoal, pc[0], top + 0.255, pc[2] + 0.222))
    for (let i = 0; i < 4; i++) s.push(bx(0.14, 0.008, 0.007, P.tan, pc[0], top + 0.05 + i * 0.022, pc[2] + 0.222))
    s.push(bx(0.03, 0.03, 0.008, P.greyPale, pc[0] + 0.05, top + 0.2, pc[2] + 0.222))
    // monitor: thick bezel, a neck and a foot, turned towards the cot
    const m = (w, hh, dd, c, lx, y, lz) => xform(box(w, hh, dd, c), { rot: [0, yaw, 0], pos: [mon[0] + Math.cos(yaw) * lx + Math.sin(yaw) * lz, y, mon[2] - Math.sin(yaw) * lx + Math.cos(yaw) * lz] })
    s.push(m(0.7, 0.5, 0.06, P.greyPale, 0, mon[1], -0.035))
    s.push(m(0.36, 0.3, 0.1, P.grey, 0, mon[1], -0.1))
    s.push(m(0.08, 0.1, 0.05, P.grey, 0, top + 0.06, -0.09))
    s.push(m(0.3, 0.025, 0.22, P.greyPale, 0, top + 0.0125, -0.08))
    // keyboard, mouse on a pad, its cable; a floppy and a pen
    s.push(m(0.46, 0.025, 0.16, P.cream, -0.02, top + 0.0125, 0.26))
    s.push(m(0.42, 0.006, 0.11, P.greyPale, -0.02, top + 0.028, 0.255))
    s.push(m(0.22, 0.006, 0.2, P.tealDeep, 0.4, top + 0.003, 0.24))
    s.push(m(0.06, 0.03, 0.1, P.cream, 0.4, top + 0.02, 0.24))
    s.push(bx(0.09, 0.006, 0.09, P.blue, x - 0.38, top + 0.003, z + 0.2, [0, 0.3, 0]))
    // desk lamp at the back, a stack of books and manuals
    s.push(cy(0.07, 0.02, P.charcoal, x - 0.2, top + 0.01, z - 0.23, 8))
    s.push(rod(V(x - 0.2, top + 0.02, z - 0.23), V(x - 0.2, top + 0.3, z - 0.25), 0.01, 0.01, P.charcoal, 4))
    s.push(cy(0.11, 0.13, P.orange, x - 0.2, top + 0.34, z - 0.23, 8, 0.05))
    g.push(cy(0.06, 0.02, '#ffd9a0', x - 0.2, top + 0.275, z - 0.23, 8))
    for (const [i, c] of [[0, P.tealDeep], [1, P.rust], [2, P.paper]]) s.push(bx(0.2, 0.04, 0.28, c, x + 0.42, 0.03 + i * 0.04, z + 0.05, [0, i * 0.2, 0]))
    // cables: power strip on the floor, a bundle from the tray overhead into the back of the case
    s.push(bx(0.3, 0.04, 0.07, P.paper, x - 0.3, 0.02, z - 0.1))
    s.push(rod(V(2.6, h - 0.5, -3.7), V(pc[0] - 0.02, top + 0.3, pc[2] - 0.24), 0.03, 0.03, P.orange, 4))
    s.push(rod(V(pc[0], top + 0.1, pc[2] - 0.23), V(x - 0.3, 0.04, z - 0.1), 0.01, 0.01, P.charcoal, 4))
    // the chair, pushed back and turned towards the cot
    chair(s, x - 0.25, z + 0.95, Math.PI + 0.5, P.tealDeep)
  }
  // script 3-5: the machine room has its own small old AP, on the wall above the desk, still green
  s.push(bx(0.24, 0.17, 0.045, P.paper, 2.3, 2.15, -Z + 0.03))
  for (const dx of [-0.09, 0.09]) s.push(rod(V(2.3 + dx, 2.23, -Z + 0.04), V(2.3 + dx * 1.5, 2.44, -Z + 0.06), 0.007, 0.005, P.charcoal, 4))
  g.push(bx(0.014, 0.014, 0.006, '#59e07a', 2.23, 2.1, -Z + 0.056))
  s.push(rod(V(2.36, 2.07, -Z + 0.04), V(2.45, h - 0.5, -Z + 0.3), 0.006, 0.006, P.blue, 4))
  // cable trays under the ceiling, bundles dropping into the racks
  for (const z of [-2, 1.6]) {
    s.push(bx(6.4, 0.06, 0.5, P.greyDark, -3, h - 0.5, z))
    for (const x of [-5, -4, -3, -2, -1]) s.push(rod(V(x + 0.2, h - 0.5, z), V(x + 0.15, 2.05, z), 0.03, 0.03, [P.blue, P.ochre, P.rust, P.blue, P.sage][x + 5], 4))
    for (let x = -6; x <= 0; x += 1.5) s.push(rod(V(x, h, z), V(x, h - 0.5, z), 0.012, 0.012, P.greyDark, 3))
  }
  s.push(bx(0.5, 0.06, 4.2, P.greyDark, 2.6, h - 0.5, -1.7))
  // pipes along the back wall, a cooling unit, ducts
  for (const [y, c, r] of [[2.7, P.rust, 0.07], [2.45, P.tealPale, 0.05], [2.25, P.greyPale, 0.04]]) s.push(cy(r, w, c, 0, y, -Z + 0.14, 8, r, [0, 0, Math.PI / 2]))
  s.push(bx(1.6, 2.1, 0.7, P.greyPale, -5.6, 1.05, 4.5))
  for (let i = 0; i < 7; i++) s.push(bx(1.3, 0.04, 0.02, P.greyDark, -5.6, 0.5 + i * 0.12, 4.14))
  s.push(bx(0.5, 0.3, 0.02, P.tealDeep, -5.6, 1.7, 4.14))
  s.push(bx(0.6, 0.4, d - 1, P.greyPale, 5.2, h - 0.25, -0.2))
  // concrete columns with hazard bands
  for (const [x, z] of [[0.6, -0.2], [0.6, 3.4]]) {
    s.push(bx(0.5, h, 0.5, P.grey, x, h / 2, z))
    s.push(bx(0.52, 0.3, 0.52, P.ochre, x, 1.0, z))
    s.push(bx(0.53, 0.06, 0.53, P.charcoal, x, 1.0, z))
  }
  // a dead strip light hanging by a wire (the working tubes are in Rooms.jsx)
  s.push(bx(1.6, 0.06, 0.18, P.greyPale, -3, h - 0.4, 3.4, [0, 0, 0.35]))
  s.push(rod(V(-3.7, h, 3.4), V(-3.7, h - 0.14, 3.4), 0.008, 0.008, P.charcoal, 3))

  // someone lived down here: cot with blanket and pillow, a crate table, lamp, books, a heater
  // a folding camp cot: alloy side rails, three crossed leg frames, canvas slung between the rails and
  // sagging in the middle; a pillow, and a sleeping bag left unzipped and pushed back (user 12-07).
  {
    const cx = 4.6
    const cz = -3.4
    const y = 0.36
    for (const dz of [-0.42, 0.42]) {
      s.push(rod(V(cx - 1.0, y, cz + dz), V(cx + 1.0, y, cz + dz), 0.018, 0.018, P.greyPale, 6))
      for (const e of [-1, 1]) s.push(bx(0.04, 0.045, 0.045, P.charcoal, cx + e * 1.0, y, cz + dz))
    }
    for (const dx of [-0.82, 0, 0.82]) {
      s.push(rod(V(cx + dx, y, cz - 0.42), V(cx + dx, 0.01, cz + 0.36), 0.014, 0.014, P.grey, 5))
      s.push(rod(V(cx + dx, y, cz + 0.42), V(cx + dx, 0.01, cz - 0.36), 0.014, 0.014, P.grey, 5))
      s.push(bx(0.03, 0.03, 0.03, P.charcoal, cx + dx, y / 2, cz))
      for (const dz of [-0.36, 0.36]) s.push(bx(0.05, 0.02, 0.07, P.charcoal, cx + dx, 0.01, cz + dz))
    }
    for (const e of [-1, 1]) s.push(rod(V(cx + e * 1.0, y, cz - 0.42), V(cx + e * 1.0, y, cz + 0.42), 0.014, 0.014, P.greyPale, 5))
    // canvas: three strips across, the middle one lowest; laced to the end bars
    const CAN = ['#6f7f5c', '#66755a', '#75855f']
    for (let i = 0; i < 8; i++) {
      const x = cx - 0.875 + i * 0.25
      for (const [z0, y0, z1, y1, k] of [[-0.42, 0, -0.14, -0.035, 0], [-0.14, -0.035, 0.14, -0.035, 1], [0.14, -0.035, 0.42, 0, 2]]) {
        const len = Math.hypot(z1 - z0, y1 - y0)
        s.push(bx(0.25, 0.012, len, CAN[(i + k) % 3], x, y + (y0 + y1) / 2 + 0.012, cz + (z0 + z1) / 2, [Math.atan2(y0 - y1, z1 - z0), 0, 0]))
      }
    }
    // pillow: a soft lump in a pale case, dented where a head was
    s.push(bl(0.2, P.paper, cx + 0.72, y + 0.07, cz, [1.0, 0.36, 1.5]))
    s.push(bl(0.12, P.cream, cx + 0.7, y + 0.1, cz, [1.0, 0.3, 1.3]))
    // sleeping bag (user 12-07: the heap did not read as one): a rectangular bag lying flat along the cot,
    // quilted in puffy bands, zip down the aisle side, the top corner by the pillow folded back to show
    // the orange lining, drawcord at the head end
    const BAG = ['#3d6f9e', '#356390']
    s.push(bx(1.5, 0.03, 0.76, '#2c5480', cx - 0.2, y + 0.02, cz))
    for (let i = 0; i < 11; i++) {
      const x = cx - 0.88 + i * 0.136
      const open = i >= 9 // the last two bands are only half width: the flap is folded back there
      const band = xform(paint(new THREE.CylinderGeometry(0.072, 0.072, open ? 0.36 : 0.72, 8), BAG[i % 2]), { rot: [Math.PI / 2, 0, 0] })
      s.push(xform(band, { scale: [1, 0.55, 1], pos: [x, y + 0.055, cz - (open ? 0.18 : 0)] }))
    }
    // the opened corner: lining underneath, the flap lying back across the bag with its lining up
    s.push(bx(0.3, 0.02, 0.36, P.orange, cx + 0.41, y + 0.035, cz + 0.18))
    for (let i = 0; i < 3; i++) {
      const band = xform(paint(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 8), i % 2 ? P.orange : '#c9783e'), { rot: [Math.PI / 2, 0, 0] })
      s.push(xform(band, { scale: [1, 0.5, 1], rot: [0, 0.75, 0], pos: [cx + 0.12 + i * 0.085, y + 0.115, cz + 0.1 - i * 0.075] }))
    }
    // zip: dark tape with pale teeth along the aisle edge and round the foot; pull tab; drawcord and toggle
    s.push(bx(1.22, 0.014, 0.028, P.charcoal, cx - 0.34, y + 0.062, cz + 0.365))
    for (let i = 0; i < 20; i++) s.push(bx(0.02, 0.016, 0.012, P.greyPale, cx - 0.92 + i * 0.061, y + 0.066, cz + 0.365))
    s.push(bx(0.028, 0.014, 0.6, P.charcoal, cx - 0.95, y + 0.05, cz + 0.06))
    s.push(bx(0.03, 0.012, 0.06, P.ochre, cx + 0.29, y + 0.075, cz + 0.39, [0, 0.4, 0]))
    s.push(rod(V(cx + 0.56, y + 0.07, cz - 0.3), V(cx + 0.62, y + 0.03, cz - 0.42), 0.006, 0.006, P.cream, 3))
    s.push(bl(0.018, P.charcoal, cx + 0.62, y + 0.03, cz - 0.42))
    // its stuff sack on the floor at the foot
    s.push(cy(0.1, 0.26, '#2c5480', cx - 1.25, 0.1, cz + 0.2, 8, 0.1, [Math.PI / 2, 0.4, 0]))
    s.push(bx(0.02, 0.03, 0.12, P.cream, cx - 1.14, 0.1, cz + 0.32, [0, 0.4, 0]))
    // boots under the cot, a paperback on the floor
    for (const dz of [0, 0.14]) {
      s.push(bx(0.26, 0.09, 0.1, P.woodDark, cx + 0.3, 0.045, cz + 0.2 + dz, [0, 0.1, 0]))
      s.push(bx(0.11, 0.2, 0.1, P.woodDark, cx + 0.38, 0.14, cz + 0.2 + dz, [0, 0.1, 0]))
    }
    s.push(bx(0.14, 0.02, 0.2, P.tealDeep, cx - 0.3, 0.012, cz + 0.62, [0, 0.5, 0]))
  }
  s.push(bx(0.4, 0.5, 0.2, P.greyDark, 5.9, 0.25, -2.3, [0, -0.5, 0]))
  for (let i = 0; i < 4; i++) g.push(bx(0.3, 0.02, 0.01, '#ff8a3a', 5.84, 0.14 + i * 0.09, -2.4, [0, -0.5, 0]))
  s.push(quad(1.6, 1.0, P.tealDeep, 4.5, 0.012, -2.5))
  // spare parts shelf with drives and a spool of cable
  s.push(bx(1.8, 1.8, 0.4, P.greyDark, 3.4, 0.9, Z - 0.25))
  for (const y of [0.45, 0.9, 1.35]) {
    s.push(bx(1.7, 0.03, 0.38, P.grey, 3.4, y, Z - 0.26))
    for (let i = 0; i < 5; i++) s.push(bx(0.24, 0.12 + (i % 2) * 0.06, 0.26, [P.greyPale, P.tan, P.charcoal, P.tealDeep, P.tan][(i + Math.round(y * 4)) % 5], 2.75 + i * 0.32, y + 0.09, Z - 0.3))
  }
  s.push(cy(0.22, 0.14, P.blue, 4.7, 0.22, Z - 0.5, 12, 0.22, [Math.PI / 2, 0.3, 0]))

  // stairs up to the ground floor, a rail, and daylight at the top
  for (let i = 0; i < 8; i++) s.push(bx(1.2, 0.3 * (i + 1), 0.2, i % 2 ? P.grey : P.greyPale, X - 0.6, 0.15 * (i + 1), 3.1 + i * 0.2))
  s.push(rod(V(X - 1.22, 0.9, 3.0), V(X - 1.22, 3.1, 4.6), 0.02, 0.02, P.ochre, 5))
  for (const i of [0, 4, 7]) s.push(rod(V(X - 1.22, 0.3 * (i + 1), 3.1 + i * 0.2), V(X - 1.22, 0.3 * (i + 1) + 0.75, 3.1 + i * 0.2), 0.015, 0.015, P.ochre, 4))
  g.push(bx(1.1, 0.5, 0.02, '#ffe2b0', X - 0.6, 2.85, Z - 0.04))
  g.push(bx(0.4, 0.14, 0.02, '#7fe0a0', X - 1.7, 2.5, Z - 0.04))
}

// ---- RV drawers: the one under the table (tape for the roof cable) and the
// three under the bench. Each is one merged tray that slides out along +x when
// its flag is set (things.js toggles the flags).
function tray(w, h, d, parts) {
  const out = [
    bx(0.02, h + 0.02, w, RV_PALETTE.tan, 0, 0, 0),
    bx(0.03, 0.03, 0.14, P.greyDark, 0.022, 0.02, 0),
    bx(d, 0.012, w - 0.05, P.sand, -d / 2, -h / 2 + 0.012, 0),
    bx(0.012, h - 0.03, w - 0.05, P.wood, -d, -0.005, 0),
  ]
  for (const sz of [-1, 1]) out.push(bx(d, h - 0.03, 0.012, P.wood, -d / 2, -0.005, sz * (w / 2 - 0.03)))
  const y0 = -h / 2 + 0.018 // inside floor
  parts(out, y0)
  return fuse(out, { jitter: 0.05, seed: Math.round(w * 100 + d * 10), stain: { color: '#a18054', mask: (x, y, z, r) => x > 0 && (Math.abs(z) > w * 0.4 || y < -h * 0.35) ? 0.12 + r * 0.12 : 0 } })
}
const tapeRoll = (c, x, y, z, r = 0.036) => [
  xform(paint(new THREE.TorusGeometry(r, 0.014, 5, 12), c), { rot: [Math.PI / 2, 0, 0], pos: [x, y + 0.014, z] }),
  xform(paint(new THREE.CylinderGeometry(r - 0.012, r - 0.012, 0.027, 10, 1, true), P.sand), { pos: [x, y + 0.014, z] }),
]
const lying = (r, len, c, x, y, z, ry = 0, seg = 8) => xform(xform(paint(new THREE.CylinderGeometry(r, r, len, seg), c), { rot: [Math.PI / 2, 0, 0] }), { rot: [0, ry, 0], pos: [x, y + r, z] })

const DRAWERS = [
  {
    flag: 'rvDrawer', pos: [-0.1, 0.6, 0.1], travel: 0.3,
    geo: () => tray(0.5, 0.12, 0.36, (o, y) => {
      o.push(...tapeRoll(P.charcoal, -0.09, y, -0.14), ...tapeRoll(P.ochre, -0.2, y, -0.12, 0.03))
      // screwdriver
      o.push(lying(0.013, 0.09, P.rust, -0.2, y, 0.03, 1.2), lying(0.004, 0.11, P.greyPale, -0.105, y + 0.009, 0.068, 1.2, 5))
      // a blister pack of the wrong batteries
      o.push(bx(0.11, 0.006, 0.09, P.cream, -0.25, y + 0.003, 0.15, [0, 0.2, 0]))
      for (let i = 0; i < 4; i++) o.push(lying(0.009, 0.06, i % 2 ? P.ochre : P.charcoal, -0.285 + i * 0.023, y + 0.006, 0.145 + i * 0.005, 0.2, 6))
      // loose screws, a pencil stub
      o.push(lying(0.005, 0.08, P.orange, -0.08, y, 0.17, 0.5, 5))
    }),
    // the roll the player takes for the roof
    extra: { flagGone: 'tapeTaken', geo: () => fuse(tapeRoll(P.blue, -0.08, -0.042, -0.04), { jitter: 0.03, seed: 5 }) },
  },
  {
    flag: 'rvBenchA', pos: [-0.19, 0.2, -3.15], travel: 0.42,
    geo: () => tray(0.74, 0.26, 0.5, (o, y) => {
      // bedding: a folded blanket in stripes, a spare pillowcase
      for (let i = 0; i < 4; i++) o.push(bx(0.4, 0.035, 0.3, i % 2 ? P.cream : P.rust, -0.26, y + 0.018 + i * 0.035, -0.17))
      o.push(bx(0.36, 0.06, 0.26, P.paper, -0.26, y + 0.03, 0.18, [0, 0.08, 0]))
      o.push(bx(0.3, 0.04, 0.2, P.tealPale, -0.25, y + 0.08, 0.18, [0, -0.1, 0]))
    }),
  },
  {
    flag: 'rvBenchB', pos: [-0.19, 0.2, -2.3], travel: 0.42,
    geo: () => tray(0.74, 0.26, 0.5, (o, y) => {
      // the pantry: tins, cup noodles, a camping pot
      ;[[P.rust, -0.1, -0.27], [P.teal, -0.2, -0.27], [P.ochre, -0.3, -0.27], [P.rust, -0.15, -0.18], [P.sage, -0.25, -0.18]].forEach(([c, x, z]) => {
        o.push(cy(0.04, 0.1, c, x, y + 0.05, z, 8), cy(0.041, 0.05, P.cream, x, y + 0.05, z, 8), cy(0.036, 0.004, P.greyPale, x, y + 0.102, z, 8))
      })
      for (const x of [-0.12, -0.25]) o.push(cy(0.038, 0.1, P.paper, x, y + 0.05, 0.02, 8, 0.05), cy(0.052, 0.006, P.orange, x, y + 0.103, 0.02, 8))
      o.push(cy(0.1, 0.09, P.greyDark, -0.3, y + 0.045, 0.22, 10), cy(0.105, 0.012, P.greyPale, -0.3, y + 0.096, 0.22, 10), bx(0.14, 0.012, 0.02, P.charcoal, -0.16, y + 0.08, 0.22))
      o.push(bx(0.16, 0.05, 0.1, P.blue, -0.1, y + 0.025, 0.25, [0, 0.3, 0]))
    }),
  },
  {
    flag: 'rvBenchC', pos: [-0.19, 0.2, -1.45], travel: 0.42,
    geo: () => tray(0.74, 0.26, 0.5, (o, y) => {
      // what the last ranger left: a flashlight, cards, a paperback, a coil of cord
      o.push(lying(0.022, 0.15, P.charcoal, -0.14, y, -0.24, 0.3), lying(0.03, 0.04, P.ochre, -0.115, y - 0.006, -0.16, 0.3))
      o.push(bx(0.065, 0.02, 0.09, P.rust, -0.3, y + 0.01, -0.24, [0, 0.4, 0]), bx(0.06, 0.004, 0.085, P.cream, -0.3, y + 0.022, -0.24, [0, 0.55, 0]))
      o.push(bx(0.13, 0.025, 0.19, P.teal, -0.26, y + 0.013, 0.0, [0, -0.2, 0]), bx(0.12, 0.02, 0.18, P.paper, -0.26, y + 0.013, 0.003, [0, -0.2, 0]))
      o.push(xform(paint(new THREE.TorusGeometry(0.07, 0.014, 5, 12), P.orange), { rot: [Math.PI / 2, 0, 0], pos: [-0.16, y + 0.014, 0.22] }), xform(paint(new THREE.TorusGeometry(0.06, 0.013, 5, 12), P.orange), { rot: [Math.PI / 2, 0, 0.5], pos: [-0.165, y + 0.036, 0.225] }))
      o.push(cy(0.035, 0.03, P.greyPale, -0.36, y + 0.015, 0.2, 10))
    }),
  },
]

function Drawer({ d }) {
  const open = useGame((st) => !!st.flags[d.flag])
  const gone = useGame((st) => (d.extra ? !!st.flags[d.extra.flagGone] : false))
  const geo = useMemo(() => d.geo(), [d])
  const extra = useMemo(() => (d.extra ? d.extra.geo() : null), [d])
  const ref = useRef()
  const k = useRef(open ? 1 : 0)
  useFrame((_, dt) => {
    const target = open ? 1 : 0
    k.current += (target - k.current) * Math.min(1, dt * 9)
    if (ref.current) ref.current.position.x = d.pos[0] + k.current * d.travel
  })
  return (
    <group ref={ref} position={[d.pos[0] + (open ? d.travel : 0), d.pos[1], d.pos[2]]}>
      <mesh geometry={geo} material={flatMat} castShadow receiveShadow />
      {extra && !gone && <mesh geometry={extra} material={flatMat} />}
      {/* the ranger log (names.md row 12) lies on top of the junk in the table drawer */}
      {d.flag === 'rvDrawer' && <Decal art="eggRangerLog" p={[-0.2, -0.006, 0.0]} s={[0.26, 0.2]} rot={[-Math.PI / 2, 0, Math.PI / 2]} glow={0.2} />}
    </group>
  )
}

export const RVDecor = () => (
  <>
    <Decor build={buildRV} seed={11} />
    {DRAWERS.map((d) => <Drawer key={d.flag} d={d} />)}
  </>
)
export const LobbyDecor = () => <Decor build={buildLobby} seed={12} />
export const OfficeDecor = () => <Decor build={buildOffice} seed={13} />
export const BasementDecor = () => <Decor build={buildBasement} seed={14} />

export { P as ROOM_P, bx, cy, bl, quad, ceil, chair, plant, leaves, Decor }
