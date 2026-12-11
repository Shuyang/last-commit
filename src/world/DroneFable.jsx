import { useMemo } from 'react'
import * as THREE from 'three'
import { box, fuse, paint, xform } from './fableGeo.js'

// Craft of the world outside the fence (user 12-08; second pass the same night: the first one
// was a 2026 quadcopter and they were all alike). Twenty years on nothing has open propellers:
// lift comes from one wide quiet ring, a wing, or gas. One family, five jobs:
//   halo    the courier: a pod inside one wide lift ring, parcel underneath (DroneModel, up close too)
//   manta   the express: a blended wing that only glides
//   dart    the small stuff: seed-sized units that travel as a flock (one geometry is the flock)
//   barge   heavy lift: a deck on four rings under a container
//   airship the slow bulk carrier: gas, a keel and a row of containers
// Nose towards +z, origin at the body centre. Seen from below nearly always, so the belly carries
// the design: pale hull, cooler belly, teal trim, and orange for whatever is being carried.
export const DRONE_SPAN = 2.8 // halo: across the ring, m, at scale 1
// where a load hangs under the halo's pod (model units, scale 1); a parcel's top goes here
export const DRONE_HOOK = [0, -0.2, 0.05]

export const HULL = '#efe7d6'
export const BELLY = '#b9c8c4'
export const TEAL = '#2f5d62'
export const PARCEL = '#e8742c'
export const BLUR = '#d9e3dc'

// Paint by which way a face looks: tops in one colour, undersides in another.
export function twoTone(geo, top, belly, cut = -0.25) {
  const g = geo.index ? geo.toNonIndexed() : geo
  g.deleteAttribute('uv')
  g.computeVertexNormals()
  const p = g.attributes.position
  const a = new THREE.Color(top), b = new THREE.Color(belly)
  const col = new Float32Array(p.count * 3)
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3()
  for (let i = 0; i < p.count; i += 3) {
    A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1); C.fromBufferAttribute(p, i + 2)
    const ny = B.sub(A).cross(C.sub(A)).normalize().y
    const c = ny < cut ? b : a
    for (let j = 0; j < 3; j++) col.set([c.r, c.g, c.b], (i + j) * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return g
}
export const pod = (rx, ry, rz, top = HULL, belly = BELLY, seg = 14) => twoTone(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)).scale(rx, ry, rz), top, belly)
// A lift ring lying flat: a hoop with a tall, thin wall.
export const ring = (R, wall, h, color, seg = 28) => paint(new THREE.TorusGeometry(R, wall, 6, seg).rotateX(Math.PI / 2).scale(1, h / (wall * 2), 1), color)
export const annulus = (r0, r1, color, seg = 28) => paint(new THREE.RingGeometry(r0, r1, seg).rotateX(-Math.PI / 2), color)

// The fan inside a halo ring: many thin vanes, spins about y. Far away it is a pale blur.
function fanGeometry(r0 = 0.82, r1 = 1.2, n = 16) {
  const parts = []
  for (let k = 0; k < n; k++) {
    const b = box(r1 - r0, 0.012, 0.11, BLUR)
    parts.push(xform(b, { rot: [0.35, 0, 0], pos: [(r0 + r1) / 2, 0, 0] }).rotateY((k / n) * Math.PI * 2))
  }
  return fuse(parts, { jitter: 0 })
}

function haloParts({ loaded, discs }) {
  const parts = []
  parts.push(pod(0.46, 0.25, 0.62))
  // dark sensor band round the nose, a teal spine light strip on top
  parts.push(xform(paint(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0.3, 0.28), TEAL), { rot: [Math.PI / 2, 0, 0], scale: [0.465, 0.255, 0.63] }))
  // the ring: pale outside, teal lip on top, so from below it reads as one clean circle
  parts.push(ring(1.3, 0.05, 0.3, HULL))
  parts.push(xform(ring(1.3, 0.055, 0.05, TEAL), { pos: [0, 0.15, 0] }))
  // three swept pylons from pod to ring
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + Math.PI // one straight back, two forward
    const s = box(0.86, 0.035, 0.16, BELLY)
    parts.push(xform(s, { pos: [0.86, 0, 0] }).rotateY(-a + Math.PI / 2))
  }
  if (discs) parts.push(xform(annulus(0.84, 1.24, BLUR), { pos: [0, -0.02, 0] }), xform(annulus(0.84, 1.24, BLUR).rotateX(Math.PI), { pos: [0, -0.03, 0] }))
  if (loaded) {
    parts.push(xform(box(0.46, 0.34, 0.56, PARCEL), { pos: [0, -0.37, 0.05] }))
    parts.push(xform(box(0.48, 0.05, 0.1, '#f4e6cf'), { pos: [0, -0.37, 0.05] })) // tape band
  }
  parts.push(xform(box(0.3, 0.05, 0.4, TEAL), { pos: [0, -0.2, 0.05] })) // cradle the load clips to
  return parts
}

