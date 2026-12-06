import { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { V, ball, box, fuse, paint, pipe, rod, xform } from './fableGeo.js'

// Logoog campus bikes, second take: the four-colour step-through cruisers that
// used to be left all over campus, with baskets, fenders and chain guards, sun
// faded and rusting at the racks. Each bike is a single merged mesh.
// The old model is still in Props.jsx; add ?oldmodels to the URL to see it.

const FADE = new THREE.Color('#cdbfa6')
const faded = (hex, k = 0.28) => '#' + new THREE.Color(hex).lerp(FADE, k).getHexString()
const C = { blue: faded('#3275b5'), red: faded('#cf4a36'), yellow: faded('#e6ab22', 0.18), green: faded('#479a55') }
const STEEL = '#8d8a84'
const RUBBER = '#2a2725'
const SADDLE = '#3a2c25'
const RUST = '#7c4a2e'

// frame / fenders and chain guard / fork and basket / rims
const LIVERY = [
  [C.yellow, C.blue, C.red, C.green],
  [C.blue, C.yellow, C.green, C.red],
  [C.green, C.red, C.yellow, C.blue],
  [C.red, C.green, C.blue, C.yellow],
]

const paintMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0.12, flatShading: true })
const rackMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.2, flatShading: true })

const R = 0.34 // wheel radius
const REAR = V(0, R, -0.52)
const FRONT = V(0, R, 0.56)

function wheel(c, rim, { flat = false } = {}) {
  const hard = []
  const soft = []
  const tire = new THREE.TorusGeometry(R - 0.027, 0.027, 6, 20)
  tire.rotateY(Math.PI / 2)
  if (flat) {
    // a flat tyre sags where it meets the ground
    const p = tire.attributes.position
    for (let i = 0; i < p.count; i++) if (p.getY(i) < -R + 0.09) p.setY(i, -R + 0.03 + (p.getY(i) + R - 0.03) * 0.35)
  }
  soft.push(paint(tire, RUBBER))
  const rimG = new THREE.TorusGeometry(R - 0.058, 0.013, 4, 20)
  rimG.rotateY(Math.PI / 2)
  hard.push(paint(rimG, rim))
  const hub = new THREE.CylinderGeometry(0.022, 0.022, 0.1, 6)
  hub.rotateZ(Math.PI / 2)
  hard.push(paint(hub, STEEL))
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    const side = i % 2 ? 0.035 : -0.035
    hard.push(rod(V(side, 0, 0), V(0, Math.sin(a) * (R - 0.06), Math.cos(a) * (R - 0.06)), 0.005, 0.005, STEEL, 3))
  }
  for (const g of [...hard, ...soft]) g.translate(c.x, c.y, c.z)
  return { hard, soft }
}

// A fender: part of a ring over the wheel, from angle a0 to a1 (0 = straight ahead, 90° = top).
function fender(c, a0, a1, color) {
  const arc = a1 - a0
  const g = new THREE.TorusGeometry(R + 0.024, 0.011, 4, 10, arc)
  g.rotateZ(Math.PI - a1)
  g.rotateY(Math.PI / 2)
  g.scale(3, 1, 1)
  g.translate(c.x, c.y, c.z)
  return paint(g, color)
}

