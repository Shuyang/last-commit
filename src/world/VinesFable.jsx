import { useMemo } from 'react'
import * as THREE from 'three'
import { BRIDGES, BUILDINGS, atriumOf } from './layout.js'

// Ivy on the buildings, in the style of the ivy on the Geek Square screen (PlazaScreenFable ivyGeo):
// small five-lobed leaves folded on the midrib, the same olive greens with the odd dry leaf, thin
// woody stems. Eleven years of it: plants climb from the ground or come down from the eaves, wrap the
// sunshade fins (under them, round their outer edge, on up the wall) and let loose shoots dangle.
//
// Cheap on purpose (the game runs on phones):
// - a leaf is 4 triangles, and the body of a plant is a few dark flat patches (the shade inside the
//   mass) with leaves scattered over them, so the cover does not have to be bought leaf by leaf
// - stems are drawn only where they show: the bare foot of a climber and the thin ends
// - one mesh per building (frustum culled), no shadow pass, and each frame only the faces of the
//   building the camera can see are drawn (cull below)
// - geometry is written straight into typed arrays: no per-leaf BufferGeometry, bytes for colour and normal

const LEAF = ['#4b6a36', '#5f7a3c', '#3f5c30', '#6f8a40'] // the screen ivy's greens
const PAL = [...LEAF, '#9a7a3a', '#5a4a30', '#38532f'].map((c) => new THREE.Color(c))
const DRY = 4, WOOD = 5, SHADE = 6
const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })

const SEED = 727
const STEP = 0.24
const FIN = 1.13 // how far the outer edge of a sunshade fin stands off the wall
// S, E, N, W: each next to the one before, so the faces a camera sees are a run in this order
const FACES = [[0, 1], [1, 0], [0, -1], [-1, 0]]

// mulberry32: seeded, so every load grows the same ivy
function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))

// The wall unrolled into one coordinate s, bottom to top, as the ivy has to travel it: up the wall,
// out along the underside of each sunshade fin, up its outer edge, then on from the wall above (the
// top of a fin is never seen from the ground, so nothing is put there). Each piece maps s to a
// height y and a distance z off the wall. zone: 0 wall, 1 under a fin, 2 a fin's outer edge.
function profile(floors, H, open) {
  const segs = []
  let s = 0
  let grp = 0
  const add = (y0, z0, y1, z1, zone, len = Math.hypot(y1 - y0, z1 - z0)) => {
    segs.push({ y0, z0, y1, z1, zone, s0: s, len, grp })
    s += len
  }
  for (let f = 0; f < floors; f++) {
    const Y = f * H
    if (f === 0) {
      add(0, 0.15, 0.62, 0.15, 0) // plinth course
      add(0.62, 0.04, 0.93, 0.04, 0)
    } else add(Y, 0.04, Y + 0.93, 0.04, 0)
    add(Y + 0.93, 0.16, Y + 2.9, 0.16, 0) // window band: sill, mullions
    add(Y + 2.9, 0.18, Y + 3.05, 0.18, 0) // floor slab line
    add(Y + 3.05, 0.22, Y + 3.05, FIN - 0.05, 1, 0.7)
    add(Y + 3.0, FIN, Y + 3.15, FIN, 2, 0.3)
    grp++
    if (f < floors - 1 || open) add(Y + 3.15, 0.18, Y + 3.3, 0.18, 0)
  }
  // for each wall piece: the run of wall it belongs to, between one fin and the next
  for (const g of segs) {
    const run = segs.filter((o) => o.grp === g.grp && o.zone === 0)
    if (!run.length) continue
    g.g0 = run[0].s0
    g.g1 = run[run.length - 1].s0 + run[run.length - 1].len
    g.capped = segs.some((o) => o.grp === g.grp && o.zone === 1)
  }
  return { segs, top: s }
}

function at(P, s, q) {
  const segs = P.segs
  let i = 0
  while (i < segs.length - 1 && s >= segs[i + 1].s0) i++
  const g = segs[i]
  const k = clamp((s - g.s0) / g.len, 0, 1)
  q.y = g.y0 + (g.y1 - g.y0) * k
  q.z = g.z0 + (g.z1 - g.z0) * k
  q.zone = g.zone
  q.grp = g.grp
  q.g = g
  return q
}

