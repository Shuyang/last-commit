// Gentle rolling ground: landscaped berms and grassy knolls like an old Valley campus.
// heightAt(x, z) is 0 on and around paths, plazas, buildings and story spots, so
// everything placed there stays where it was; only the open lawns rise and fall.
import { BUILDINGS, PATHS, ROAD, DINO, RV, GATE, LAMPS, BENCHES, APS, INTERACTABLES, SOLAR_PATH, BRIDGES, PLAZA_SCREEN_BOX, atriumOf } from './layout.js'

// [x, z, radius, height]: hand-placed knolls on the open lawns
const MOUNDS = [
  [47, -22, 13, 2.4], [52, 8, 11, 1.8], [40, 36, 10, 1.9], [56, 30, 9, 1.4],
  [-52, -14, 12, 2.2], [-54, -48, 10, 1.8], [-36, -52, 8, 1.3], [-56, 8, 8, 1.2],
  [22, 42, 9, 1.5], [-24, 44, 10, 1.7], [-50, 48, 8, 1.2],
  [-12, -60, 10, 1.6], [30, -58, 10, 1.9], [56, -56, 9, 1.6],
  [40, -2, 6, 1.1], [-40, -32, 7, 1.3],
  // berms on the lawns inside the campus, beside the walks (Googleplex-style landscaping)
  [-10.5, 35, 6.5, 2.3], [-15, 43, 7, 2.2], [12, 37.5, 7, 2.6], [27, 34, 8, 2.6], [11, 45, 5, 1.6],
  [-10, -19, 5.5, 2.0], [27, 3, 6, 1.9], [-38, 1, 6, 2.0], [37, -42, 7, 2.2], [-31, -37, 7, 2.2],
  [20, 29, 5, 1.6], [-9, 44, 5, 1.5], [-37, -8, 6, 1.8], [40, 22, 7, 2.2], [-22, 40, 6, 1.8],
]

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const rects = []
const rect = (x, z, w, d, pad, ramp) => rects.push({ x0: x - w / 2 - pad, x1: x + w / 2 + pad, z0: z - d / 2 - pad, z1: z + d / 2 + pad, ramp })
for (const b of BUILDINGS) {
  rect(b.x, b.z, b.w, b.d, 1.5, 5)
  const a = atriumOf(b)
  if (a) rect(a.x + a.nx * 3, a.z + a.nz * 3, a.w + Math.abs(a.nx) * 6, a.d + Math.abs(a.nz) * 6, 2.5, 4)
}
for (const p of PATHS) rect(p.x, p.z, p.w, p.d, 0.6, 4.5)
for (const br of BRIDGES) rect(br.x, (br.z0 + br.z1) / 2, 4, Math.abs(br.z1 - br.z0), 1.5, 4)
rect(0, ROAD.z, 1000, ROAD.w, 2, 8)
rect((PLAZA_SCREEN_BOX.minX + PLAZA_SCREEN_BOX.maxX) / 2, (PLAZA_SCREEN_BOX.minZ + PLAZA_SCREEN_BOX.maxZ) / 2, PLAZA_SCREEN_BOX.maxX - PLAZA_SCREEN_BOX.minX, PLAZA_SCREEN_BOX.maxZ - PLAZA_SCREEN_BOX.minZ, 1, 4)

const discs = []
const disc = (x, z, r = 1.6, ramp = 3.5) => discs.push({ x, z, r, ramp })
disc(DINO.x, DINO.z, 9, 6)
disc(RV.x, RV.z, 9, 6)
disc(GATE.x, GATE.z, 8, 6)
for (const l of LAMPS) disc(l.x, l.z)
for (const b of BENCHES) disc(b.x, b.z)
for (const a of APS) disc(a.x, a.z)
for (const i of INTERACTABLES) disc(i.position[0], i.position[2])
for (const [x, z] of SOLAR_PATH) disc(x, z, 1.5, 4)
// props that are placed at y = 0 outside the lists above (Props.jsx, StoryProps.jsx, things.js)
for (const [x, z, r] of [
  [8, 22, 2.2], [-9, 18, 2.2], [9, 29, 2.2], // picnic tables
  [-15, 9, 3], [12.8, -1.4, 3], // bike racks
  [-2.8, 10, 1], [2.8, -10, 1], [-12, -1.2, 1], // bins
  [20.5, -46, 2.5], [5.3, 34.5, 2.2], // basement stairs exit, the carved pine
  [-11.2, -3.6, 1.5], [15.5, 0.05, 2.5], [12.5, -49, 2.5], [9.5, -52, 2.5], [0, 14.5, 2], [2.4, 16.2, 1.5], [15.4, -3.35, 1.6], // …, the bench on the walk to B22
]) disc(x, z, r, 3)
// fences: keep a flat strip under each run
const strips = []
const strip = (x0, z0, x1, z1, r = 1.2, ramp = 3.5) => strips.push({ x0, z0, x1, z1, r, ramp })
strip(-40, 40, -10, 46)
strip(38, -30, 44, 10)
// extra spots other modules ask for at load time (e.g. the carved pine)
export function keepFlat(x, z, r = 1.6, ramp = 3.5) {
  disc(x, z, r, ramp)
}
// spots the story cameras stand on (chapter shots)
for (const [x, z] of [[-4, 6], [DINO.x - 6, DINO.z + 6], [DINO.x - 9, DINO.z + 7], [-41, 28.5], [2.5, 20], [1.4, 52.6], [3, 44], [-6, 8], [6, 20], [19.5, -1.4], [12.5, -49], [9.5, -52]]) disc(x, z, 3, 5)