function buildBike(livery, { basket = true, noFront = false, flat = false } = {}) {
  const [frame, trim, fork, rim] = LIVERY[livery % LIVERY.length]
  const hard = []
  const soft = []
  const bb = V(0, 0.3, -0.08)
  const headTop = V(0, 0.93, 0.36)
  const headBot = V(0, 0.71, 0.412)
  const seatTop = V(0, 0.8, -0.24)

  const rear = wheel(REAR, rim, { flat })
  hard.push(...rear.hard)
  soft.push(...rear.soft)
  if (!noFront) {
    const front = wheel(FRONT, rim, { flat })
    hard.push(...front.hard)
    soft.push(...front.soft)
  }

  // frame: fat curved down tube and a low second tube, like a step-through cruiser
  hard.push(rod(headBot.clone().add(V(0, -0.03, 0.008)), headTop, 0.03, 0.03, frame, 6))
  hard.push(pipe([headBot, V(0, 0.48, 0.24), V(0, 0.33, 0.06), bb], 0.027, frame, 10, 6))
  hard.push(pipe([V(0, 0.88, 0.372), V(0, 0.66, 0.16), V(0, 0.58, -0.172)], 0.02, frame, 8, 6))
  hard.push(rod(bb, seatTop, 0.023, 0.023, frame, 6))
  const bbShell = new THREE.CylinderGeometry(0.035, 0.035, 0.09, 7)
  bbShell.rotateZ(Math.PI / 2)
  hard.push(xform(paint(bbShell, frame), { pos: [bb.x, bb.y, bb.z] }))
  for (const s of [1, -1]) {
    hard.push(rod(V(s * 0.04, 0.3, -0.08), V(s * 0.052, R, -0.52), 0.012, 0.012, frame, 5))
    hard.push(rod(V(s * 0.02, 0.73, -0.218), V(s * 0.052, R, -0.52), 0.011, 0.011, frame, 5))
    // fork blades
    hard.push(pipe([V(s * 0.04, 0.7, 0.415), V(s * 0.052, 0.5, 0.475), V(s * 0.052, R, 0.56)], 0.013, fork, 6, 5))
  }
  hard.push(xform(box(0.13, 0.03, 0.04, fork), { pos: [0, 0.69, 0.416] }))

  // saddle and post
  hard.push(rod(seatTop, V(0, 0.93, -0.278), 0.013, 0.013, STEEL, 5))
  soft.push(xform(ball(1, SADDLE, 1), { scale: [0.085, 0.035, 0.135], pos: [0, 0.955, -0.3] }))
  soft.push(xform(ball(1, SADDLE, 1), { scale: [0.045, 0.028, 0.09], pos: [0, 0.953, -0.2] }))

  // stem, swept-back bars, grips
  hard.push(rod(headTop, V(0, 1.05, 0.33), 0.014, 0.014, STEEL, 5))
  hard.push(pipe([V(-0.29, 1.085, 0.14), V(-0.26, 1.09, 0.28), V(-0.1, 1.055, 0.335), V(0.1, 1.055, 0.335), V(0.26, 1.09, 0.28), V(0.29, 1.085, 0.14)], 0.012, STEEL, 14, 5))
  for (const s of [1, -1]) soft.push(rod(V(s * 0.29, 1.085, 0.16), V(s * 0.292, 1.08, 0.04), 0.02, 0.02, RUBBER, 6))

  // drivetrain: chainring, cranks, pedals, chain guard
  const ring = new THREE.CylinderGeometry(0.09, 0.09, 0.008, 12)
  ring.rotateZ(Math.PI / 2)
  hard.push(xform(paint(ring, STEEL), { pos: [0.055, bb.y, bb.z] }))
  const sprocket = new THREE.CylinderGeometry(0.04, 0.04, 0.008, 8)
  sprocket.rotateZ(Math.PI / 2)
  hard.push(xform(paint(sprocket, STEEL), { pos: [0.055, R, -0.52] }))
  for (const s of [1, -1]) {
    const end = V(s * 0.075, bb.y - s * 0.11, bb.z + s * 0.125)
    hard.push(rod(V(s * 0.06, bb.y, bb.z), end, 0.011, 0.009, STEEL, 4))
    soft.push(xform(box(0.09, 0.022, 0.065, RUBBER), { pos: [end.x + s * 0.05, end.y, end.z] }))
  }
  hard.push(xform(box(0.012, 0.085, 0.47, trim), { rot: [-0.09, 0, 0], pos: [0.068, 0.335, -0.3] }))

  // fenders
  hard.push(fender(REAR, 0.85, 3.5, trim))
  if (!noFront) hard.push(fender(FRONT, 0.5, 2.5, trim))
  for (const s of [1, -1]) hard.push(rod(V(s * 0.05, R, -0.52), V(s * 0.03, 0.42, -0.885), 0.005, 0.005, STEEL, 3))

  // kickstand
  hard.push(rod(V(-0.05, 0.29, -0.2), V(-0.15, 0.015, -0.3), 0.009, 0.009, STEEL, 4))

  // front basket
  if (basket) {
    const b = [
      box(0.32, 0.012, 0.22, fork),
      xform(box(0.32, 0.17, 0.012, fork), { pos: [0, 0.085, 0.11] }),
      xform(box(0.32, 0.17, 0.012, fork), { pos: [0, 0.085, -0.11] }),
      xform(box(0.012, 0.17, 0.22, fork), { pos: [0.16, 0.085, 0] }),
      xform(box(0.012, 0.17, 0.22, fork), { pos: [-0.16, 0.085, 0] }),
    ]
    for (const g of b) hard.push(xform(g, { pos: [0, 0.9, 0.56] }))
    hard.push(rod(V(0, 0.9, 0.5), V(0, 0.78, 0.4), 0.008, 0.008, STEEL, 4))
    for (const s of [1, -1]) hard.push(rod(V(s * 0.1, 0.9, 0.52), V(s * 0.03, 1.05, 0.34), 0.006, 0.006, STEEL, 3))
  }

  const rusty = fuse(hard, { jitter: 0.07, seed: 3 + livery * 17, stain: { color: RUST, mask: (x, y, z, r) => (r > 0.8 ? 0.55 : r > 0.55 ? 0.15 : 0) } })
  const dusty = fuse(soft, { jitter: 0.1, seed: 9, stain: { color: '#6b5a48', mask: (x, y, z, r) => r * 0.3 } })
  const out = mergeGeometries([rusty, dusty], false)
  rusty.dispose()
  dusty.dispose()
  return out
}

