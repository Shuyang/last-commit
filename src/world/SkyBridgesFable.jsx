import { useMemo } from 'react'
import * as THREE from 'three'
import { BRIDGES, BRIDGE_BENT, BRIDGE_STAIR, FLOOR_H } from './layout.js'
import { box, fuse, pipe, rod, V, xform } from './fableGeo.js'
import { ivyLeaf } from './PlantSignFable.jsx'
import { Decal } from './PosterArt.jsx'

// The two second-floor footbridges (B21–B23, B22–B23), restyled 12-06 after the
// open steel bridges of an old Valley campus square: exposed box trusses painted
// one loud red-orange, a plank deck between them, mesh guard rails, no glass.
// 12-09 (Shuyang, Hacker Square photos): pure signal red, not orange; the side trusses are only
// rail-high, so the bridge reads as an open walkway; each bridge stands on a pair of round red
// columns, and the east one has a red steel stair down to the edge of Geek Square (chained off;
// colliders for the columns and the stair are in layout.js propColliders).

const C = {
  red: '#d23a2c', redDark: '#ab2c22', redPale: '#de4a3a', deck: '#8a7a62', deckDark: '#6f614d',
  mesh: '#3a3d3f', steel: '#4a4d4f', rust: '#8a4a26', door: '#1c2226', frame: '#d9d2bf', bulb: '#e8e0c4',
}
const LEAF = ['#4b6a36', '#5f7a3c', '#3f5c30', '#6f8a40']
const at = (g, x, y, z, rot) => xform(g, { rot, pos: [x, y, z] })
const W = 3.0 // out to out of the trusses
const H = 1.2 // truss depth: rail height
const Y = FLOOR_H // deck level

function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

