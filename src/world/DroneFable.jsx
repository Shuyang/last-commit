import { useMemo } from 'react'
import * as THREE from 'three'
import { box, fuse, paint, xform } from './fableGeo.js'

// Courier drone of the world outside the fence (user 12-08). One look for every drone in the
// game: the far ones in their lanes (OutsideWorldFable, instanced) and any that comes close.
// Nose towards +z, origin at the body centre, 2.8 m across the wing tips at scale 1.
// Seen from below nearly always, so the belly carries the design: pale hull, cooler belly,
// teal rotor rings, and an orange parcel on the ones that are carrying.
export const DRONE_SPAN = 2.8
// where a load hangs under the body (model units, scale 1); a parcel's top goes here
export const DRONE_HOOK = [0, -0.2, 0.05]
// rotor hubs, for anything that wants to spin them
export const DRONE_ROTORS = [[-0.78, 0.03, 0.85], [0.78, 0.03, 0.85], [-0.78, 0.03, -0.85], [0.78, 0.03, -0.85]]

const HULL = '#efe7d6'
const BELLY = '#b9c8c4'
const TEAL = '#2f5d62'
const PARCEL = '#e8742c'

// loaded: an orange parcel under the body (otherwise the empty cradle)
// discs: the rotors drawn as pale blur discs, fused in (for the far, instanced ones)
// baked: a soft top light baked into the colours, for unlit materials in the far sky
export function droneGeometry({ loaded = false, discs = true, baked = false } = {}) {
  const parts = []
  // hull: a flattened pod, belly half painted cooler
  const pod = new THREE.SphereGeometry(1, 14, 10).toNonIndexed()
  pod.scale(0.3, 0.2, 0.95)
  const pp = pod.attributes.position
  const pc = []
  const a = new THREE.Color(HULL), b = new THREE.Color(BELLY)
  for (let i = 0; i < pp.count; i += 3) {
    const y = (pp.getY(i) + pp.getY(i + 1) + pp.getY(i + 2)) / 3
    const c = y < -0.02 ? b : a
    for (let j = 0; j < 3; j++) pc.push(c.r, c.g, c.b)
  }
  pod.deleteAttribute('uv')
  pod.setAttribute('color', new THREE.Float32BufferAttribute(pc, 3))
  parts.push(pod)
  // a dark sensor band round the nose
  parts.push(xform(paint(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0.25, 0.3), TEAL), { rot: [Math.PI / 2, 0, 0], scale: [0.305, 0.205, 0.96] }))
  for (const s of [-1, 1]) {
    // wing with a little sweep, teal tips
    const w = box(1.15, 0.045, 0.36, HULL)
    w.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0, 0, -0.22 * s, 0)) // z slides back along x
    parts.push(xform(w, { pos: [s * 0.72, 0.06, 0.12] }))
    parts.push(xform(box(0.14, 0.05, 0.3, TEAL), { pos: [s * 1.34, 0.06, -0.02] }))
    // boom along the flight line, a rotor ring at each end
    parts.push(xform(box(0.07, 0.07, 1.7, BELLY), { pos: [s * 0.78, 0, 0] }))
    // V tail
    parts.push(xform(box(0.04, 0.34, 0.26, HULL), { rot: [0, 0, -s * 0.6], pos: [s * 0.14, 0.2, -0.82] }))
  }
  for (const [x, y, z] of DRONE_ROTORS) {
    parts.push(xform(paint(new THREE.TorusGeometry(0.34, 0.035, 6, 20), TEAL), { rot: [Math.PI / 2, 0, 0], pos: [x, y, z] }))
    parts.push(xform(paint(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 8), TEAL), { pos: [x, y, z] })) // motor
    // three struts hold the ring to the motor
    for (let k = 0; k < 3; k++) parts.push(xform(box(0.32, 0.02, 0.03, BELLY), { pos: [0.17, -0.03, 0], rot: [0, (k * Math.PI * 2) / 3 + 0.5, 0] }).translate(x, y, z))
    // the spinning blades blur into a pale disc
    if (discs) parts.push(xform(paint(new THREE.CylinderGeometry(0.31, 0.31, 0.012, 16), '#d9e3dc'), { pos: [x, y + 0.02, z] }))
  }
  if (loaded) {
    parts.push(xform(box(0.46, 0.34, 0.56, PARCEL), { pos: [0, -0.37, 0.05] }))
    parts.push(xform(box(0.48, 0.05, 0.1, '#f4e6cf'), { pos: [0, -0.37, 0.05] })) // tape band
  }
  parts.push(xform(box(0.3, 0.05, 0.4, TEAL), { pos: [0, -0.2, 0.05] })) // cradle the load clips to
  const g = fuse(parts, { jitter: 0 })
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

// Two-blade propeller, spins about y.
function rotorGeometry() {
  const parts = []
  for (const s of [-1, 1]) parts.push(xform(box(0.29, 0.012, 0.055, '#d9e3dc'), { rot: [0.22 * s, 0, 0], pos: [s * 0.16, 0, 0] }))
  parts.push(paint(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 6), TEAL))
  return fuse(parts, { jitter: 0 })
}

// A drone to see up close, lit by the scene. `span` is its width in metres.
// rotorRef.current becomes an array of the four rotors: spin them with rotation.y.
// Hang a load at DRONE_HOOK (times span / DRONE_SPAN), or pass loaded for the stock parcel.
export function DroneModel({ rotorRef, span = DRONE_SPAN, loaded = false, ...props }) {
  const body = useMemo(() => droneGeometry({ loaded, discs: false }), [loaded])
  const rotor = useMemo(rotorGeometry, [])
  const k = span / DRONE_SPAN
  return (
    <group {...props}>
      <group scale={k}>
        <mesh geometry={body} castShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        {DRONE_ROTORS.map((p, i) => (
          <mesh key={i} geometry={rotor} position={[p[0], p[1] + 0.03, p[2]]} rotation={[0, i * 0.9, 0]}
            ref={(m) => { if (rotorRef) (rotorRef.current ||= [])[i] = m }}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
    </group>
  )
}