// Triangles of one wall face, written in wall coordinates (x along the wall, y up, z out of it).
function sink(ox, oz, ax, az, nx, nz) {
  const pos = []
  const col = []
  const v = (x, y, z) => pos.push(ox + x * ax + z * nx, y, oz + x * az + z * nz)
  const c = (ci, k) => {
    const p = PAL[ci]
    const r = Math.min(255, p.r * k * 255), g = Math.min(255, p.g * k * 255), b = Math.min(255, p.b * k * 255)
    col.push(r, g, b, r, g, b, r, g, b)
  }
  return { pos, col, v, c, leaves: 0, plants: 0 }
}

// One leaf: five points, folded along the midrib. Each half is two overlapping triangles in one plane
// (the two lower lobes, the side lobe with the tip). Stalk at p, tip along d, lying on a surface with normal n.
const HALF = [[0, -0.04, 0.52, -0.1, 0, 0.45], [0, 0, 0.56, 0.48, 0, 1]]
function leaf(o, px, py, pz, n, d, size, pitch, roll, fold, ci, k) {
  const e1x = d[1] * n[2] - d[2] * n[1], e1y = d[2] * n[0] - d[0] * n[2], e1z = d[0] * n[1] - d[1] * n[0]
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll)
  const e2x = cp * d[0] + sp * n[0], e2y = cp * d[1] + sp * n[1], e2z = cp * d[2] + sp * n[2]
  const e3x = cp * n[0] - sp * d[0], e3y = cp * n[1] - sp * d[1], e3z = cp * n[2] - sp * d[2]
  const f1x = cr * e1x + sr * e3x, f1y = cr * e1y + sr * e3y, f1z = cr * e1z + sr * e3z
  const f3x = cr * e3x - sr * e1x, f3y = cr * e3y - sr * e1y, f3z = cr * e3z - sr * e1z
  for (const sg of [1, -1]) {
    for (const T of HALF) {
      for (let j = 0; j < 6; j += 2) {
        const lx = sg * T[j] * size, ly = T[j + 1] * size, lz = T[j] * size * fold
        o.v(px + lx * f1x + ly * e2x + lz * f3x, py + lx * f1y + ly * e2y + lz * f3y, pz + lx * f1z + ly * e2z + lz * f3z)
      }
      o.c(ci, k * (sg > 0 ? 1.06 : 0.94))
    }
  }
  o.leaves++
}

// A length of stem from a to b on a surface with normal n: a low ridge (4 triangles), or a flat strip when thin.
function stem(o, a, b, n, ra, rb, k) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
  let wx = dy * n[2] - dz * n[1], wy = dz * n[0] - dx * n[2], wz = dx * n[1] - dy * n[0]
  const l = Math.hypot(wx, wy, wz) || 1
  wx /= l; wy /= l; wz /= l
  const P = (p, r, side, up) => o.v(p[0] + wx * r * side + n[0] * (0.004 + r * up), p[1] + wy * r * side + n[1] * (0.004 + r * up), p[2] + wz * r * side + n[2] * (0.004 + r * up))
  if (ra < 0.013) {
    P(a, ra, -1, 0.5); P(b, rb, -1, 0.5); P(b, rb, 1, 0.5); o.c(WOOD, k)
    P(a, ra, -1, 0.5); P(b, rb, 1, 0.5); P(a, ra, 1, 0.5); o.c(WOOD, k)
    return
  }
  P(a, ra, -1, 0); P(b, rb, -1, 0); P(b, rb, 0, 1.2); o.c(WOOD, k * 0.85)
  P(a, ra, -1, 0); P(b, rb, 0, 1.2); P(a, ra, 0, 1.2); o.c(WOOD, k * 0.85)
  P(a, ra, 0, 1.2); P(b, rb, 0, 1.2); P(b, rb, 1, 0); o.c(WOOD, k * 1.1)
  P(a, ra, 0, 1.2); P(b, rb, 1, 0); P(a, ra, 1, 0); o.c(WOOD, k * 1.1)
}

const N_WALL = [0, 0, 1]
const N_UNDER = [0, -1, 0]
const DOWN = [0, -1, 0]

