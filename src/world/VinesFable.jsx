import { useMemo } from 'react'
import * as THREE from 'three'
import { BUILDINGS, atriumOf } from './layout.js'
import { V, fuse, paint, rod, xform } from './fableGeo.js'

// Ivy on the buildings, as real growth instead of textured cards: woody stems
// that climb from the ground (or spill over the parapet), branch, and carry
// overlapping leaves that thin out towards the tips. One merged vertex-colour
// mesh for the whole campus, flat colour blocks, a few leaves already turning.

const GREEN = ['#2c552d', '#3a6732', '#48773a', '#254628', '#55843f']
const TURN = ['#b5522c', '#c9702e', '#9a3a26', '#c79a3c']
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, side: THREE.DoubleSide })

function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

// A heart-shaped leaf in the xy plane, stalk at the origin, tip towards -y (leaves hang), creased along the midrib.
function leaf(size, color, fold) {
  const o = [[0, 0.02], [0.42, 0.16], [0.5, -0.3], [0, -1], [-0.5, -0.3], [-0.42, 0.16]]
  const v = []
  for (let i = 0; i < o.length; i++) {
    const a = o[i]
    const b = o[(i + 1) % o.length]
    v.push(0, -0.3, -fold * 0.3, a[0], a[1], Math.abs(a[0]) * fold, b[0], b[1], Math.abs(b[0]) * fold)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3))
  g.computeVertexNormals()
  g.scale(size, size, size)
  return paint(g, color)
}

// One plant on a wall, in wall-local coordinates: x along the wall, y up, +z out of the wall.
// `up` plants climb from the ground, the others hang from the top of the wall (height h).
function plant(p, rnd, { x0, h, up, reach, spread, turn }) {
  const stems = [{ x: x0, y: up ? 0 : h + 0.25, a: up ? Math.PI / 2 : -Math.PI / 2, len: reach, w: 1, home: up ? Math.PI / 2 : -Math.PI / 2 }]
  let guard = 0
  while (stems.length && guard++ < 60) {
    const s = stems.pop()
    let { x, y, a } = s
    const steps = Math.floor(s.len / 0.24)
    let prev = V(x, y, 0.03)
    for (let i = 0; i < steps; i++) {
      const t = i / steps
      a += (rnd() - 0.5) * 0.5 + (s.home - a) * 0.12
      x += Math.cos(a) * 0.24
      y += Math.sin(a) * 0.24
      if (y < 0.05 || y > h + 0.3 || Math.abs(x - x0) > spread) break
      // the woody stem, on the thicker parts only
      if (s.w > 0.45 && i % 2 === 1) {
        const q = V(x, y, 0.03)
        p.push(rod(prev, q, 0.03 * s.w * (1 - t * 0.6), 0.03 * s.w * (1 - t * 0.6), '#4a3a2a', 4))
        prev = q
      }
      // leaves: thick near the root of each stem, thinning to single leaves at the tip
      const n = t < 0.5 ? 5 : t < 0.8 ? 3 : 1
      for (let k = 0; k < n; k++) {
        const size = (0.46 - t * 0.16) * (0.8 + rnd() * 0.4)
        const col = rnd() < turn * (0.4 + t) ? TURN[Math.floor(rnd() * TURN.length)] : GREEN[Math.floor(rnd() * GREEN.length)]
        const r = 0.55 * s.w ** 0.5 * (1 - t * 0.5)
        p.push(xform(leaf(size, col, 0.15 + rnd() * 0.25), {
          rot: [(rnd() - 0.5) * 0.5 - 0.15, (rnd() - 0.5) * 0.7, (rnd() - 0.5) * 1.3],
          pos: [x + (rnd() - 0.5) * 2 * r, y + (rnd() - 0.5) * 2 * r + size * 0.4, 0.05 + rnd() * 0.12],
        }))
      }
      if (s.w > 0.3 && rnd() < 0.26) stems.push({ x, y, a: a + (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.6), len: s.len * (1 - t) * (0.45 + rnd() * 0.3), w: s.w * 0.6, home: s.home + (rnd() - 0.5) * 1.2 })
    }
  }
}

function build(floorH) {
  const parts = []
  BUILDINGS.forEach((b, bi) => {
    const rnd = rng(700 + bi * 31)
    const h = b.floors * floorH * (b.ruined ? 0.6 : 1)
    const a = atriumOf(b)
    const faces = [[0, 1, b.w, b.d / 2], [0, -1, b.w, b.d / 2], [1, 0, b.d, b.w / 2], [-1, 0, b.d, b.w / 2]]
    faces.forEach(([nx, nz, len, off]) => {
      const front = a && a.nx === nx && a.nz === nz
      const n = 3 + Math.floor(rnd() * 3)
      for (let i = 0; i < n; i++) {
        let along = (rnd() - 0.5) * (len - 4)
        // keep the way in clear
        if (front && Math.abs(along) < 7) along = Math.sign(along || 1) * (7 + rnd() * Math.max(0, len / 2 - 8.5))
        if (Math.abs(along) > len / 2 - 1) continue
        const up = rnd() < 0.6
        const p = []
        plant(p, rnd, { x0: 0, h, up, reach: up ? h * (0.55 + rnd() * 0.5) : h * (0.25 + rnd() * 0.35), spread: 2.6 + rnd() * 2.2, turn: rnd() < 0.35 ? 0.3 : 0.05 })
        const x = b.x + nx * (off + 0.06) + (nz !== 0 ? along : 0)
        const z = b.z + nz * (off + 0.06) + (nx !== 0 ? along : 0)
        for (const g of p) parts.push(xform(g, { rot: [0, Math.atan2(nx, nz), 0], pos: [x, 0, z] }))
      }
    })
  })
  const g = fuse(parts, { jitter: 0.1, seed: 77 })
  if (typeof window !== 'undefined') window.__vineTris = g.attributes.position.count / 3
  return g
}

export function BuildingVines({ floorH }) {
  const geo = useMemo(() => build(floorH), [floorH])
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />
}
