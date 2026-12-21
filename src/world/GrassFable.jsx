// The campus grass, second version (user 12-21: "finer, more like real grass, above all the grass in the
// joints of the concrete slabs, that should be thin"). Fable-built.
//
// Two things live here:
//  - fineTuftGeometry(): one clump of the wild lawn. Nine tapering blades with one bend each and a seed
//    stalk, where the first version had five broad paddles. Three triangles a blade, so the lawn costs
//    about what it did before.
//  - crackTuftGeometry() + crackWeeds(): weed clumps that grow only where they could take root on
//    paving: in the joints between slabs and along the kerbs, in stretches (a joint is bare for a few
//    metres, then overgrown), never in the middle of a slab.
//
// Both carry two extra attributes read by the wind material in Nature.jsx (addWind fine = …):
//  aOff  the vertex's offset from its blade's centre line. The shader pushes vertices out along it with
//        distance, so a blade is a few centimetres wide at your feet and still covers its share of the
//        ground forty metres away instead of shimmering into single pixels.
//  aTone the blade's own brightness, so a clump is not one flat colour (poster look: a few flat tones).
import * as THREE from 'three'
import { insideAnyBuilding, kept, PATHS, PLAZA_SCREEN_BOX } from './layout.js'
import { mulberry32 } from './random.js'
import { PIT } from './terrain.js'

function builder() {
  const pos = [], nrm = [], off = [], tone = [], idx = []
  const v = (x, y, z, ox, oz, t) => {
    pos.push(x, y, z); nrm.push(0, 1, 0); off.push(ox, 0, oz); tone.push(t)
    return pos.length / 3 - 1
  }
  // one blade: base pair, a narrower pair at the bend, a point. (ox, oz) the foot, a the facing,
  // h the height, lean how far the tip hangs out, w the half width at the foot.
  const blade = (ox, oz, a, h, lean, w, t, mid = 0.55) => {
    const ca = Math.cos(a), sa = Math.sin(a)
    const at = (k) => [ox + k * k * lean * sa, k * h, oz + k * k * lean * ca]
    const p0 = at(0), p1 = at(mid), p2 = at(1)
    const w1 = w * 0.72
    const a0 = v(p0[0] - w * ca, p0[1], p0[2] + w * sa, -w * ca, w * sa, t)
    const b0 = v(p0[0] + w * ca, p0[1], p0[2] - w * sa, w * ca, -w * sa, t)
    const a1 = v(p1[0] - w1 * ca, p1[1], p1[2] + w1 * sa, -w1 * ca, w1 * sa, t)
    const b1 = v(p1[0] + w1 * ca, p1[1], p1[2] - w1 * sa, w1 * ca, -w1 * sa, t)
    const tip = v(p2[0], p2[1], p2[2], 0, 0, t)
    idx.push(a0, b0, a1, b0, b1, a1, a1, b1, tip)
    return { p2, ca, sa }
  }
  // a seed head: a narrow diamond standing on a stalk's tip
  const head = (p, ca, sa, len, w, t) => {
    const lo = v(p[0], p[1] - len * 0.15, p[2], 0, 0, t)
    // (heads swell less with distance than blades do: a third of their offset)
    const l = v(p[0] - w * ca, p[1] + len * 0.3, p[2] + w * sa, -w * ca * 0.33, w * sa * 0.33, t)
    const r = v(p[0] + w * ca, p[1] + len * 0.3, p[2] - w * sa, w * ca * 0.33, -w * sa * 0.33, t)
    const hi = v(p[0], p[1] + len, p[2], 0, 0, t)
    idx.push(lo, r, l, l, r, hi)
  }
  const done = () => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3))
    g.setAttribute('aOff', new THREE.Float32BufferAttribute(off, 3))
    g.setAttribute('aTone', new THREE.Float32BufferAttribute(tone, 1))
    g.setIndex(idx)
    return g
  }
  return { blade, head, done }
}

// A clump of the wild lawn, about 0.5 m across and 1 high in local units (the instance scales it).
export function fineTuftGeometry() {
  const rnd = mulberry32(2047)
  const b = builder()
  // (user 12-21, second look: twelve hair-thin blades were "too fine for the trees and buildings":
  // nine blades two to three times as broad now, still far slimmer than the first paddles)
  for (let i = 0; i < 9; i++) {
    // feet gathered at the middle, tips falling outwards: blades lean the way they stand from the centre
    const r = Math.pow(rnd(), 0.7) * 0.2
    const a = rnd() * Math.PI * 2
    const out = a + (rnd() - 0.5) * 1.6
    const h = i < 3 ? 0.8 + rnd() * 0.2 : 0.4 + rnd() * 0.45
    b.blade(Math.sin(a) * r, Math.cos(a) * r, out, h, 0.1 + rnd() * 0.3, 0.014 + rnd() * 0.009, 0.82 + rnd() * 0.3)
  }
  for (let i = 0; i < 1; i++) {
    const a = rnd() * Math.PI * 2
    const r = rnd() * 0.08
    const s = b.blade(Math.sin(a) * r, Math.cos(a) * r, a, 1.05 + rnd() * 0.2, 0.05 + rnd() * 0.1, 0.006, 1.05, 0.6)
    b.head(s.p2, s.ca, s.sa, 0.15 + rnd() * 0.05, 0.013, 1.18)
  }
  return b.done()
}