// One plant on one wall face. It grows in (u, s): u along the wall, s up the unrolled wall.
function plant(o, rnd, P, blocked, uMax, { u0, up, reach, spread, lush, dryP, roofed }) {
  const dir = up ? 1 : -1
  o.plants++
  const bare = 0.5 + rnd() * 1.4 // a climber's foot is old wood with few leaves, this high
  const q = {}, q2 = {}
  const pick = () => Math.floor(rnd() * 4)

  // a loose shoot hanging free from the outer edge of a fin
  const strand = (u, yTop, L) => {
    const m = Math.max(1, Math.round(L / 0.26))
    let z = FIN + 0.01
    let prev = [u, yTop + 0.1, z]
    for (let j = 0; j <= m; j++) {
      const p = [u + (rnd() - 0.5) * 0.07 * j, yTop - j * 0.26, z + (rnd() - 0.5) * 0.05]
      stem(o, prev, p, N_WALL, 0.011 - 0.004 * (j / m), 0.011 - 0.004 * ((j + 1) / m), 1)
      const n = 1 + (rnd() < 0.3 ? 1 : 0)
      for (let k = 0; k < n; k++) {
        const f = (rnd() - 0.5) * 2.2
        leaf(o, p[0], p[1] + rnd() * 0.18, p[2], [Math.sin(f), 0, Math.cos(f)], DOWN, (0.24 - 0.07 * (j / m)) * (0.8 + rnd() * 0.4), 0.1 + rnd() * 0.5, (rnd() - 0.5) * 1.2, 0.1 + rnd() * 0.2, rnd() < dryP ? DRY : pick(), 0.9 + rnd() * 0.2)
      }
      prev = p
    }
  }

  // leaves, shade patches and visible wood along one finished stem (pts: u, s pairs)
  const foliage = (pts, st) => {
    const n = pts.length / 2
    const tone = pick()
    let wasEdge = false
    for (let i = 0; i < n; i++) {
      const tt = (i + 1) / n
      const u = pts[i * 2], s = pts[i * 2 + 1]
      at(P, s, q)
      const cover = up ? 0.12 + 0.88 * clamp((q.y - 0.25) / bare, 0, 1) ** 2 : 1
      const r = 0.74 * Math.sqrt(st.w) * (1 - 0.6 * tt) * lush
      // wood, where it is not buried in leaves
      const span = st.w < 0.4 ? 3 : 2
      if (i % span === 0 && i + 1 < n && (cover < 0.8 || tt > 0.55 || (st.w < 0.4 && tt > 0.25))) {
        const j = Math.min(n - 1, i + span)
        at(P, pts[j * 2 + 1], q2)
        if (q2.grp === q.grp) {
          const rad = (t) => 0.004 + 0.034 * st.w ** 0.8 * (1 - 0.7 * t)
          stem(o, [u, q.y, q.z], [pts[j * 2], q2.y, q2.z], q2.zone === 1 ? N_UNDER : N_WALL, rad(tt), rad((j + 1) / n), 0.9 + rnd() * 0.2)
        }
      }
      // the shade inside the mass: a flat dark patch on the wall
      if (q.zone === 0 && r > 0.36 && cover > 0.7 && i % 3 === 0) {
        const g = q.g
        const k = 0.9 + rnd() * 0.2
        const R = r
        const ring = []
        for (let j = 0; j < 8; j++) {
          // corners in and out by turns: a ragged, leafy outline
          const an = (j + rnd() * 0.5) * 0.785
          const rr = R * (j % 2 ? 0.45 + rnd() * 0.2 : 0.8 + rnd() * 0.4)
          at(P, clamp(s + Math.sin(an) * rr * 1.2, g.g0 + 0.03, g.g1 - 0.03), q2)
          ring.push(clamp(u + Math.cos(an) * rr, -uMax, uMax), q2.y, q2.z + 0.012)
          // a leaf over most of the outer corners
          if (j % 2 === 0 && j < 6 && q2.y > 0.4) {
            const a = (rnd() + rnd() - 1) * 1.1
            leaf(o, ring[j * 3] + Math.cos(an) * 0.05, q2.y + 0.12, q2.z + 0.05, N_WALL, [Math.sin(a), -Math.cos(a), 0], 0.2 + rnd() * 0.1, 0.1 + rnd() * 0.3, (rnd() - 0.5) * 0.5, 0.1 + rnd() * 0.2, rnd() < 0.6 ? 2 : pick(), 0.85 + rnd() * 0.2)
          }
        }
        for (let j = 0; j < 8; j++) {
          const a = j * 3, b = ((j + 1) % 8) * 3
          o.v(u, q.y, q.z + 0.012); o.v(ring[a], ring[a + 1], ring[a + 2]); o.v(ring[b], ring[b + 1], ring[b + 2])
          o.c(SHADE, k)
        }
      }
      // leaves
      const zm = q.zone === 1 ? 0.45 : q.zone === 2 ? 1.5 : 1
      const cnt = Math.floor(0.8 * (0.45 + st.w) * (1 - 0.5 * tt) * cover * lush * zm + rnd())
      for (let k = 0; k < cnt; k++) {
        const lu = clamp(u + (rnd() + rnd() - 1) * r * 1.3, -uMax, uMax)
        let ls = clamp(s + (rnd() + rnd() - 1) * (q.zone === 0 ? r * 1.3 : 0.2), 0.05, P.top - 0.01)
        let size = (0.3 - 0.09 * tt) * (0.72 + rnd() * 0.56) * (st.w < 0.4 ? 0.86 : 1)
        at(P, ls, q2)
        if (blocked(lu, q2.y, 0.15)) continue
        const ci = rnd() < dryP ? DRY : rnd() < 0.5 ? tone : pick()
        const kk = 0.9 + rnd() * 0.2
        const fold = 0.1 + rnd() * 0.22
        const roll = (rnd() - 0.5) * 0.9
        const lift = 0.03 + Math.abs(Math.sin(roll)) * 0.5 * size + rnd() * 0.05
        if (q2.zone === 0) {
          // keep clear of the fin above and the fin below, and of the ground
          const g = q2.g
          if (g.capped && g.g1 - ls < 0.45 * size) ls = g.g1 - 0.45 * size
          if (g.grp > 0 && ls - g.g0 < 0.9 * size) ls = g.g0 + 0.9 * size
          at(P, ls, q2)
          const a = (rnd() + rnd() - 1) * 1.1
          leaf(o, lu, Math.max(q2.y, size * 0.9), q2.z + lift, N_WALL, [Math.sin(a), -Math.cos(a), 0], size, 0.08 + rnd() * 0.5, roll, fold, ci, kk)
        } else if (q2.zone === 1) {
          const a = rnd() * 6.283
          size *= 0.85
          leaf(o, lu, q2.y - lift, Math.max(q2.z, 0.2 + size), N_UNDER, [Math.sin(a), 0, Math.cos(a)], size, 0.3 + rnd() * 0.6, roll, fold, ci, kk)
        } else {
          const a = (rnd() + rnd() - 1) * 0.9
          const tipUp = rnd() < 0.25 ? -1 : 1
          leaf(o, lu, tipUp < 0 ? q2.y : q2.y + 0.02, q2.z + lift, N_WALL, [Math.sin(a), -Math.cos(a) * tipUp, 0], size, 0.05 + rnd() * 0.4, roll, fold, ci, kk)
        }
      }
      if (q.zone === 2 && !wasEdge && rnd() < 0.15 + 0.4 * st.w) {
        const yTop = q.g.y0 + 0.05
        strand(u + (rnd() - 0.5) * 0.5, yTop, Math.min(0.3 + rnd() * rnd() * 1.8, yTop - 2.05))
      }
      wasEdge = q.zone === 2
    }
  }

  const stems = []
  const nLead = 1 + (rnd() < 0.65 ? 1 : 0) + (rnd() < 0.3 ? 1 : 0)
  for (let k = 0; k < nLead; k++) {
    stems.push({ u: u0 + (rnd() - 0.5) * 0.4, s: up ? 0.02 : P.top - 0.03, a: (rnd() - 0.5) * 1.0, home: (rnd() - 0.5) * (up ? 0.9 : 0.5), len: reach * (k ? 0.5 + rnd() * 0.4 : 1), w: 1 })
  }
  if (!up && roofed) {
    const m = 2 + Math.floor(rnd() * 3)
    const yTop = P.segs[P.segs.length - 1].y0 + 0.05
    for (let k = 0; k < m; k++) strand(clamp(u0 + (rnd() - 0.5) * spread * 1.4, -uMax, uMax), yTop, 0.4 + rnd() * rnd() * 1.9)
  }
  let guard = 0
  while (stems.length && guard++ < 48) {
    const st = stems.pop()
    let { u, s, a } = st
    const steps = Math.max(2, Math.floor(st.len / STEP))
    const pts = [u, s]
    for (let i = 0; i < steps; i++) {
      a += (rnd() - 0.5) * 0.6 + (st.home - a) * 0.15
      u += Math.sin(a) * STEP
      s += dir * Math.cos(a) * STEP
      if (s < 0.02 || s > P.top - 0.02 || Math.abs(u - u0) > spread || Math.abs(u) > uMax - 0.25) break
      at(P, s, q)
      if (blocked(u, q.y, 0.55)) break
      pts.push(u, s)
      if (st.w > 0.3 && rnd() < 0.2) {
        const t = i / steps
        stems.push({ u, s, a: a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.7), home: clamp(st.home + (rnd() - 0.5) * 1.5, -1.3, 1.3), len: st.len * (1 - t) * (0.4 + rnd() * 0.35) + 0.5, w: st.w * 0.62 })
      }
    }
    if (pts.length > 2) foliage(pts, st)
  }
}

