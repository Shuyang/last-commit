import { useMemo } from 'react'
import * as THREE from 'three'
import { BRIDGES, FLOOR_H } from './layout.js'
import { box, fuse, pipe, rod, V, xform } from './fableGeo.js'
import { ivyLeaf } from './PlantSignFable.jsx'
import { Decal } from './PosterArt.jsx'

// The two second-floor footbridges (B21–B23, B22–B23), restyled 12-06 after the
// open steel bridges of an old Valley campus square: exposed box trusses painted
// one loud red-orange, a plank deck between them, mesh guard rails, no glass.
// Nothing touches the ground, so the walks and lawns underneath stay clear.

const C = {
  red: '#e5532c', redDark: '#c44424', redPale: '#ee7048', deck: '#8a7a62', deckDark: '#6f614d',
  mesh: '#3a3d3f', steel: '#4a4d4f', rust: '#8a4a26', door: '#1c2226', frame: '#d9d2bf', bulb: '#e8e0c4',
}
const LEAF = ['#4b6a36', '#5f7a3c', '#3f5c30', '#6f8a40']
const at = (g, x, y, z, rot) => xform(g, { rot, pos: [x, y, z] })
const W = 3.0 // out to out of the trusses
const H = 2.7 // truss depth
const Y = FLOOR_H // deck level

function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

function bridgeGeo(len, seed, vines) {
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
    add(rod(V(xr, Y + 1.1, z0), V(xr, Y + 1.1, -z0), 0.03, 0.03, C.steel, 5))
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
    span(-W / 2, W / 2, Y + H - 0.2, Y + H - 0.04, z - 0.06, z + 0.06, C.redDark)
    if (i < bays) {
      const a = i % 2 ? 1 : -1
      add(rod(V(a * (W / 2 - 0.15), Y - 0.2, z), V(-a * (W / 2 - 0.15), Y - 0.2, z + bay), 0.03, 0.03, C.red, 4))
      add(rod(V(-a * (W / 2 - 0.15), Y + H - 0.12, z), V(a * (W / 2 - 0.15), Y + H - 0.12, z + bay), 0.025, 0.025, C.red, 4))
    }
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
    lights.push(V(i % 2 ? -1.1 : 1.1, Y + H - 0.3, z))
    if (i < bays) lights.push(V(0, Y + H - 0.75 - rnd() * 0.15, z + bay / 2))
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
  const geos = useMemo(() => BRIDGES.map((br, i) => bridgeGeo(Math.abs(br.z1 - br.z0), 40 + i * 7, i === 1)), [])
  return BRIDGES.map((br, i) => (
    <group key={i} position={[br.x, 0, (br.z0 + br.z1) / 2]}>
      <mesh geometry={geos[i]} material={mat} castShadow receiveShadow />
      {/* a vinyl banner still tied to the plaza side of the west bridge */}
      {i === 0 && <Decal art="sloganSlop" p={[W / 2 + 0.02, Y + 0.62, 0.4]} s={[5.6, 1.12]} rot={[0, Math.PI / 2, -0.012]} glow={0.2} />}
    </group>
  ))
}
