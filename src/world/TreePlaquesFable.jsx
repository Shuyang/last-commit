import { useMemo } from 'react'
import * as THREE from 'three'
import { PATHS } from './layout.js'
import { heightAt } from './terrain.js'
import { PINE_CARVED, TREES } from './vegetation.js'
import { V, ball, box, fuse, paint, rod, xform } from './fableGeo.js'
import { Decal } from './PosterArt.jsx'

// Campus Tree Walk: a small enamel plaque on a short stake at the foot of one
// tree of each kind, the way an arboretum labels things. Stop 1, the crape
// myrtle by the fountain, lies under fallen leaves until they are brushed off
// (flags.vinesCleared, chapter 4): its text holds the ssh password.

const at = (g, x, y, z, rot) => xform(g, { rot, pos: [x, y, z] })
const TILT = -0.95 // the plate leans back to face someone standing over it
const DRY = ['#b0822e', '#8a5a26', '#c79a3c', '#b5522c', '#9a6a30', '#c9702e', '#a8402a', '#d4a03a']
const DAMP = ['#5a4024', '#4a3520', '#644628']
const PETAL = ['#e58ab0', '#d2649a', '#f0b0cc']
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })
const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, side: THREE.DoubleSide })

function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

// One fallen crape-myrtle leaf lying in the xy plane, tip towards +x: a pointed oval creased along the
// midrib (the two halves are slightly different tones), edges curled up by `curl`, with a short stalk.
function leaf(len, color, curl = 0.25) {
  const c = new THREE.Color(color)
  const dark = '#' + c.clone().multiplyScalar(0.78).getHexString()
  const wid = len * 0.46
  const N = 6
  const out = []
  for (const side of [-1, 1]) {
    const v = []
    const pt = (i) => {
      const t = i / N
      const hw = (wid / 2) * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.8)
      const x = (t - 0.5) * len
      const bend = Math.sin(t * Math.PI) * len * 0.05
      return [[x, 0, bend], [x, side * hw, bend + hw * curl]]
    }
    for (let i = 0; i < N; i++) {
      const [a0, a1] = pt(i)
      const [b0, b1] = pt(i + 1)
      v.push(...a0, ...b0, ...b1, ...a0, ...b1, ...a1)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3))
    g.computeVertexNormals()
    out.push(paint(g, side < 0 ? dark : color))
  }
  out.push(rod(V(-len / 2, 0, 0), V(-len * 0.72, 0, len * 0.03), len * 0.016, len * 0.01, dark, 3))
  return out
}
// a crinkled pink petal: a small bent disc
function petal(size, color) {
  const g = new THREE.CircleGeometry(size / 2, 5)
  const pos = g.attributes.position
  for (let i = 1; i < pos.count; i++) pos.setZ(i, (i % 2 ? 0.25 : -0.05) * size)
  return [paint(g, color)]
}
const put = (parts, x, y, z, rot) => parts.map((g) => xform(g, { rot, pos: [x, y, z] }))

// The myrtle plaque stands on the plaza paving, south-west of the fountain rim.
// `y` is where the text is, for the interactable.
export const PLANT_SIGN = { x: -1.55, z: 3.35, yaw: -0.25, y: 0.24 }
const PAVING = 0.12

const KINDS = [['oak', 'treeTagOak'], ['redwood', 'treeTagRedwood'], ['plane', 'treeTagPlane'], ['pistache', 'treeTagPistache'], ['olive', 'treeTagOlive'], ['pine', 'treeTagPine']]

// one tree per kind: the full-grown one nearest a walk, plaque on the walk side of the trunk
export const TREE_PLAQUES = KINDS.map(([kind, art]) => {
  let best = null
  for (const t of TREES) {
    if (t.kind !== kind || t.s < 0.75 || t === PINE_CARVED) continue
    for (const p of PATHS.slice(0, 8)) {
      const px = Math.max(p.x - p.w / 2, Math.min(p.x + p.w / 2, t.x))
      const pz = Math.max(p.z - p.d / 2, Math.min(p.z + p.d / 2, t.z))
      const d = Math.hypot(px - t.x, pz - t.z)
      if (d > 1.6 && (!best || d < best.d)) best = { d, t, px, pz }
    }
  }
  if (!best) return null
  const { t, px, pz, d } = best
  const r = Math.min(1.25, d - 0.35) + (kind === 'redwood' ? 0.6 : 0)
  const x = t.x + ((px - t.x) / d) * r
  const z = t.z + ((pz - t.z) / d) * r
  return { kind, art, x, z, yaw: Math.atan2(px - t.x, pz - t.z), y: heightAt(x, z) + 0.6 }
}).filter(Boolean)