// Does the segment (x0, z0)-(x1, z1) pass through the box?
function segHitsBox(x0, z0, x1, z1, bx0, bx1, bz0, bz1) {
  let t0 = 0, t1 = 1
  const dx = x1 - x0, dz = z1 - z0
  for (const [p, d, lo, hi] of [[x0, dx, bx0, bx1], [z0, dz, bz0, bz1]]) {
    if (Math.abs(d) < 1e-9) {
      if (p < lo || p > hi) return false
      continue
    }
    const a = (lo - p) / d, b = (hi - p) / d
    t0 = Math.max(t0, Math.min(a, b))
    t1 = Math.min(t1, Math.max(a, b))
    if (t0 > t1) return false
  }
  return true
}

function buildOne(b, bi, H) {
  const rnd = rng(SEED + bi * 31)
  const open = !!b.ruined
  const P = profile(b.floors, H, open)
  const h = b.floors * H
  const atr = atriumOf(b)
  const sx = b.x === 0 ? 1 : Math.sign(b.x)
  const sinks = []
  const ends = [] // per face: the two outer corners of the space its ivy takes up, for cull
  FACES.forEach(([nx, nz], fi) => {
    const len = nz ? b.w : b.d
    const off = nz ? b.d / 2 : b.w / 2
    const ax = nz, az = -nx
    const ox = b.x + nx * off, oz = b.z + nz * off
    const uOf = (x, z) => (x - b.x) * ax + (z - b.z) * az
    const o = sink(ox, oz, ax, az, nx, nz)
    sinks.push(o)
    // the fins (and so the ivy) stop short of the corners
    const uMax = (Math.floor((len - 1.5) / 2.25) * 2.25 + 0.1) / 2 + 0.2
    ends.push([-1, 1].map((e) => [ox + e * (uMax + 0.4) * ax + 1.7 * nx, oz + e * (uMax + 0.4) * az + 1.7 * nz]))
    // where nothing may grow: u0..u1 along the wall, y0..y1 up it
    const keep = []
    if (atr && atr.nx === nx && atr.nz === nz) keep.push([-5.3, 5.3, -1, 99]) // the atrium and its entrance (on B22: Fe's Kitchen door, sign and notice board)
    if (!b.ruined && (nx === sx || nz === -1)) {
      // the stair tower stands 0.4 m out of the wall at the back corner
      const cx = b.x + sx * (b.w / 2 - 1.4), cz = b.z - (b.d / 2 - 1.4)
      const ua = uOf(cx - 1.8, cz - 1.8), ub = uOf(cx + 1.8, cz + 1.8)
      keep.push([Math.min(ua, ub) - 0.2, Math.max(ua, ub) + 0.2, -1, 99])
    }
    for (const br of BRIDGES) for (const z of [br.z0, br.z1]) {
      if (nz !== 0 && Math.abs(oz - z) < 0.6 && Math.abs(br.x - b.x) < b.w / 2) keep.push([uOf(br.x, z) - 2.2, uOf(br.x, z) + 2.2, 2.4, 7.4]) // footbridge and its door
    }
    if (b.id === 'B23' && nx === 1) keep.push([uOf(0, -42.3), uOf(0, -47.6), -1, 99]) // the basement stairwell is cut into the ground here
    if (b.ruined && nx === -1) keep.push([-99, 99, 3.5, 5.2]) // the fallen roof slab leans on this wall
    const blocked = (u, y, m) => keep.some((k) => u > k[0] - m && u < k[1] + m && y > k[2] - m && y < k[3] + m)

    // a plant every few metres along whatever wall is free, now and then a gap
    let u0 = -uMax + 0.6 + rnd() * 1.6
    while (u0 < uMax - 0.5) {
      let up = rnd() < 0.6
      if (blocked(u0, up ? 0.3 : h - 0.6, 0.7)) up = !up
      if (blocked(u0, up ? 0.3 : h - 0.6, 0.7)) {
        u0 += 0.5
        continue
      }
      const big = rnd() ** 0.75
      if (rnd() > 0.08) {
        // each plant has its own stream, so where the plants stand does not depend on how one grows
        plant(o, rng(SEED * 7919 + bi * 1000 + fi * 100 + o.plants), P, blocked, uMax, {
          u0, up, roofed: !open,
          reach: up ? P.top * (0.4 + big * 0.75) : P.top * (0.2 + big * 0.5),
          spread: (1.8 + rnd() * 2.4) * (0.7 + big * 0.6),
          lush: 0.8 + rnd() * 0.4,
          dryP: rnd() < 0.25 ? 0.1 : 0.045,
        })
      }
      u0 += 3.2 + rnd() * 2.8
    }
  })

  // one buffer: S E N W, then S and E again, so any run of up to three neighbouring faces is one draw range
  const order = [0, 1, 2, 3, 0, 1]
  const starts = [0]
  for (const f of order) starts.push(starts[starts.length - 1] + sinks[f].pos.length / 3)
  const total = starts[6]
  const pos = new Float32Array(total * 3)
  const col = new Uint8Array(total * 3)
  order.forEach((f, i) => {
    pos.set(sinks[f].pos, starts[i] * 3)
    col.set(sinks[f].col, starts[i] * 3)
  })
  const nor = new Int8Array(total * 3)
  for (let i = 0; i < total * 3; i += 9) {
    const ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2]
    const vx = pos[i + 6] - pos[i], vy = pos[i + 7] - pos[i + 1], vz = pos[i + 8] - pos[i + 2]
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
    const l = 127 / (Math.hypot(x, y, z) || 1)
    for (let j = 0; j < 9; j += 3) {
      nor[i + j] = x * l
      nor[i + j + 1] = y * l
      nor[i + j + 2] = z * l
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true))
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true))
  geo.computeBoundingSphere()

  // Draw only the faces this camera can see. A face is hidden when the camera is behind its wall
  // and the building stands between the camera and both outer corners of what grows on it.
  const bx0 = b.x - b.w / 2 + 0.02, bx1 = b.x + b.w / 2 - 0.02, bz0 = b.z - b.d / 2 + 0.02, bz1 = b.z + b.d / 2 - 0.02
  const cull = (_r, _s, camera) => {
    const cx = camera.matrixWorld.elements[12], cz = camera.matrixWorld.elements[14]
    const vis = FACES.map(([nx, nz], i) => {
      if ((cx - b.x) * nx + (cz - b.z) * nz - (nz ? b.d / 2 : b.w / 2) > -0.05) return true
      return !ends[i].every(([x, z]) => segHitsBox(cx, cz, x, z, bx0, bx1, bz0, bz1))
    })
    const count = vis.filter(Boolean).length
    let first = vis.findIndex((v, i) => v && !vis[(i + 3) % 4])
    let run = 0
    while (first >= 0 && run < 4 && vis[(first + run) % 4]) run++
    if (count === 0 || count === 4 || run !== count) geo.setDrawRange(0, count === 0 ? 0 : starts[4])
    else geo.setDrawRange(starts[first], starts[first + run] - starts[first])
  }
  return { id: b.id, geo, cull, tris: starts[4] / 3, leaves: sinks.reduce((a, o) => a + o.leaves, 0), plants: sinks.map((o) => o.plants) }
}

function build(floorH) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  const parts = BUILDINGS.map((b, bi) => buildOne(b, bi, floorH))
  if (typeof window !== 'undefined') {
    window.__vineTris = parts.reduce((a, p) => a + p.tris, 0)
    window.__vineStats = { tris: window.__vineTris, leaves: parts.reduce((a, p) => a + p.leaves, 0), plants: parts.map((p) => p.plants), ms: performance.now() - t0, per: parts.map((p) => p.tris) }
  }
  return parts
}

export function BuildingVines({ floorH }) {
  const parts = useMemo(() => build(floorH), [floorH])
  return parts.map((p) => <mesh key={p.id} geometry={p.geo} material={mat} receiveShadow onBeforeRender={p.cull} />)
}