// Blended wing, 5.2 m across: no engine to see, it rides the lane like a paper plane.
function mantaParts({ loaded }) {
  const s = new THREE.Shape()
  const P = [[0, 1.5], [0.45, 1.05], [2.6, -0.55], [2.5, -0.95], [1.15, -0.62], [0.5, -1.0], [0, -0.82]]
  s.moveTo(P[0][0], P[0][1])
  for (let i = 1; i < P.length; i++) s.lineTo(P[i][0], P[i][1])
  for (let i = P.length - 2; i > 0; i--) s.lineTo(-P[i][0], P[i][1])
  s.closePath()
  const wing = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.07, bevelSegments: 1 })
  wing.rotateX(Math.PI / 2).translate(0, 0.05, 0)
  const parts = [twoTone(wing, HULL, BELLY)]
  parts.push(xform(pod(0.55, 0.26, 1.25, HULL, BELLY, 12), { pos: [0, 0.02, 0.1] })) // the body swells out of the wing
  for (const sx of [-1, 1]) {
    parts.push(xform(box(0.05, 0.42, 0.5, TEAL), { rot: [0, 0, -sx * 0.35], pos: [sx * 2.56, 0.2, -0.74] })) // winglets
    parts.push(xform(box(0.5, 0.03, 0.09, TEAL), { pos: [sx * 0.42, 0.24, -0.35] })) // intake slits
  }
  parts.push(xform(box(0.06, 0.03, 1.5, TEAL), { pos: [0, 0.285, 0.1] }))
  if (loaded) parts.push(xform(box(0.6, 0.06, 1.1, PARCEL), { pos: [0, -0.24, 0.05] })) // the hold shows as an orange hatch
  else parts.push(xform(box(0.6, 0.05, 1.1, TEAL), { pos: [0, -0.24, 0.05] }))
  return parts
}

// One seed: a slim body, a small ring at the back. They fly as a chevron of nine.
function dartParts() {
  const parts = []
  const spots = [[0, 0, 0]]
  for (let i = 1; i <= 4; i++) for (const sx of [-1, 1]) spots.push([sx * i * 1.5, (i % 2) * 0.35, -i * 1.25])
  for (const [x, y, z] of spots) {
    parts.push(xform(pod(0.17, 0.13, 0.62, HULL, BELLY, 8), { pos: [x, y, z] }))
    parts.push(xform(ring(0.26, 0.03, 0.16, TEAL, 12), { pos: [x, y, z - 0.42] }))
    parts.push(xform(box(0.16, 0.1, 0.2, PARCEL), { pos: [x, y - 0.15, z + 0.05] })) // each carries one small thing
  }
  return parts
}

// Heavy lift: a 5 x 8 m deck on four rings, a container slung under it.
function bargeParts({ loaded, discs }) {
  const parts = []
  parts.push(twoTone(new THREE.BoxGeometry(3.4, 0.4, 8), HULL, BELLY))
  parts.push(xform(pod(1.1, 0.5, 1.6), { pos: [0, 0.25, 3.4] })) // blunt nose
  parts.push(xform(box(3.42, 0.1, 0.5, TEAL), { pos: [0, 0.2, -3.6] }))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 3.1, z = sz * 2.6
    parts.push(xform(ring(1.5, 0.06, 0.4, HULL), { pos: [x, 0.1, z] }))
    parts.push(xform(ring(1.5, 0.065, 0.06, TEAL), { pos: [x, 0.3, z] }))
    parts.push(xform(box(1.6, 0.08, 0.3, BELLY), { pos: [sx * 2.3, 0.1, z] }))
    parts.push(xform(pod(0.3, 0.2, 0.3, BELLY, BELLY, 8), { pos: [x, 0.1, z] }))
    if (discs) parts.push(xform(annulus(0.3, 1.42, BLUR), { pos: [x, 0.08, z] }), xform(annulus(0.3, 1.42, BLUR).rotateX(Math.PI), { pos: [x, 0.07, z] }))
  }
  if (loaded) {
    parts.push(xform(box(2.4, 2.3, 6, PARCEL), { pos: [0, -1.5, 0] }))
    for (const z of [-2, 0, 2]) parts.push(xform(box(2.44, 2.34, 0.12, '#c9591c'), { pos: [0, -1.5, z] })) // container ribs
    parts.push(xform(box(2.44, 0.3, 6.04, '#f4e6cf'), { pos: [0, -0.75, 0] }))
  } else {
    for (const sx of [-1, 1]) parts.push(xform(box(0.12, 0.5, 6, TEAL), { pos: [sx * 1.1, -0.4, 0] })) // empty clamps
  }
  return parts
}

