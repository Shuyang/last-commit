import { useMemo } from 'react'
import * as THREE from 'three'
import { mulberry32 } from './random.js'
import { V, ball, box, cone, fuse, paint, rod, taperPipe, xform } from './fableGeo.js'

// The plaza fountain, second take: a moulded stone basin with a bite broken out
// of its rim, a split pedestal where the crape myrtle pushed through, the
// fluted column and upper bowl lying where they fell, green standing water
// with algae, lily pads, cattails and drifted petals.
// Three merged meshes plus the water. The tree itself is in TreesFable.jsx.
// The old fountain is still in Props.jsx; add ?oldmodels to the URL to see it.

const STONE = ['#aaa699', '#a09c8f', '#b3ae9f']
const STONE_DARK = '#7d7a6e'
const MOSS = '#737d4c'

const stoneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, side: THREE.DoubleSide })
const greenMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide })
const waterMat = new THREE.MeshStandardMaterial({ color: '#33442a', roughness: 0.12, metalness: 0.15 })

const lathe = (pts, segs, start = 0, len = Math.PI * 2, color = STONE[0]) =>
  paint(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs, start, len), color)

// direction on the ground for a lathe angle
const dir = (a, r, y = 0) => V(Math.sin(a) * r, y, Math.cos(a) * r)

const BITE = 2.2 // where the rim is broken out (radians)
const BITE_W = 0.75
const LUNCH_A = Math.atan2(0.55, -2.5) // angle of SupplyDrone's RIM_BOX (the 6/21 lunch box on the rim)
const CRACK = 5.1
const CRACK_W = 0.1

function buildStone() {
  const rnd = mulberry32(12)
  const parts = []
  // lower wall: complete, it still holds water
  parts.push(lathe([[2.9, 0], [2.9, 0.12], [2.73, 0.15], [2.68, 0.45], [2.46, 0.45], [2.46, 0.08]], 24))
  // upper wall and coping, in two arcs
  const upper = [[2.68, 0.45], [2.66, 0.55], [2.82, 0.6], [2.82, 0.72], [2.36, 0.72], [2.36, 0.62], [2.46, 0.56], [2.46, 0.45]]
  const a0 = BITE + BITE_W / 2
  const a1 = CRACK - CRACK_W / 2
  const a2 = CRACK + CRACK_W / 2
  const a3 = BITE - BITE_W / 2 + Math.PI * 2
  parts.push(lathe(upper, 12, a0, a1 - a0, STONE[1]))
  parts.push(lathe(upper, 9, a2, a3 - a2, STONE[0]))
  // ragged ends where it broke
  for (const [a, s] of [[a0, 1], [a3, -1], [a1, -1], [a2, 1]]) {
    const p = dir(a + s * 0.03, 2.58, 0.58)
    parts.push(xform(box(0.44, 0.27, 0.1, STONE[2]), { rot: [0, a, 0], pos: [p.x, p.y, p.z] }))
  }
  // the chunks that came out of the bite
  for (let i = 0; i < 7; i++) {
    const a = BITE + (rnd() - 0.5) * 1.1
    const r = i < 3 ? 1.9 + rnd() * 0.4 : 3.0 + rnd() * 0.9
    const s = 0.16 + rnd() * 0.2
    const p = dir(a, r, i < 3 ? 0.3 : s * 0.4)
    parts.push(xform(box(s * 1.6, s, s * 1.2, STONE[i % 3]), { rot: [rnd() * 0.6, rnd() * 3, rnd() * 0.6], pos: [p.x, p.y, p.z] }))
  }
  // basin floor
  const floor = new THREE.CircleGeometry(2.5, 20)
  floor.rotateX(-Math.PI / 2)
  parts.push(xform(paint(floor, STONE_DARK), { pos: [0, 0.1, 0] }))

  // pedestal, split in two by the tree
  for (const s of [1, -1]) {
    const half = new THREE.CylinderGeometry(0.62, 0.78, 0.62, 8, 1, false, s > 0 ? 0 : Math.PI, Math.PI)
    const lid = new THREE.CylinderGeometry(0.72, 0.72, 0.1, 8, 1, false, s > 0 ? 0 : Math.PI, Math.PI)
    lid.translate(0, 0.36, 0)
    for (const g of [half, lid]) parts.push(xform(paint(g, STONE[s > 0 ? 0 : 2]), { rot: [0, 0.5, s * -0.2], pos: [s * 0.42, 0.42, s * 0.1] }))
  }
  // the fluted column, snapped: one length propped on the rim, the capital in the water
  const A = V(-0.75, 0.42, 0.5)
  const B = V(-2.55, 0.86, 1.25)
  parts.push(rod(A, B, 0.3, 0.26, STONE[2], 10))
  parts.push(rod(A.clone().lerp(B, -0.04), A.clone().lerp(B, 0.08), 0.37, 0.37, STONE[1], 10))
  const C = V(-0.2, 0.3, 1.75)
  const D = V(0.75, 0.38, 2.0)
  parts.push(rod(C, D, 0.25, 0.24, STONE[0], 10))
  parts.push(rod(D.clone().lerp(C, 0.12), D.clone().lerp(C, -0.1), 0.4, 0.34, STONE[1], 10))
  parts.push(rod(D.clone().lerp(C, -0.1), D.clone().lerp(C, -0.2), 0.44, 0.44, STONE[2], 4))
  // the upper bowl, tipped against the wall with a piece gone
  const bowl = lathe([[0.16, 0], [0.9, 0.1], [1.2, 0.3], [1.26, 0.4], [1.12, 0.39], [0.82, 0.2], [0.16, 0.12]], 14, 0.4, 5.2, STONE[1])
  parts.push(xform(bowl, { rot: [0.95, 0.2, 0.45], pos: [1.35, 0.42, -0.95] }))

  const stone = fuse(parts, {
    jitter: 0.06, seed: 31,
    stain: { color: MOSS, mask: (x, y, z, r) => (y > 0.66 ? (r > 0.4 ? 0.55 : 0.12) : y < 0.3 ? 0.3 + r * 0.25 : r > 0.82 ? 0.35 : 0) },
  })
  return stone
}

