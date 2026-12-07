import { useMemo } from 'react'
import * as THREE from 'three'
import { PATHS } from './layout.js'
import { heightAt } from './terrain.js'
import { PINE_CARVED, TREES } from './vegetation.js'
import { box, fuse, xform } from './fableGeo.js'
import { Decal } from './PosterArt.jsx'

// Campus Tree Walk: a small enamel plaque on a short stake at the foot of one
// tree of each kind, the way an arboretum labels things. Stop 1, the crape
// myrtle by the fountain, lies under fallen leaves until they are brushed off
// (flags.vinesCleared, chapter 4): its text holds the ssh password.

const at = (g, x, y, z, rot) => xform(g, { rot, pos: [x, y, z] })
const TILT = -0.95 // the plate leans back to face someone standing over it
const DRY = ['#b0822e', '#8a5a26', '#c79a3c', '#7d5a2c', '#9a6a30', '#6b4a24']
const PETAL = ['#e58ab0', '#d2649a', '#f0b0cc']
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })
const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, side: THREE.DoubleSide })

function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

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

function Plaque({ art, h = 0.55, w = 0.36, d = 0.26, tilt = TILT, children }) {
  const geo = useMemo(() => stakeGeo(h, w, d, tilt), [h, w, d, tilt])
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
  const zones = [[0, d * 0.16, w / 2 + 0.01, d * 0.125, 60], [-w * 0.12, -d * 0.325, w * 0.4, d * 0.045, 22]]
  for (const [cx, cy, hw, hh, n] of zones) {
    // a damp mat first, so nothing reads through the gaps
    p.push(at(box(hw * 2, hh * 2, 0.006, '#4a3520'), cx, cy, 0.018))
    for (let i = 0; i < n; i++) {
      const petal = rnd() < 0.18
      const s = petal ? 0.03 : 0.045 + rnd() * 0.03
      p.push(at(box(s, s * 0.62, 0.004, petal ? PETAL[i % 3] : DRY[Math.floor(rnd() * DRY.length)]),
        cx + (rnd() - 0.5) * hw * 2, cy + (rnd() - 0.5) * hh * 2, 0.024 + rnd() * 0.014, [(rnd() - 0.5) * 0.22, (rnd() - 0.5) * 0.22, rnd() * 6.28]))
    }
  }
  // strays over the edges and onto the paving
  for (let i = 0; i < 22; i++) {
    const s = 0.05 + rnd() * 0.04
    const side = rnd() < 0.5 ? -1 : 1
    p.push(at(box(s, s * 0.62, 0.004, DRY[Math.floor(rnd() * DRY.length)]), side * (w / 2 + rnd() * 0.28), (rnd() - 0.5) * (d + 0.3), 0.01 + rnd() * 0.02, [(rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.3, rnd() * 6.28]))
  }
  return fuse(p, { jitter: 0.12, seed: 62 })
}

// what is always on the paving round the stake, and what lands there once the plate is brushed off
function litterGeo(cleared) {
  const p = []
  const rnd = rng(cleared ? 71 : 70)
  const n = cleared ? 80 : 26
  for (let i = 0; i < n; i++) {
    const petal = rnd() < 0.2
    const s = petal ? 0.035 : 0.06 + rnd() * 0.05
    // brushed-off leaves land in two drifts either side of the stake
    const side = rnd() < 0.5 ? -1 : 1
    const x = cleared && i > 26 ? side * (0.3 + rnd() * 0.3) : (rnd() - 0.5) * 1.3
    const z = cleared && i > 26 ? (rnd() - 0.4) * 0.5 : (rnd() - 0.4) * 0.9
    p.push(at(box(s, 0.004, s * 0.62, petal ? PETAL[i % 3] : DRY[Math.floor(rnd() * DRY.length)]), x, PAVING + 0.008 + rnd() * (cleared && i > 26 ? 0.05 : 0.012), z, [(rnd() - 0.5) * 0.4, rnd() * 6.28, (rnd() - 0.5) * 0.4]))
  }
  return fuse(p, { jitter: 0.12, seed: 63 })
}

// Stop 1. Mounted from StoryProps.jsx with flags.vinesCleared.
export function MyrtlePlaque({ cleared }) {
  const W = 0.44
  const D = 0.318
  const cover = useMemo(() => coverGeo(W, D), [])
  const litter = useMemo(() => litterGeo(cleared), [cleared])
  return (
    <group position={[PLANT_SIGN.x, 0, PLANT_SIGN.z]} rotation={[0, PLANT_SIGN.yaw, 0]}>
      <group position={[0, PAVING, 0]}>
        <Plaque art="treeTagMyrtle" h={0.1} w={W} d={D} tilt={-1.32}>
          {!cleared && <mesh geometry={cover} material={leafMat} castShadow />}
        </Plaque>
      </group>
      <mesh geometry={litter} material={leafMat} receiveShadow />
    </group>
  )
}
