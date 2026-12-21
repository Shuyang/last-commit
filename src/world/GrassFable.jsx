// The campus grass, second version (user 12-21: "finer, more like real grass, above all the grass in the
// joints of the concrete slabs, that should be thin"). Fable-built.
//
// Two things live here:
//  - fineTuftGeometry(): one clump of the wild lawn. Twelve narrow blades with one bend each and two seed
//    stalks, where the first version had five broad paddles. Three triangles a blade, so the whole lawn
//    costs about 1.7x the old triangle count for 2.8x the blades.
//  - crackTuftGeometry() + crackWeeds(): thin short weeds that grow only where they could take root on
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
  for (let i = 0; i < 12; i++) {
    // feet gathered at the middle, tips falling outwards: blades lean the way they stand from the centre
    const r = Math.pow(rnd(), 0.7) * 0.2
    const a = rnd() * Math.PI * 2
    const out = a + (rnd() - 0.5) * 1.6
    const h = i < 4 ? 0.8 + rnd() * 0.2 : 0.4 + rnd() * 0.45
    b.blade(Math.sin(a) * r, Math.cos(a) * r, out, h, 0.1 + rnd() * 0.3, 0.007 + rnd() * 0.005, 0.82 + rnd() * 0.3)
  }
  for (let i = 0; i < 2; i++) {
    const a = rnd() * Math.PI * 2
    const r = rnd() * 0.08
    const s = b.blade(Math.sin(a) * r, Math.cos(a) * r, a, 1.05 + rnd() * 0.2, 0.05 + rnd() * 0.1, 0.0035, 1.05, 0.6)
    b.head(s.p2, s.ca, s.sa, 0.13 + rnd() * 0.05, 0.007, 1.18)
  }
  return b.done()
}

// Weeds in a joint: a short run along local x, a finger wide, 1 high.
export function crackTuftGeometry() {
  const rnd = mulberry32(911)
  const b = builder()
  for (let i = 0; i < 8; i++) {
    const x = (rnd() - 0.5) * 0.24
    const a = rnd() * Math.PI * 2
    b.blade(x, (rnd() - 0.5) * 0.016, a, 0.35 + rnd() * rnd() * 0.65, 0.05 + rnd() * 0.3, 0.0032 + rnd() * 0.0022, 0.8 + rnd() * 0.35, 0.5)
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
export function crackWeeds() {
  const rnd = mulberry32(4411)
  const noise = patchNoise(7)
  const out = []
  PATHS.forEach((p, i) => {
    const x0 = p.x - p.w / 2, x1 = p.x + p.w / 2, z0 = p.z - p.d / 2, z1 = p.z + p.d / 2
    const cell = i === APRON_PATH ? 0.5 : 1.5
    const y = i === APRON_PATH ? 0.138 : 0.116 + i * 0.002
    // paving laid later lies on top: joints under it do not show
    const covered = (x, z) => PATHS.some((q, j) => j !== i && (j > i || j === APRON_PATH) && Math.abs(x - q.x) < q.w / 2 - 0.02 && Math.abs(z - q.z) < q.d / 2 - 0.02)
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
        t += 0.11 + rnd() * 0.16
        if (lush <= 0 || rnd() > 0.35 + lush * 1.6) continue
        if (edge ? inAny(x, z) : covered(x, z)) continue
        if (insideAnyBuilding(x, z, 0.1) || kept(x, z)) continue
        if (Math.abs(Math.abs(x) - 4.75) < 0.8 && z > PLAZA_SCREEN_BOX.minZ - 0.1 && z < PLAZA_SCREEN_BOX.maxZ + 0.1) continue
        if (x > PIT.x0 - 0.6 && x < PIT.x1 + 0.3 && z > PIT.z0 - 0.3 && z < PIT.z1 + 0.1) continue
        const s = rnd()
        out.push({
          x: x + (along ? 0 : (rnd() - 0.5) * 0.012), y, z: z + (along ? (rnd() - 0.5) * 0.012 : 0),
          r: (along ? 0 : Math.PI / 2) + (rnd() < 0.5 ? Math.PI : 0),
          // mostly ankle-high, the odd one to the shin where it is lush
          h: (edge ? 0.12 : 0.07) + s * s * (0.1 + lush * 0.22), len: 0.6 + rnd() * 0.7, c: rnd(), k: rnd(),
        })
      }
    }
    for (let x = x0 + cell; x < x1 - 0.01; x += cell) line(x, z0, x, z1, false)
    for (let z = z1 - cell; z > z0 + 0.01; z -= cell) line(x0, z, x1, z, false)
    const e = 0.015
    line(x0 + e, z0, x0 + e, z1, true); line(x1 - e, z0, x1 - e, z1, true)
    line(x0, z0 + e, x1, z0 + e, true); line(x0, z1 - e, x1, z1 - e, true)
  })
  return out
}
