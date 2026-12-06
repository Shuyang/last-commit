import { useMemo } from 'react'
import * as THREE from 'three'
import { box, fuse, paint, pipe, rod, V, xform } from './fableGeo.js'

// The tree-walk sign by the fountain: a trailside board on two timber posts with
// a little shingle cap. Ivy has come over from the cracked fountain rim, up the
// posts and across the lower half of the board; pulling it away (chapter 4)
// leaves the stems on the posts and a torn curtain hanging off one side.
// Local frame: the board faces +z, the fountain is behind it (-z).

const at = (g, x, y, z, rot) => xform(g, { rot, pos: [x, y, z] })
const WOOD = ['#6b5236', '#5c4630', '#77603f']
const LEAF = ['#4b6a36', '#5f7a3c', '#3f5c30', '#6f8a40', '#557238']
const DRY = ['#9a7a3a', '#7d5a2c']
const BOARD_Y = 1.15

function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

// One ivy leaf: five lobes, folded a little along the midrib. Lies in the xy
// plane with its stalk at the origin and its tip towards +y, facing +z.
const OUTLINE = [[0, -0.02], [0.3, -0.2], [0.56, 0.02], [0.4, 0.2], [0.5, 0.52], [0.2, 0.5], [0, 1]]
export function ivyLeaf(size, color, fold) {
  const pts = [...OUTLINE, ...OUTLINE.slice(1, -1).reverse().map(([x, y]) => [-x, y])]
  const v = []
  const c = [0, 0.3, -fold]
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % pts.length]
    v.push(c[0], c[1], c[2], a[0], a[1], Math.abs(a[0]) * fold, b[0], b[1], Math.abs(b[0]) * fold)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3))
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(v.length), 3))
  g.scale(size, size, size)
  return paint(g, color)
}

function frameGeo() {
  const p = []
  const rnd = rng(5)
  for (const s of [-1, 1]) {
    p.push(at(box(0.075, 1.72, 0.075, WOOD[s > 0 ? 0 : 1]), s * 0.47, 0.86, 0, [0, 0, s * 0.012]))
    p.push(at(box(0.11, 0.05, 0.11, '#4a4d4a'), s * 0.47, 0.14, 0)) // steel shoe on the paving
  }
  // backing board, rails, and a cap of five weathered shingles
  p.push(at(box(0.88, 0.88, 0.035, '#263a2e'), 0, BOARD_Y, 0.028))
  p.push(at(box(0.9, 0.05, 0.06, WOOD[2]), 0, BOARD_Y - 0.45, 0.02))
  p.push(at(box(0.9, 0.05, 0.06, WOOD[2]), 0, BOARD_Y + 0.45, 0.02))
  for (let i = 0; i < 5; i++) {
    p.push(at(box(0.235, 0.022, 0.3, ['#7a6a55', '#6d5d49', '#85745c'][i % 3]), -0.48 + i * 0.24, 1.76 + rnd() * 0.012, 0.03, [0.32, 0, (rnd() - 0.5) * 0.04]))
  }
  p.push(at(box(1.16, 0.03, 0.05, WOOD[1]), 0, 1.79, -0.1))
  // bolt heads
  for (const s of [-1, 1]) for (const y of [BOARD_Y - 0.45, BOARD_Y + 0.45]) p.push(at(box(0.02, 0.02, 0.012, '#2c2e2c'), s * 0.47, y, 0.055))
  return fuse(p, { jitter: 0.07, seed: 12 })
}