function buildWheelOnly(livery) {
  const w = wheel(V(0, R, 0), LIVERY[livery % LIVERY.length][3], { flat: true })
  return fuse([...w.hard, ...w.soft], { jitter: 0.08, seed: 4, stain: { color: RUST, mask: (x, y, z, r) => (r > 0.75 ? 0.4 : 0) } })
}

function buildRack() {
  const parts = []
  for (const x of [-1.2, -0.4, 0.4, 1.2]) {
    parts.push(pipe([V(x, -0.05, -0.32), V(x, 0.5, -0.32), V(x, 0.76, -0.24), V(x, 0.86, 0), V(x, 0.76, 0.24), V(x, 0.5, 0.32), V(x, -0.05, 0.32)], 0.021, '#6d6b66', 18, 6))
    for (const z of [-0.32, 0.32]) parts.push(xform(box(0.14, 0.012, 0.14, '#4a4743'), { pos: [x, 0.008, z] }))
  }
  // a U-lock nobody came back for, and a cable lock with its little name tag
  const lock = new THREE.TorusGeometry(0.07, 0.011, 5, 12, Math.PI)
  parts.push(xform(paint(lock, '#2b2b2d'), { rot: [Math.PI, 0.3, 0], scale: [1, 2.2, 1], pos: [1.2, 0.5, 0.33] }))
  parts.push(xform(box(0.2, 0.045, 0.045, '#d0a02c'), { rot: [0, 0.3, 0], pos: [1.2, 0.5, 0.33] }))
  parts.push(pipe([V(-0.4, 0.62, 0.3), V(-0.3, 0.5, 0.36), V(-0.22, 0.56, 0.3), V(-0.3, 0.66, 0.24)], 0.008, '#2f4f6a', 12, 4, true))
  parts.push(xform(box(0.05, 0.07, 0.006, '#e9e2d0'), { rot: [0.2, 0.5, 0.2], pos: [-0.3, 0.44, 0.37] }))
  return fuse(parts, { jitter: 0.08, seed: 21, stain: { color: RUST, mask: (x, y, z, r) => (y < 0.2 ? 0.2 + r * 0.4 : r > 0.88 ? 0.4 : 0) } })
}

const cache = new Map()
function bikeGeo(livery, opts = {}) {
  const key = `${livery}|${opts.basket !== false}|${!!opts.noFront}|${!!opts.flat}`
  if (!cache.has(key)) cache.set(key, buildBike(livery, opts))
  return cache.get(key)
}

// yaw: heading; lean: roll toward its left side (radians); fallen: lying on that side
export function BikeFable({ position = [0, 0, 0], yaw = 0, lean = 0, fallen = false, livery = 0, basket = true, noFront = false, flat = false }) {
  const geo = useMemo(() => bikeGeo(livery, { basket, noFront, flat }), [livery, basket, noFront, flat])
  const roll = fallen ? (lean < 0 ? -1 : 1) * 1.36 : lean
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {/* a bike with no front wheel rests nose-down on its fork */}
      <group position={[0, fallen ? 0.06 : 0, 0]} rotation={[0, 0, roll]}>
        <group position={[0, R, -0.52]} rotation={[noFront && !fallen ? 0.3 : 0, 0, 0]}>
          <mesh geometry={geo} material={paintMat} position={[0, -R, 0.52]} castShadow receiveShadow />
        </group>
      </group>
    </group>
  )
}

export function BikeRackFable({ x, z, r, variant }) {
  const rack = useMemo(buildRack, [])
  const lone = useMemo(() => buildWheelOnly(2), [])
  const v = variant ?? (x < 0 ? 0 : 1)
  return (
    <group position={[x, 0, z]} rotation={[0, r, 0]}>
      <mesh geometry={rack} material={rackMat} castShadow receiveShadow />
      {v === 0 ? (
        <>
          <BikeFable position={[-1.0, 0, 0.08]} lean={0.13} livery={0} flat />
          <BikeFable position={[0.2, 0, -0.05]} yaw={Math.PI} lean={0.12} livery={1} />
          <BikeFable position={[2.1, 0, 1.0]} yaw={0.9} fallen livery={2} flat />
        </>
      ) : (
        <>
          <BikeFable position={[-0.6, 0, 0.1]} yaw={Math.PI} lean={0.13} livery={3} flat />
          <BikeFable position={[0.6, 0, 0.0]} lean={0.12} livery={0} noFront basket={false} />
          <BikeFable position={[-2.0, 0, -0.9]} yaw={-2.2} lean={-1} fallen livery={1} />
          {/* someone locked just the front wheel, and that is all that is left */}
          <mesh geometry={lone} material={paintMat} position={[1.27, 0, 0.12]} rotation={[0, 0, -0.1]} castShadow />
        </>
      )}
    </group>
  )
}