function stakeGeo(h, w, d, tilt = TILT) {
  const p = []
  p.push(at(box(0.05, h, 0.05, '#4a4d4a'), 0, h / 2, -0.03))
  p.push(at(box(w + 0.03, d + 0.03, 0.02, '#1d2f24'), 0, h, 0, [tilt, 0, 0]))
  return fuse(p, { jitter: 0.05, seed: 3 })
}

// The same plaque with its stake snapped near the ground: the plate has gone over backwards and lies
// face up on the paving at the origin, the broken length of stake under it pointing back at the stump.
function brokenGeo(h, w, d, tilt) {
  const p = []
  p.push(at(box(w + 0.03, d + 0.03, 0.02, '#1d2f24'), 0, h, 0, [tilt, 0, 0]))
  p.push(at(box(0.05, 0.05, 0.4, '#4a4d4a'), 0, 0.03, 0.2, [0.06, 0, 0]))
  // the stump, bent over where it tore, rust at the break
  p.push(at(box(0.05, 0.12, 0.05, '#4a4d4a'), 0.015, 0.06, 0.47))
  p.push(at(box(0.05, 0.05, 0.05, '#4a4d4a'), 0.015, 0.125, 0.455, [-0.7, 0, 0]))
  p.push(at(box(0.052, 0.012, 0.052, '#8a5230'), 0.015, 0.145, 0.44, [-0.7, 0, 0]))
  p.push(at(box(0.052, 0.012, 0.052, '#8a5230'), 0, 0.045, 0.405, [0.06 + Math.PI / 2, 0, 0]))
  // the concrete collar it was set in
  p.push(at(box(0.14, 0.02, 0.14, '#9a968a'), 0.015, 0.01, 0.47, [0, 0.3, 0]))
  return fuse(p, { jitter: 0.05, seed: 4 })
}

function Plaque({ art, h = 0.55, w = 0.36, d = 0.26, tilt = TILT, broken = false, children }) {
  const geo = useMemo(() => (broken ? brokenGeo(h, w, d, tilt) : stakeGeo(h, w, d, tilt)), [h, w, d, tilt, broken])
  return (
    <group>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      <group position={[0, h, 0]} rotation={[tilt, 0, 0]}>
        <Decal art={art} p={[0, 0, 0.012]} s={[w, d]} glow={0.22} />
        {children}
      </group>
    </group>
  )
}

export function TreePlaques() {
  return (
    <group>
      {TREE_PLAQUES.map((p) => (
        <group key={p.kind} position={[p.x, heightAt(p.x, p.z), p.z]} rotation={[0, p.yaw, 0]}>
          <Plaque art={p.art} />
        </group>
      ))}
    </group>
  )
}