// Bulk carrier, 22 m long: nothing about it is in a hurry.
function airshipParts({ loaded }) {
  const parts = []
  const env = new THREE.SphereGeometry(1, 20, 14)
  // fuller at the nose, drawn out at the tail
  const p = env.attributes.position
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i)
    const k = z < 0 ? 1 - 0.3 * z * z : 1
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, z)
  }
  env.scale(3.3, 2.9, 11)
  parts.push(twoTone(env, HULL, BELLY, -0.45))
  // two teal bands and a teal nose cap, painted round the envelope
  for (const [z, r] of [[4.2, 3.06], [-3.4, 2.98]]) parts.push(xform(paint(new THREE.CylinderGeometry(r, r, 0.7, 24, 1, true).rotateX(Math.PI / 2).scale(1, 2.9 / 3.3, 1), TEAL), { pos: [0, 0, z] }))
  parts.push(xform(paint(new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, 0.4), TEAL), { rot: [Math.PI / 2, 0, 0], scale: [3.34, 2.94, 11.05] }))
  // three tail fins
  for (let k = 0; k < 3; k++) parts.push(xform(box(0.12, 2.6, 2.6, HULL), { pos: [0, 2.2, -8.6] }).rotateZ((k / 3) * Math.PI * 2))
  // keel, and two small steering rings
  parts.push(xform(box(1.0, 0.5, 13, BELLY), { pos: [0, -3.0, 0.5] }))
  for (const sx of [-1, 1]) {
    parts.push(xform(ring(0.9, 0.06, 0.5, TEAL, 16).rotateX(Math.PI / 2), { pos: [sx * 3.6, -1.2, -1] }))
    parts.push(xform(box(0.9, 0.1, 0.3, BELLY), { pos: [sx * 3.0, -1.2, -1] }))
  }
  if (loaded) for (let i = 0; i < 5; i++) {
    const z = -4.3 + i * 2.4
    parts.push(xform(box(1.5, 1.3, 2.0, i === 3 ? '#f4e6cf' : PARCEL), { pos: [0, -3.95, z] }))
  }
  return parts
}

const KINDS = { halo: haloParts, manta: mantaParts, dart: dartParts, barge: bargeParts, airship: airshipParts }

// kind: halo | manta | dart | barge | airship
// loaded: carrying (orange); discs: lift fans drawn as pale blur discs (for the far, instanced ones);
// baked: a soft top light baked into the colours, for unlit materials in the far sky
export function droneGeometry({ kind = 'halo', loaded = false, discs = true, baked = false } = {}) {
  const g = fuse(KINDS[kind]({ loaded, discs }), { jitter: 0 })
  if (baked) {
    // nothing in the far sky gets scene lighting (the fog would swallow it)
    const n = g.attributes.normal, c = g.attributes.color
    for (let i = 0; i < c.count; i++) {
      const k = 0.8 + 0.2 * n.getY(i)
      c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k)
    }
  }
  return g
}

// The courier (halo) to see up close, lit by the scene. `span` is the ring's width in metres.
// rotorRef.current becomes an array with the two fans inside the ring: spin them with rotation.y
// (they are built to turn opposite ways; the second one is flipped).
// Hang a load at DRONE_HOOK (times span / DRONE_SPAN), or pass loaded for the stock parcel.
export function DroneModel({ rotorRef, span = DRONE_SPAN, loaded = false, ...props }) {
  const body = useMemo(() => droneGeometry({ loaded, discs: false }), [loaded])
  const fan = useMemo(() => fanGeometry(), [])
  const k = span / DRONE_SPAN
  return (
    <group {...props}>
      <group scale={k}>
        <mesh geometry={body} castShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        {[0, 1].map((i) => (
          <group key={i} position={[0, i ? -0.07 : 0.03, 0]} rotation={[i ? Math.PI : 0, 0, 0]}>
            <mesh geometry={fan} rotation={[0, i * 0.3, 0]} ref={(m) => { if (rotorRef) (rotorRef.current ||= [])[i] = m }}>
              <meshLambertMaterial vertexColors side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}