// stems and leaves that stay whatever happens: up the posts, along the ground from the fountain
function ivyGeo() {
  const p = []
  const rnd = rng(77)
  const leafAt = (x, y, z, size, rot, dry) =>
    p.push(at(ivyLeaf(size, dry ? DRY[Math.floor(rnd() * 2)] : LEAF[Math.floor(rnd() * LEAF.length)], 0.12 + rnd() * 0.2), x, y, z, rot))
  const stem = (pts, r, every, spread, flat) => {
    const curve = new THREE.CatmullRomCurve3(pts)
    p.push(pipe(pts, r, '#5a4a30', Math.max(8, pts.length * 5), 4))
    const n = Math.floor(curve.getLength() / every)
    for (let i = 1; i <= n; i++) {
      const q = curve.getPointAt(i / (n + 1))
      const size = 0.085 + rnd() * 0.055
      const rot = flat
        ? [-Math.PI / 2 + (rnd() - 0.5) * 0.7, 0, rnd() * 6.28]
        : [(rnd() - 0.5) * 0.9, (rnd() - 0.5) * 1.4, Math.PI + (rnd() - 0.5) * 1.6]
      leafAt(q.x + (rnd() - 0.5) * spread, q.y + (flat ? 0.012 + rnd() * 0.03 : (rnd() - 0.5) * spread), q.z + (flat ? (rnd() - 0.5) * spread : 0.02 + rnd() * 0.03), size, rot, rnd() < 0.08)
    }
  }
  // spiralling up each post
  for (const s of [-1, 1]) {
    const top = s < 0 ? 1.62 : 1.05
    const pts = []
    for (let i = 0; i <= 9; i++) {
      const t = i / 9
      const a = t * 7 + s
      pts.push(V(s * 0.47 + Math.cos(a) * 0.055, 0.13 + t * (top - 0.13), Math.sin(a) * 0.055 + 0.01))
    }
    stem(pts, 0.011, 0.075, 0.07)
  }
  // a shoot that has reached the cap and hangs off its corner
  stem([V(-0.47, 1.6, 0.04), V(-0.52, 1.74, 0.1), V(-0.4, 1.8, 0.17), V(-0.3, 1.72, 0.2), V(-0.27, 1.58, 0.19)], 0.007, 0.065, 0.05)
  // runners over the paving, back to the fountain rim
  stem([V(-0.47, 0.13, 0), V(-0.4, 0.125, -0.3), V(-0.1, 0.125, -0.62), V(0.05, 0.125, -0.95), V(-0.08, 0.125, -1.3)], 0.012, 0.085, 0.14, true)
  stem([V(0.47, 0.13, 0), V(0.55, 0.125, -0.28), V(0.42, 0.125, -0.7), V(0.6, 0.125, -1.2)], 0.01, 0.09, 0.14, true)
  stem([V(-0.47, 0.13, 0.03), V(-0.3, 0.125, 0.2), V(0.02, 0.125, 0.26), V(0.3, 0.125, 0.14), V(0.47, 0.13, 0.04)], 0.009, 0.08, 0.12, true)
  return fuse(p, { jitter: 0.1, seed: 31 })
}