// Leaves lying on the myrtle plate (in the plate's own frame: x right, y up the plate, z out of it).
// About half the plate shows, so it can be found: the header and the plain lines are clear, but a
// band of leaves lies across the name and the Latin, and a clump over "The only crape myrtle on
// campus", which are the lines that give the ssh password away.
function coverGeo(w, d) {
  const p = []
  const rnd = rng(61)
  // [centre x, centre y, half width, half height, leaves]
  const zones = [[0, d * 0.16, w / 2 + 0.01, d * 0.125, 46], [-w * 0.12, -d * 0.325, w * 0.4, d * 0.045, 18]]
  for (const [cx, cy, hw, hh, n] of zones) {
    // a damp, dark bottom layer of big overlapping leaves, so nothing reads through the gaps
    const cols = Math.ceil((hw * 2) / 0.04)
    const rows = Math.max(2, Math.ceil((hh * 2) / 0.022))
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x = cx - hw + ((i + 0.5) / cols) * hw * 2 + (rnd() - 0.5) * 0.012
      const y = cy - hh + ((j + 0.5) / rows) * hh * 2 + (rnd() - 0.5) * 0.008
      p.push(...put(leaf(0.085 + rnd() * 0.02, DAMP[(i + j) % 3], 0.05), x, y, 0.012 + rnd() * 0.004, [0, 0, (rnd() - 0.5) * 1.2 + (j % 2 ? 0 : Math.PI)]))
    }
    // the dry, bright ones on top, curled, every way round
    for (let i = 0; i < n; i++) {
      const x = cx + (rnd() - 0.5) * hw * 2.1
      const y = cy + (rnd() - 0.5) * hh * 2.2
      const z = 0.022 + rnd() * 0.016
      const rot = [(rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.3, rnd() * 6.28]
      if (rnd() < 0.16) p.push(...put(petal(0.028, PETAL[i % 3]), x, y, z + 0.006, rot))
      else p.push(...put(leaf(0.06 + rnd() * 0.035, DRY[Math.floor(rnd() * DRY.length)], 0.2 + rnd() * 0.35), x, y, z, rot))
    }
  }
  // a twig and two seed capsules across the name band
  p.push(rod(V(-w * 0.3, d * 0.2, 0.045), V(w * 0.22, d * 0.1, 0.05), 0.004, 0.0025, '#4a3526', 4))
  p.push(rod(V(w * 0.02, d * 0.14, 0.048), V(w * 0.1, d * 0.2, 0.052), 0.003, 0.002, '#4a3526', 3))
  for (const [x, y] of [[w * 0.1, d * 0.2], [w * 0.22, d * 0.1]]) p.push(xform(ball(0.011, '#5a3f28', 0), { pos: [x, y, 0.054] }))
  // strays over the edges and onto the paving
  for (let i = 0; i < 18; i++) {
    const side = rnd() < 0.5 ? -1 : 1
    p.push(...put(leaf(0.06 + rnd() * 0.04, DRY[Math.floor(rnd() * DRY.length)], 0.2 + rnd() * 0.3), side * (w / 2 + rnd() * 0.26), (rnd() - 0.5) * (d + 0.3), 0.012 + rnd() * 0.02, [(rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.3, rnd() * 6.28]))
  }
  return fuse(p, { jitter: 0.1, seed: 62 })
}

// what is always on the paving round the stake, and what lands there once the plate is brushed off
function litterGeo(cleared) {
  const p = []
  const rnd = rng(cleared ? 71 : 70)
  const n = cleared ? 80 : 26
  for (let i = 0; i < n; i++) {
    // brushed-off leaves land in two drifts either side of the stake
    const side = rnd() < 0.5 ? -1 : 1
    const drift = cleared && i > 26
    const x = drift ? side * (0.3 + rnd() * 0.3) : (rnd() - 0.5) * 1.3
    const z = drift ? (rnd() - 0.4) * 0.5 : (rnd() - 0.4) * 0.9
    const y = PAVING + 0.008 + rnd() * (drift ? 0.05 : 0.012)
    const rot = [-Math.PI / 2 + (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.4, rnd() * 6.28]
    if (rnd() < 0.2) p.push(...put(petal(0.035, PETAL[i % 3]), x, y, z, rot))
    else p.push(...put(leaf(0.07 + rnd() * 0.045, DRY[Math.floor(rnd() * DRY.length)], 0.2 + rnd() * 0.35), x, y, z, rot))
  }
  return fuse(p, { jitter: 0.1, seed: 63 })
}

// Stop 1. Mounted from StoryProps.jsx with flags.vinesCleared.
export function MyrtlePlaque({ cleared }) {
  // same plate as every other stop on the tree walk (user 12-07), only its stake has snapped
  const W = 0.36
  const D = 0.26
  const cover = useMemo(() => coverGeo(W, D), [])
  const litter = useMemo(() => litterGeo(cleared), [cleared])
  return (
    <group position={[PLANT_SIGN.x, 0, PLANT_SIGN.z]} rotation={[0, PLANT_SIGN.yaw, 0]}>
      <group position={[0, PAVING, 0]}>
        <Plaque art="treeTagMyrtle" h={0.085} w={W} d={D} tilt={-1.44} broken>
          {!cleared && <mesh geometry={cover} material={leafMat} castShadow />}
        </Plaque>
      </group>
      <mesh geometry={litter} material={leafMat} receiveShadow />
    </group>
  )
}