// A weed clump rooted in a joint: blades fanning out of one spot, 1 high, about 0.3 across at the tips.
// (user 12-21: the first joint weeds were "too thin and too short, should come in clumps")
export function crackTuftGeometry() {
  const rnd = mulberry32(911)
  const b = builder()
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rnd() * 0.6
    const h = i < 3 ? 0.8 + rnd() * 0.2 : 0.4 + rnd() * 0.4
    // feet in a line a finger wide along local x (the joint), tips thrown outwards
    b.blade((rnd() - 0.5) * 0.07, (rnd() - 0.5) * 0.014, a, h, (i < 3 ? 0.08 : 0.16) + rnd() * 0.22, 0.011 + rnd() * 0.007, 0.8 + rnd() * 0.35, 0.5)
  }
  return b.done()
}

// smooth value noise, about one feature every `cell` metres
function patchNoise(seed) {
  const h = (i, j) => {
    let n = (i * 374761393 + j * 668265263 + seed * 1442695041) | 0
    n = (n ^ (n >>> 13)) * 1274126177 | 0
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296
  }
  return (x, z, cell) => {
    const fx = x / cell, fz = z / cell
    const i = Math.floor(fx), j = Math.floor(fz)
    const u = fx - i, w = fz - j
    const su = u * u * (3 - 2 * u), sw = w * w * (3 - 2 * w)
    return (h(i, j) * (1 - su) + h(i + 1, j) * su) * (1 - sw) + (h(i, j + 1) * (1 - su) + h(i + 1, j + 1) * su) * sw
  }
}

// Where the paving's joints are. Path slabs (Nature.jsx Ground) are planes at y 0.115 + i * 0.002 whose
// concrete texture puts a joint every 1.5 m counted from the west and south edges; the Geek Square apron
// (PlazaScreenFable APRON, over PATHS[2]) is 0.5 m letter slabs at y 0.137.
const APRON_PATH = 2
// The old parking lot (PATHS[8]) is asphalt laid over its slab (RVFable: 13.6 x 21.6 at y 0.15): it has no
// joints: weeds come up through it anywhere, and along the seam with its concrete kerb.
const ASPHALT_PATH = 8
export function crackWeeds() {
  const rnd = mulberry32(4411)
  const noise = patchNoise(7)
  const out = []
  PATHS.forEach((p, i) => {
    const x0 = p.x - p.w / 2, x1 = p.x + p.w / 2, z0 = p.z - p.d / 2, z1 = p.z + p.d / 2
    // the apron's letter slabs are 0.5 m wide and 1 m deep (apronTexture: C by 2C)
    const cellX = i === APRON_PATH ? 0.5 : 1.5
    const cellZ = i === APRON_PATH ? 1 : 1.5
    const y = i === APRON_PATH ? 0.138 : i === ASPHALT_PATH ? 0.151 : 0.116 + i * 0.002
    // paving laid later lies on top: joints under it do not show
    const covered = (x, z) => PATHS.some((q, j) => j !== i && (j > i || j === APRON_PATH || j === ASPHALT_PATH) && Math.abs(x - q.x) < q.w / 2 - 0.02 && Math.abs(z - q.z) < q.d / 2 - 0.02)
    const inAny = (x, z) => PATHS.some((q, j) => j !== i && Math.abs(x - q.x) < q.w / 2 - 0.02 && Math.abs(z - q.z) < q.d / 2 - 0.02)
    const line = (ax, az, bx, bz, edge) => {
      const len = Math.hypot(bx - ax, bz - az)
      const along = Math.abs(bx - ax) > Math.abs(bz - az)
      let t = rnd() * 0.3
      while (t < len) {
        const x = ax + (bx - ax) * t / len, z = az + (bz - az) * t / len
        // growth comes in stretches; kerbs (soil on one side) grow more than joints, the small letter
        // slabs less per metre since there are nine times the joints
        const n = noise(x, z, 3.2) * 0.7 + noise(x + 40, z - 17, 0.9) * 0.3
        const need = edge ? 0.4 : i === APRON_PATH ? 0.6 : 0.5
        const lush = (n - need) / (1 - need)
        t += 0.3 + rnd() * 0.7
        if (lush <= 0 || rnd() > 0.3 + lush * 1.5) continue
        if (edge ? inAny(x, z) : covered(x, z)) continue
        if (insideAnyBuilding(x, z, 0.1) || kept(x, z)) continue
        if (Math.abs(Math.abs(x) - 4.75) < 0.8 && z > PLAZA_SCREEN_BOX.minZ - 0.1 && z < PLAZA_SCREEN_BOX.maxZ + 0.1) continue
        if (x > PIT.x0 - 0.6 && x < PIT.x1 + 0.3 && z > PIT.z0 - 0.3 && z < PIT.z1 + 0.1) continue
        // a clump, often with one or two smaller ones rooted right beside it
        const n3 = 1 + (rnd() < 0.45 + lush * 0.4) + (rnd() < lush * 0.6)
        for (let c = 0; c < n3; c++) {
          const d = c ? (rnd() - 0.5) * 0.36 : 0
          const s = rnd()
          out.push({
            x: x + (along ? d : 0), y, z: z + (along ? 0 : d),
            r: (along ? 0 : Math.PI / 2) + (rnd() < 0.5 ? Math.PI : 0),
            // ankle to shin high, knee high where it is lush or against a kerb
            h: ((edge ? 0.24 : 0.16) + s * (0.14 + lush * 0.3)) * (c ? 0.7 : 1), len: (0.75 + rnd() * 0.6) * (c ? 0.8 : 1), c: rnd(), k: rnd(),
          })
        }
      }
    }
    if (i !== ASPHALT_PATH) {
      for (let x = x0 + cellX; x < x1 - 0.01; x += cellX) line(x, z0, x, z1, false)
      for (let z = z1 - cellZ; z > z0 + 0.01; z -= cellZ) line(x0, z, x1, z, false)
    }
    if (i === ASPHALT_PATH) {
      // asphalt cracks anywhere (user 12-21): clumps all over the lot, thicker where the patch noise is high
      for (let n = 0; n < 420; n++) {
        const x = x0 + 0.4 + rnd() * (p.w - 0.8), z = z0 + 0.4 + rnd() * (p.d - 0.8)
        const lush = noise(x, z, 3.2) * 0.7 + noise(x + 40, z - 17, 0.9) * 0.3
        const s = rnd()
        if (rnd() > lush * lush * 1.6) continue
        out.push({ x, y, z, r: rnd() * Math.PI, h: 0.16 + s * (0.14 + lush * 0.3), len: 0.75 + rnd() * 0.6, c: rnd(), k: rnd() })
      }
    }
    const e = i === ASPHALT_PATH ? 0.2 : 0.015
    line(x0 + e, z0, x0 + e, z1, true); line(x1 - e, z0, x1 - e, z1, true)
    line(x0, z0 + e, x1, z0 + e, true); line(x0, z1 - e, x1, z1 - e, true)
  })
  return out
}