// Distance (m) from the nearest spot that has to stay flat; 0 inside one.
export function flatDist(x, z) {
  let m = 40
  for (const r of rects) {
    const dx = Math.max(r.x0 - x, 0, x - r.x1)
    const dz = Math.max(r.z0 - z, 0, z - r.z1)
    m = Math.min(m, Math.hypot(dx, dz))
    if (m === 0) return 0
  }
  for (const c of discs) {
    m = Math.min(m, Math.hypot(x - c.x, z - c.z) - c.r)
    if (m <= 0) return 0
  }
  for (const s of strips) {
    const vx = s.x1 - s.x0
    const vz = s.z1 - s.z0
    const t = Math.min(1, Math.max(0, ((x - s.x0) * vx + (z - s.z0) * vz) / (vx * vx + vz * vz)))
    m = Math.min(m, Math.hypot(x - s.x0 - vx * t, z - s.z0 - vz * t) - s.r)
    if (m <= 0) return 0
  }
  return m
}

// 0 where the ground must stay flat, 1 on open lawn
export function flatMask(x, z) {
  return smooth(0, 4, flatDist(x, z))
}

function rawHeight(x, z) {
  let h = 0
  for (const [mx, mz, r, mh] of MOUNDS) {
    const d2 = ((x - mx) ** 2 + (z - mz) ** 2) / (r * r)
    if (d2 < 4) h += mh * Math.exp(-d2 * 1.6)
  }
  // perimeter berm, as if the campus were screened from the freeway
  const e = Math.max(Math.abs(x), Math.abs(z))
  h += 2.2 * smooth(50, 64, e) * (1 - smooth(78, 125, e))
  // long, low swells so nothing is perfectly flat
  h += 0.35 * (Math.sin(x * 0.07 + 1.3) * Math.cos(z * 0.06 - 0.4) + 0.6 * Math.sin((x + z) * 0.045 + 2.1))
  return Math.max(0, h) * (1 - smooth(110, 135, e))
}

// The open stairwell down to B23 level B1 (StairwellFable.jsx): a landing at
// -depth from z0 to zl, then steps rising to the lawn at z1.
export const PIT = { x0: 19.45, x1: 21.05, z0: -47.2, zl: -44.9, z1: -42.5, depth: 1.6 }
export function pitAt(x, z) {
  if (x < PIT.x0 - 0.5 || x > PIT.x1 || z < PIT.z0 || z > PIT.z1) return 0
  return z <= PIT.zl ? -PIT.depth : -PIT.depth * (PIT.z1 - z) / (PIT.z1 - PIT.zl)
}

// Where feet go: the lawn, or the stairwell floor.
export function heightAt(x, z) {
  return groundAt(x, z) + pitAt(x, z)
}

// The lawn surface itself (what the ground mesh, trees and grass follow).
// Paving stands 0.12 proud of the ground (Nature.jsx path slabs): what lies on a path rests on that.
export function slabAt(x, z) {
  for (const p of PATHS) if (Math.abs(x - p.x) <= p.w / 2 && Math.abs(z - p.z) <= p.d / 2) return 0.12
  return 0
}
export const restAt = (x, z) => heightAt(x, z) + slabAt(x, z)
export function groundAt(x, z) {
  if (x > 200) return 0 // interiors live at x = 300
  const d = flatDist(x, z)
  if (d <= 0) return 0
  const h = rawHeight(x, z)
  // the taller the ground wants to be, the longer the ramp up to it, so slopes stay walkable
  return h * smooth(0, Math.max(3.5, h * 3.2), d)
}