// the curtain over the lower half of the board (cleared = false), or what is left of it
function curtainGeo(cleared) {
  const p = []
  const rnd = rng(cleared ? 404 : 303)
  const top = (x) => BOARD_Y + 0.06 + Math.sin(x * 7 + 1) * 0.035 + Math.sin(x * 19) * 0.02
  if (!cleared) {
    // woody stems crossing the face
    for (const [y0, y1, sag] of [[0.78, 0.9, 0.05], [0.95, 1.02, -0.04], [1.1, 1.16, 0.03]]) {
      p.push(pipe([V(-0.5, y0, 0.05), V(-0.2, (y0 + y1) / 2 - sag, 0.075), V(0.15, y1 + sag, 0.08), V(0.5, y1 - 0.02, 0.05)], 0.009, '#5a4a30', 14, 4))
    }
    // shadow under the leaves, so nothing reads through the gaps
    p.push(at(box(0.84, 0.44, 0.012, '#22331f'), 0, BOARD_Y - 0.2, 0.056))
    p.push(at(box(0.5, 0.07, 0.012, '#22331f'), -0.1, BOARD_Y + 0.04, 0.056))
    for (let x = -0.46; x <= 0.461; x += 0.052) {
      for (let y = 0.66; y < top(x); y += 0.047) {
        const dry = rnd() < 0.05
        const size = 0.09 + rnd() * 0.05
        p.push(at(ivyLeaf(size, dry ? DRY[Math.floor(rnd() * 2)] : LEAF[Math.floor(rnd() * LEAF.length)], 0.1 + rnd() * 0.22),
          x + (rnd() - 0.5) * 0.05, y + size * 0.6 + (rnd() - 0.5) * 0.04, 0.07 + rnd() * 0.05,
          [(rnd() - 0.5) * 0.7, (rnd() - 0.5) * 0.8, Math.PI + (rnd() - 0.5) * 1.5]))
      }
    }
    // a few tendrils let go and dangle below the board
    for (const x of [-0.3, -0.05, 0.22, 0.36]) {
      const len = 0.12 + rnd() * 0.2
      p.push(rod(V(x, 0.7, 0.08), V(x + 0.02, 0.7 - len, 0.09), 0.005, 0.003, '#5a4a30', 4))
      for (let k = 0; k < 3; k++) p.push(at(ivyLeaf(0.07, LEAF[k % LEAF.length], 0.2), x + (rnd() - 0.5) * 0.05, 0.7 - (len * (k + 1)) / 3, 0.09, [0.2, rnd() - 0.5, Math.PI + (rnd() - 0.5)]))
    }
  } else {
    // pulled aside: the mat hangs off the right-hand post, a few rootlets still stuck to the board
    p.push(pipe([V(0.5, 1.12, 0.06), V(0.58, 0.95, 0.1), V(0.62, 0.7, 0.12), V(0.57, 0.42, 0.1), V(0.6, 0.2, 0.12)], 0.01, '#5a4a30', 14, 4))
    p.push(pipe([V(0.5, 1.0, 0.07), V(0.68, 0.86, 0.13), V(0.72, 0.6, 0.14), V(0.69, 0.36, 0.12)], 0.008, '#5a4a30', 12, 4))
    for (let i = 0; i < 70; i++) {
      const y = 0.18 + rnd() * 0.98
      const x = 0.6 + (rnd() - 0.5) * 0.26 + (1.16 - y) * 0.03
      const size = 0.085 + rnd() * 0.05
      p.push(at(ivyLeaf(size, rnd() < 0.1 ? DRY[0] : LEAF[Math.floor(rnd() * LEAF.length)], 0.1 + rnd() * 0.2), x, y, 0.09 + rnd() * 0.08, [(rnd() - 0.5) * 0.9, (rnd() - 0.5) * 1.4, Math.PI + (rnd() - 0.5) * 1.2]))
    }
    for (let i = 0; i < 9; i++) {
      const x = -0.38 + rnd() * 0.76
      const y = 0.74 + rnd() * 0.4
      p.push(at(box(0.004, 0.03 + rnd() * 0.05, 0.003, '#3a3324'), x, y, 0.053, [0, 0, (rnd() - 0.5) * 1.2]))
    }
    // torn leaves on the paving in front
    for (let i = 0; i < 14; i++) {
      p.push(at(ivyLeaf(0.08 + rnd() * 0.04, rnd() < 0.3 ? DRY[1] : LEAF[i % LEAF.length], 0.1), (rnd() - 0.5) * 0.9, 0.125 + rnd() * 0.01, 0.15 + rnd() * 0.45, [-Math.PI / 2 + (rnd() - 0.5) * 0.3, 0, rnd() * 6.28]))
    }
  }
  return fuse(p, { jitter: 0.1, seed: 9 })
}

const woodMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })
const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true, side: THREE.DoubleSide })

export function PlantSignFable({ map, cleared }) {
  const frame = useMemo(frameGeo, [])
  const ivy = useMemo(ivyGeo, [])
  const curtain = useMemo(() => curtainGeo(cleared), [cleared])
  return (
    <group>
      <mesh geometry={frame} material={woodMat} castShadow receiveShadow />
      <mesh position={[0, BOARD_Y, 0.047]}>
        <planeGeometry args={[0.8, 0.8]} />
        <meshStandardMaterial map={map} roughness={0.9} emissive="#fff" emissiveMap={map} emissiveIntensity={0.3} />
      </mesh>
      <mesh geometry={ivy} material={leafMat} castShadow receiveShadow />
      <mesh geometry={curtain} material={leafMat} castShadow />
    </group>
  )
}