function buildGreen() {
  const rnd = mulberry32(44)
  const parts = []
  // soil heaped where the pedestal split, and roots feeling their way out
  parts.push(xform(ball(1, '#4d3d2e', 1), { scale: [0.95, 0.42, 0.85], pos: [0, 0.34, 0] }))
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + rnd() * 0.5
    const len = 1.0 + rnd() * 0.9
    parts.push(taperPipe([V(Math.cos(a) * 0.12, 0.62, Math.sin(a) * 0.12), V(Math.cos(a) * 0.5, 0.56 + rnd() * 0.1, Math.sin(a) * 0.5), V(Math.cos(a + 0.3) * len * 0.8, 0.36, Math.sin(a + 0.3) * len * 0.8), V(Math.cos(a + 0.5) * len, 0.24, Math.sin(a + 0.5) * len)], 0.075, 0.02, '#bfa88e', 6, 5))
  }
  // moss cushions along the coping
  for (let i = 0; i < 12; i++) {
    const a = rnd() * 6.28
    if (Math.abs(a - BITE) < BITE_W / 2 + 0.1) continue
    const p = dir(a, 2.45 + rnd() * 0.3, 0.73)
    const s = 0.12 + rnd() * 0.16
    if (Math.abs(a - LUNCH_A) < 0.28) continue // keep the rim clear under the ch2 lunch box (SupplyDrone RIM_BOX)
    parts.push(xform(ball(1, ['#6c7a3a', '#7d8a42', '#5c6c36'][i % 3], 1), { scale: [s * 1.6, s * 0.45, s], rot: [0, a, 0], pos: [p.x, p.y, p.z] }))
  }
  // algae mats on the water
  for (let i = 0; i < 9; i++) {
    const a = rnd() * 6.28
    const r = 0.9 + rnd() * 1.3
    const m = new THREE.CircleGeometry(0.25 + rnd() * 0.4, 7)
    m.rotateX(-Math.PI / 2)
    parts.push(xform(paint(m, ['#5f7a2e', '#718536', '#4f6a2c'][i % 3]), { scale: [1 + rnd(), 1, 1], rot: [0, rnd() * 3, 0], pos: [Math.cos(a) * r, 0.305 + i * 0.001, Math.sin(a) * r] }))
  }
  // lily pads, a couple in flower
  for (let i = 0; i < 9; i++) {
    const a = 3.6 + rnd() * 2.6
    const r = 1.2 + rnd() * 1.0
    const pad = new THREE.CircleGeometry(0.16 + rnd() * 0.1, 8, 0, 5.6)
    pad.rotateX(-Math.PI / 2)
    const p = [Math.cos(a) * r, 0.318 + i * 0.001, Math.sin(a) * r]
    parts.push(xform(paint(pad, ['#4f7a3a', '#5a8a40'][i % 2]), { rot: [0, rnd() * 6, 0], pos: p }))
    if (i % 4 === 0) parts.push(xform(cone(0.07, 0.1, '#f4e9ee', 6), { rot: [Math.PI, 0, 0], pos: [p[0] + 0.05, p[1] + 0.06, p[2]] }))
  }
  // cattails by the broken column
  for (let i = 0; i < 7; i++) {
    const x = -1.5 + rnd() * 0.8
    const z = -1.2 + rnd() * 0.9
    const h = 1.0 + rnd() * 0.7
    const lean = V((rnd() - 0.5) * 0.3, h, (rnd() - 0.5) * 0.3)
    parts.push(rod(V(x, 0.28, z), V(x + lean.x, 0.28 + h, z + lean.z), 0.012, 0.008, '#6f8040', 4))
    if (i % 2 === 0) parts.push(rod(V(x + lean.x * 0.78, 0.28 + h * 0.78, z + lean.z * 0.78), V(x + lean.x * 0.95, 0.28 + h * 0.95, z + lean.z * 0.95), 0.03, 0.03, '#5a3d28', 5))
    // a blade or two
    const b = V(x + (rnd() - 0.5) * 0.5, 0.28 + h * 0.8, z + (rnd() - 0.5) * 0.5)
    parts.push(rod(V(x + 0.03, 0.28, z), b, 0.018, 0.002, '#7d8e45', 3))
  }
  // weeds in the bite and round the foot of the wall
  for (let i = 0; i < 26; i++) {
    const inBite = i < 8
    const a = inBite ? BITE + (rnd() - 0.5) * BITE_W : rnd() * 6.28
    const p = dir(a, inBite ? 2.5 + rnd() * 0.25 : 2.92 + rnd() * 0.2, inBite ? 0.45 : 0.1)
    for (let k = 0; k < 3; k++) {
      const tip = p.clone().add(V((rnd() - 0.5) * 0.3, 0.25 + rnd() * 0.3, (rnd() - 0.5) * 0.3))
      parts.push(rod(p, tip, 0.016, 0.002, ['#8f9a48', '#b79a48', '#7a8a40'][Math.floor(rnd() * 3)], 3))
    }
  }
  // crape myrtle petals: thick under the crown (on the water, the coping, the soil round the stems),
  // thinning out across the paving, with a drift blown up against the foot of the wall downwind
  const PETAL = ['#ffc2dc', '#f285b4', '#f7a8cc', '#e56aa2']
  const petal = (x, y, z, big) => {
    const pt = new THREE.CircleGeometry((0.028 + rnd() * 0.022) * (big ? 1.25 : 1), 3 + Math.floor(rnd() * 3))
    pt.rotateX(-Math.PI / 2)
    parts.push(xform(paint(pt, PETAL[Math.floor(rnd() * 4)]), { scale: [1, 1, 0.6 + rnd() * 0.5], rot: [(rnd() - 0.5) * 0.25, rnd() * 6.28, (rnd() - 0.5) * 0.25], pos: [x, y + 0.004 + rnd() * 0.004, z] }))
  }
  for (let i = 0; i < 230; i++) {
    const a = rnd() * 6.28
    const r = 0.75 + Math.pow(rnd(), 0.8) * 4.6
    if (r > 2.84 && rnd() < (r - 2.84) / 2.6) continue // fewer the further from the tree
    const y = r < 2.36 ? 0.322 : r < 2.84 ? 0.735 : 0.13
    if (r > 2.3 && r < 2.9 && Math.abs(a - BITE) < BITE_W / 2) continue
    petal(Math.sin(a) * r, y, Math.cos(a) * r, r < 2.84)
  }
  for (let i = 0; i < 46; i++) {
    const a = 0.75 + (rnd() - 0.5) * 1.5 // the lee side: south-east of the basin
    const r = 2.93 + Math.pow(rnd(), 2.2) * 0.75
    petal(Math.sin(a) * r, 0.13, Math.cos(a) * r, true)
  }
  // a few caught on the heap of soil between the stems
  for (let i = 0; i < 16; i++) {
    const a = rnd() * 6.28
    const r = 0.3 + rnd() * 0.5
    petal(Math.cos(a) * r, 0.34 + 0.42 * Math.sqrt(Math.max(0, 1 - (r * Math.cos(a) / 0.95) ** 2 - (r * Math.sin(a) / 0.85) ** 2)), Math.sin(a) * r, true)
  }
  // the old bronze jet, bent over, green with verdigris
  parts.push(taperPipe([V(0.5, 0.75, 0.25), V(0.58, 1.15, 0.3), V(0.8, 1.38, 0.42), V(1.05, 1.3, 0.55)], 0.035, 0.03, '#5f8f7c', 6, 5))
  return fuse(parts, { jitter: 0.09, seed: 8 })
}

export function FountainFable() {
  const stone = useMemo(buildStone, [])
  const green = useMemo(buildGreen, [])
  return (
    <group>
      <mesh geometry={stone} material={stoneMat} castShadow receiveShadow />
      <mesh geometry={green} material={greenMat} castShadow receiveShadow />
      <mesh position={[0, 0.3, 0]} rotation={[-Math.PI / 2, 0, 0]} material={waterMat} receiveShadow>
        <circleGeometry args={[2.47, 24]} />
      </mesh>
    </group>
  )
}