function bridgeGeo(len, seed, vines, { bent = 0, stair = null } = {}) {
  const p = []
  const rnd = rng(seed)
  const add = (g) => p.push(g)
  const span = (xa, xb, ya, yb, za, zb, c) => add(at(box(xb - xa, yb - ya, zb - za, c), (xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2))
  const bays = Math.round(len / 2.2)
  const bay = len / bays
  const z0 = -len / 2
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - 0.11)
    // chords
    span(x - 0.11, x + 0.11, Y - 0.34, Y - 0.06, z0, -z0, C.red)
    span(x - 0.11, x + 0.11, Y + H - 0.22, Y + H, z0, -z0, C.red)
    // posts and diagonals (a Pratt truss: diagonals lean towards mid-span)
    for (let i = 0; i <= bays; i++) {
      const z = z0 + i * bay
      span(x - 0.08, x + 0.08, Y - 0.06, Y + H - 0.22, z - 0.08, z + 0.08, i % 2 ? C.redDark : C.red)
      // gusset plates with bolt heads
      for (const y of [Y - 0.2, Y + H - 0.11]) {
        span(x + s * 0.11, x + s * 0.125, y - 0.2, y + 0.2, z - 0.24, z + 0.24, C.redDark)
        for (const [dy, dz] of [[-0.12, -0.16], [0.12, -0.16], [-0.12, 0.16], [0.12, 0.16]]) add(at(box(0.02, 0.04, 0.04, C.rust), x + s * 0.135, y + dy, z + dz))
      }
      if (i < bays) {
        const up = i < bays / 2
        add(rod(V(x, up ? Y - 0.1 : Y + H - 0.2, z), V(x, up ? Y + H - 0.2 : Y - 0.1, z + bay), 0.06, 0.06, C.redPale, 4))
      }
    }
    // guard rail inside the truss: top rail and a mesh of thin bars
    const xr = s * (W / 2 - 0.3)
    for (const y of [0.18, 0.4, 0.62, 0.84]) add(rod(V(xr, Y + y, z0), V(xr, Y + y, -z0), 0.008, 0.008, C.mesh, 3))
    for (let z = z0; z <= -z0 + 0.01; z += bay / 6) add(rod(V(xr, Y, z), V(xr, Y + 1.1, z), 0.008, 0.008, C.mesh, 3))
    // rust runs under the bottom chord
    for (let i = 0; i < 7; i++) {
      const z = z0 + rnd() * len
      span(x + s * 0.111, x + s * 0.114, Y - 0.34 - 0.0, Y - 0.1, z, z + 0.04 + rnd() * 0.06, C.rust)
    }
  }
  // deck: planks on floor beams, lateral X-bracing you see from the walk below
  for (let z = z0; z < -z0 - 0.01; z += 0.42) span(-W / 2 + 0.24, W / 2 - 0.24, Y - 0.06, Y, z + 0.015, z + 0.405, rnd() < 0.5 ? C.deck : C.deckDark)
  for (let i = 0; i <= bays; i++) {
    const z = z0 + i * bay
    span(-W / 2, W / 2, Y - 0.3, Y - 0.08, z - 0.07, z + 0.07, C.redDark)
    if (i < bays) {
      const a = i % 2 ? 1 : -1
      add(rod(V(a * (W / 2 - 0.15), Y - 0.2, z), V(-a * (W / 2 - 0.15), Y - 0.2, z + bay), 0.03, 0.03, C.red, 4))
    }
  }
  // a pair of round columns under the deck, on low concrete footings
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 - 0.11)
    add(rod(V(x, -0.8, bent), V(x, Y - 0.34, bent), 0.17, 0.17, C.red, 10))
    add(rod(V(x, -0.8, bent), V(x, 0.3, bent), 0.3, 0.3, '#a39e92', 10))
  }
  span(-W / 2, W / 2, Y - 0.6, Y - 0.34, bent - 0.12, bent + 0.12, C.redDark)
  // the stair: one straight flight off the west side down to the square, grating treads on two
  // stringers, rails either side, a chain across the foot
  if (stair) {
    const { z, run } = stair
    const n = 18, x0 = -W / 2, rise = (Y - 0.12) / n, go = run / n
    const top = V(x0, Y - 0.12, 0), foot = V(x0 - run, 0.0, 0)
    for (const dz of [-0.55, 0.55]) {
      add(rod(V(top.x, top.y, z + dz), V(foot.x, foot.y, z + dz), 0.07, 0.07, C.red, 4)) // stringer
      add(rod(V(top.x, Y + 1.05, z + dz), V(foot.x, 1.17, z + dz), 0.035, 0.035, C.red, 5)) // handrail
      add(rod(V(top.x, Y + 0.55, z + dz), V(foot.x, 0.67, z + dz), 0.02, 0.02, C.redDark, 4))
      for (let i = 0; i <= n; i += 3) {
        const x = x0 - i * go, y = Y - i * rise
        add(rod(V(x, y - 0.1, z + dz), V(x, y + 1.05, z + dz), 0.03, 0.03, C.red, 4))
      }
    }
    for (let i = 1; i <= n; i++) span(x0 - i * go - 0.02, x0 - (i - 1) * go + 0.02, Y - i * rise - 0.03, Y - i * rise + 0.01, z - 0.5, z + 0.5, i % 2 ? C.steel : C.mesh)
    // legs under the middle of the flight
    for (const dz of [-0.55, 0.55]) add(rod(V(x0 - run / 2, -0.6, z + dz), V(x0 - run / 2, Y / 2 - 0.1, z + dz), 0.08, 0.08, C.red, 6))
    add(pipe([V(foot.x, 1.0, z - 0.55), V(foot.x, 0.82, z), V(foot.x, 1.0, z + 0.55)], 0.015, C.steel, 8, 3))
    span(foot.x - 0.01, foot.x + 0.01, 0.62, 0.8, z - 0.16, z + 0.16, C.frame) // a small CLOSED tag, blank at this size
  }
  // each end: a pale frame on the wall and a dark doorway
  for (const e of [-1, 1]) {
    const z = e * (len / 2)
    span(-0.85, 0.85, Y, Y + 2.25, z - 0.03, z + 0.03, C.door)
    span(-1.0, -0.85, Y, Y + 2.4, z - 0.06, z + 0.06, C.frame)
    span(0.85, 1.0, Y, Y + 2.4, z - 0.06, z + 0.06, C.frame)
    span(-1.0, 1.0, Y + 2.25, Y + 2.4, z - 0.06, z + 0.06, C.frame)
    span(-W / 2, W / 2, Y - 0.5, Y - 0.3, z - e * 0.5, z, C.steel) // bearing shelf on the wall
  }
  // a string of party lights left up since the last Friday, sagging between the top chords
  const lights = []
  for (let i = 0; i <= bays; i++) {
    const z = z0 + i * bay
    lights.push(V(-1.28, Y + H + 0.04, z))
    if (i < bays) lights.push(V(-1.3, Y + H - 0.3 - rnd() * 0.12, z + bay / 2))
  }
  add(pipe(lights, 0.008, '#22201c', bays * 14, 3))
  const curve = new THREE.CatmullRomCurve3(lights)
  for (let i = 1; i < bays * 5; i++) {
    const q = curve.getPointAt(i / (bays * 5))
    if (rnd() < 0.15) continue // a few bulbs are gone
    add(at(box(0.05, 0.08, 0.05, C.bulb), q.x, q.y - 0.05, q.z))
  }
  // ivy has come up one end and hangs through the deck
  if (vines) {
    for (let k = 0; k < 9; k++) {
      const s = k % 2 ? 1 : -1
      const z = -z0 - 0.4 - rnd() * 3.2
      const x = s * (W / 2 - 0.02)
      const drop = 0.7 + rnd() * 1.9
      const pts = [V(x, Y + 0.9 + rnd() * 0.8, z), V(x + s * 0.12, Y - 0.2, z + 0.05), V(x + s * 0.1, Y - 0.3 - drop * 0.5, z - 0.04), V(x + s * 0.14, Y - 0.3 - drop, z + 0.03)]
      add(pipe(pts, 0.012, '#5a4a30', 14, 3))
      const c2 = new THREE.CatmullRomCurve3(pts)
      const n = Math.floor(c2.getLength() / 0.13)
      for (let i = 1; i <= n; i++) {
        const q = c2.getPointAt(i / (n + 1))
        add(at(ivyLeaf(0.16 + rnd() * 0.12, rnd() < 0.08 ? '#9a7a3a' : LEAF[Math.floor(rnd() * 4)], 0.1 + rnd() * 0.2), q.x + s * (0.03 + rnd() * 0.1), q.y + (rnd() - 0.5) * 0.15, q.z + (rnd() - 0.5) * 0.3, [(rnd() - 0.5) * 1.0, s * Math.PI / 2 + (rnd() - 0.5) * 1.2, Math.PI + (rnd() - 0.5) * 1.4]))
      }
    }
  }
  return fuse(p, { jitter: 0.05, seed, stain: { color: '#7a4a30', mask: (x, y, z, r) => (y < Y - 0.05 ? r * 0.25 : r * 0.08) } })
}

const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true, side: THREE.DoubleSide })

export function SkyBridges() {
  const geos = useMemo(() => BRIDGES.map((br, i) => bridgeGeo(Math.abs(br.z1 - br.z0), 40 + i * 7, i === 1, i === 1 ? { bent: BRIDGE_BENT[1], stair: BRIDGE_STAIR } : { bent: BRIDGE_BENT[0] })), [])
  return BRIDGES.map((br, i) => (
    <group key={i} position={[br.x, 0, (br.z0 + br.z1) / 2]}>
      <mesh geometry={geos[i]} material={mat} castShadow receiveShadow />
      {/* a vinyl banner still tied to the plaza side of the west bridge */}
      {i === 0 && <Decal art="sloganSlop" p={[W / 2 + 0.02, Y + 0.62, 0.4]} s={[5.6, 1.12]} rot={[0, Math.PI / 2, -0.012]} glow={0.2} />}
    </group>
  ))
}