// Wild flowers, redrawn to sit with the bladed grass (user 12-21: the ball-on-a-wire flowers no longer
// matched). Stem: a slim tapering strip, 1 high, tip on the axis (the head rides there), with two small
// leaves. Head: six flat petals in a cup round a darker eye, radius 1. Vertex colours are
// multiplied by the instance colour: petals take it whole, the eye takes it darkened towards brown.
export function flowerStemGeometry() {
  const pos = [], nrm = [], idx = []
  const v = (x, y, z) => { pos.push(x, y, z); nrm.push(0, 1, 0); return pos.length / 3 - 1 }
  for (const a of [0, Math.PI / 2]) {
    const ca = Math.cos(a), sa = Math.sin(a), w = 0.007
    const a0 = v(-w * ca, 0, w * sa), b0 = v(w * ca, 0, -w * sa)
    const a1 = v(-w * 0.6 * ca, 1, w * 0.6 * sa), b1 = v(w * 0.6 * ca, 1, -w * 0.6 * sa)
    idx.push(a0, b0, a1, b0, b1, a1)
  }
  for (const [y, a, len] of [[0.22, 0.7, 0.13], [0.42, 3.6, 0.1]]) {
    const ca = Math.cos(a), sa = Math.sin(a)
    const root = v(0, y, 0), tip = v(ca * len, y + 0.16, sa * len)
    const l = v(ca * len * 0.5 - sa * 0.018, y + 0.1, sa * len * 0.5 + ca * 0.018)
    const r = v(ca * len * 0.5 + sa * 0.018, y + 0.1, sa * len * 0.5 - ca * 0.018)
    idx.push(root, l, r, l, tip, r)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3))
  g.setIndex(idx)
  return g
}

export function flowerHeadGeometry() {
  const pos = [], nrm = [], col = []
  const tri = (a, b, c, k) => { for (const p of [a, b, c]) { pos.push(...p); nrm.push(0, 1, 0); col.push(...k) } }
  const N = 6
  // the head leans a little, so a field of them does not look stamped
  const tilt = (p) => [p[0] + p[1] * 0.25, p[1], p[2] + p[0] * 0.18]
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2
    const at = (r, da, y) => tilt([Math.cos(a + da) * r, y, Math.sin(a + da) * r])
    const k = i % 2 ? [1, 1, 1] : [0.9, 0.9, 0.9]
    // a cup, not a plate: seen from standing height the petals must still show their faces
    const root = at(0.16, 0, 0), l = at(0.6, -0.36, 0.32), r = at(0.6, 0.36, 0.32), tip = at(0.95, 0, 0.62)
    tri(root, r, l, k); tri(l, r, tip, k)
  }
  const eye = [0.5, 0.36, 0.2]
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2
    tri(tilt([0, 0.14, 0]), tilt([Math.cos(a1) * 0.26, 0.05, Math.sin(a1) * 0.26]), tilt([Math.cos(a0) * 0.26, 0.05, Math.sin(a0) * 0.26]), eye)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  return g
}
