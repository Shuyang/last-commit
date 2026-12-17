import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE } from '../palette.js'
import { SKY_NOW } from '../Atmosphere.jsx'
import { useGame } from '../game/store.js'
import { flightsSuspended } from '../game/supply.js'
import { box, fuse, xform } from './fableGeo.js'
import { droneGeometry } from './DroneFable.jsx'
import { mulberry32 } from './random.js'
import { Billboard } from './BillboardFable.jsx'

// The world outside the fence, seen from the site (user 12-08): the campus was left behind,
// everything else runs on. Courier drones keep to their lanes and never cross the historic
// site's airspace; past the hills a compute campus stands with its lights on, day and night.
// Nothing here is a threat: it is tidy, quiet and busy with something else.
// Colour rule: what people left is lit warm (porch lamp, garden lights); what runs itself is
// lit cool and even.

const hazeCol = new THREE.Color(PALETTE.fog)
const hazed = (c, k) => new THREE.Color(c).lerp(hazeCol, k)
export const COOL = '#dff6ff'

// ---------------------------------------------------------------------------------------
// Compute campus on the horizon, west-north-west: down the shuttle road and a little right,
// to the right of where the sun sets. It stands between the second and third ridge, so the
// nearer hills cover its feet.
export const DATACENTER = { x: -226, z: 18 }
const DC_YAW = Math.atan2(-DATACENTER.x, -DATACENTER.z) // local +z looks back at the campus

// [x, z, width, height, depth]: a front row of equal halls and a taller row behind, in the gaps
const HALLS = (() => {
  const out = []
  for (let i = 0; i < 6; i++) out.push({ x: (i - 2.5) * 25, z: 0, w: 18, h: 62, d: 10, row: 0 })
  for (let i = 0; i < 5; i++) out.push({ x: (i - 2) * 25, z: -15, w: 15, h: 86, d: 9, row: 1 })
  return out
})()

function dcGeometry() {
  const parts = []
  const face = [hazed('#4a8a92', 0.16), hazed('#6aa3a8', 0.3)] // front row, back row (hazier)
  const side = [hazed('#f2c79a', 0.45), hazed('#f0c6a0', 0.62)] // the sunset catches their west ends
  const cap = [hazed('#3a6c76', 0.16), hazed('#558a92', 0.3)]
  for (const h of HALLS) {
    const g = new THREE.BoxGeometry(h.w, h.h, h.d).toNonIndexed()
    g.deleteAttribute('uv')
    // box faces in order +x, -x, +y, -y, +z, -z (6 vertices each): +x is the lit west end
    const col = []
    const cs = [side[h.row], face[h.row], cap[h.row], face[h.row], face[h.row], face[h.row]]
    for (let f = 0; f < 6; f++) for (let v = 0; v < 6; v++) col.push(cs[f].r, cs[f].g, cs[f].b)
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.translate(h.x, h.h / 2, h.z)
    parts.push(g)
    // a darker louvre band under the roof line
    const band = hazed('#35626c', h.row ? 0.3 : 0.16)
    parts.push(xform(box(h.w + 0.3, 3.2, h.d + 0.3, band), { pos: [h.x, h.h - 5, h.z] }))
    // roof plant: a low block and two vents
    parts.push(xform(box(h.w * 0.5, 2.4, h.d * 0.6, cap[h.row]), { pos: [h.x, h.h + 1.2, h.z] }))
  }
  // long low podium that ties the halls together
  parts.push(xform(box(170, 30, 16, hazed('#3f7982', 0.2)), { pos: [0, 15, 3] }))
  return fuse(parts, { jitter: 0 })
}

// Thin lines of light across every hall, the same height on each: lit at noon, lit at night.
function dcLights() {
  const parts = []
  for (const h of HALLS) {
    const zf = h.z + h.d / 2 + 0.4
    for (let y = h.row ? 44 : 38; y < h.h - 8; y += 8) {
      const g = new THREE.PlaneGeometry(h.w - 3, 0.7)
      g.translate(h.x, y, zf)
      parts.push(g)
    }
    // one steady marker on each roof corner
    for (const sx of [-1, 1]) {
      const g = new THREE.PlaneGeometry(1.3, 1.3)
      g.translate(h.x + sx * (h.w / 2 - 0.8), h.h + 0.9, zf)
      parts.push(g)
    }
  }
  const g = new THREE.PlaneGeometry(166, 0.8) // podium roof edge
  g.translate(0, 30.6, 11.4)
  parts.push(g)
  return mergeGeometries(parts, false)
}

export function softDisc(stops) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const x = c.getContext('2d')
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [t, col] of stops) g.addColorStop(t, col)
  x.fillStyle = g
  x.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// Cooling vapour: flat pale puffs that rise off the back row and thin out.
const PLUMES = [
  { x: -50, h: 86, z: -15, t0: 0 },
  { x: 0, h: 86, z: -15, t0: 0.37 },
  { x: 50, h: 86, z: -15, t0: 0.71 },
]
const PUFFS = 5
const PUFF_TIME = 70 // seconds for a puff to rise and fade

function DataCenter() {
  const geo = useMemo(dcGeometry, [])
  const lightGeo = useMemo(dcLights, [])
  const glowTex = useMemo(() => softDisc([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,0.55)'], [0.65, 'rgba(255,255,255,0.14)'], [1, 'rgba(255,255,255,0)']]), [])
  const puffGeo = useMemo(() => new THREE.IcosahedronGeometry(1, 2), [])
  const puffCol = useMemo(() => hazed('#f6ead8', 0.35), [])
  const lights = useRef()
  const glow = useRef()
  const puffs = useRef([])
  useFrame(({ clock }) => {
    const night = THREE.MathUtils.smoothstep(SKY_NOW.veilA, 0.12, 0.6)
    const smoke = Math.min(1, useGame.getState().smoke / 4)
    if (lights.current) lights.current.opacity = (0.5 + 0.5 * night) * (1 - smoke * 0.75)
    if (glow.current) {
      glow.current.opacity = 0.55 * night * (1 - smoke * 0.6)
      glow.current.visible = glow.current.opacity > 0.005
    }
    const t = clock.elapsedTime / PUFF_TIME
    for (let i = 0; i < puffs.current.length; i++) {
      const m = puffs.current[i]
      if (!m) continue
      const p = PLUMES[(i / PUFFS) | 0]
      const k = (t + p.t0 + (i % PUFFS) / PUFFS) % 1 // 0 at the vent, 1 gone
      const r = 3 + k * 11
      m.position.set(p.x - k * k * 26, p.h + 3 + k * 46, p.z) // leans with the evening breeze
      m.scale.set(r * 1.25, r * 0.8, r)
      m.material.opacity = Math.sin(Math.min(1, k * 6) * Math.PI * 0.5) * (1 - k) * 0.8 * (1 - night * 0.55)
    }
  })
  return (
    <group position={[DATACENTER.x, 0, DATACENTER.z]} rotation={[0, DC_YAW, 0]}>
      <mesh geometry={geo}>
        <meshBasicMaterial vertexColors fog={false} />
      </mesh>
      {PLUMES.flatMap((p, pi) =>
        Array.from({ length: PUFFS }, (_, j) => (
          <mesh key={pi * PUFFS + j} geometry={puffGeo} ref={(m) => (puffs.current[pi * PUFFS + j] = m)} renderOrder={1}>
            <meshBasicMaterial color={puffCol} fog={false} transparent opacity={0} depthWrite={false} />
          </mesh>
        )),
      )}
      {/* drawn after the night veil, so the dark never reaches them */}
      <mesh position={[0, 52, -22]} renderOrder={6}>
        <planeGeometry args={[300, 170]} />
        <meshBasicMaterial ref={glow} map={glowTex} color="#58b9d8" fog={false} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh geometry={lightGeo} renderOrder={7}>
        <meshBasicMaterial ref={lights} color={COOL} fog={false} transparent opacity={0.5} depthWrite={false} />
      </mesh>
    </group>
  )
}

// ---------------------------------------------------------------------------------------
// Lanes are straight and level. They run to and from the compute campus and pass either side
// of the site: the reserve keeps its sky. Each lane has one job, so each has its own craft:
// point the lane passes, heading (radians, 0 = +z), altitude, speed m/s, how many, loaded.
const TO_DC = Math.atan2(DATACENTER.x, DATACENTER.z)
const LANES = [
  { kind: 'halo', px: 38, pz: -104, yaw: TO_DC + Math.PI, alt: 64, v: 11, n: 5, loaded: true }, // couriers out, north of B23
  { kind: 'halo', px: 44, pz: -120, yaw: TO_DC, alt: 78, v: 11, n: 4, loaded: false }, // and back to the hub, a level higher
  { kind: 'manta', px: -40, pz: 112, yaw: TO_DC + Math.PI, alt: 70, v: 24, n: 4, loaded: true }, // express, south of the road
  { kind: 'dart', px: -46, pz: 132, yaw: TO_DC, alt: 56, v: 17, n: 3, loaded: true }, // flocks of small things
  { kind: 'barge', px: 138, pz: 0, yaw: Math.PI * 0.04, alt: 88, v: 7, n: 3, loaded: true }, // heavy lift, cross-town to the east
  { kind: 'manta', px: 150, pz: 30, yaw: Math.PI * 1.04, alt: 112, v: 22, n: 3, loaded: false },
  { kind: 'airship', px: 20, pz: 215, yaw: Math.PI * 0.5, alt: 125, v: 4.5, n: 2, loaded: true }, // bulk, far and slow in the south
  { kind: 'airship', px: -60, pz: -230, yaw: Math.PI * 1.45, alt: 140, v: 4, n: 1, loaded: false },
]
// how big each is drawn (a little larger than life, so they read in the sky) and where its lamp hangs
const DRAW = { halo: [1.7, 0.4], manta: [1.5, 0.4], dart: [1.5, 0.3], barge: [1.25, 3.5], airship: [1.5, 7] }
const SPAN = 660 // a lane is flown from -SPAN/2 to +SPAN/2 around its point, then again

const DRONES = (() => {
  const rnd = mulberry32(2046)
  const out = []
  LANES.forEach((l, li) => {
    for (let i = 0; i < l.n; i++) {
      // even spacing with a little slack: they keep their slots, like a timetable
      // keep: still flies while the smoke has the delivery flights grounded (ch3 7/24 – 7/27): the
      // slow bulk lift high up, nothing small (user 12-09: fewer craft in the sky those days)
      out.push({ l, li, s0: ((i + (rnd() - 0.5) * 0.35) / l.n) * SPAN, bob: rnd() * 6.28, keep: l.kind === 'airship' || (l.kind === 'barge' && i === 0) })
    }
  })
  return out
})()

const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _p = new THREE.Vector3()
const _s = new THREE.Vector3()
const _c = new THREE.Color()
const _tint = new THREE.Color()
const _far = new THREE.Color()
const Y = new THREE.Vector3(0, 1, 0)
const WHITE = new THREE.Color('#ffffff')

function Drones() {
  // one instanced mesh per craft and load state
  const sets = useMemo(() => {
    const by = new Map()
    for (const d of DRONES) {
      const key = d.l.kind + (d.l.loaded ? '+' : '')
      if (!by.has(key)) by.set(key, { key, geo: droneGeometry({ kind: d.l.kind, loaded: d.l.loaded, baked: true }), n: 0 })
      d.set = by.get(key)
      d.k = d.set.n++
    }
    return [...by.values()]
  }, [])
  const meshes = useRef({})
  const group = useRef()
  const dotTex = useMemo(() => softDisc([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,0.9)'], [0.6, 'rgba(255,255,255,0.25)'], [1, 'rgba(255,255,255,0)']]), [])
  const lampGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(DRONES.length * 3), 3))
    return g
  }, [])
  const lampMat = useRef()
  useFrame(({ clock, camera }) => {
    const st = useGame.getState()
    const out = st.where === 'outside' || st.where === 'roof'
    if (group.current) group.current.visible = out
    if (!out || sets.some((x) => !meshes.current[x.key])) return
    const t = clock.elapsedTime
    const smoke = Math.min(1, st.smoke / 4)
    const night = THREE.MathUtils.smoothstep(SKY_NOW.veilA, 0.12, 0.6)
    // daylight tint by hand: a touch of the sun's colour, the night veil, the smoke
    _tint.copy(WHITE).lerp(_c.copy(SKY_NOW.sun).multiplyScalar(1 / Math.max(SKY_NOW.sun.r, 0.001)), 0.3)
    _tint.lerp(SKY_NOW.veil, SKY_NOW.veilA * 0.92)
    _tint.lerp(SKY_NOW.fog, smoke * 0.8)
    _far.copy(SKY_NOW.fog).lerp(SKY_NOW.veil, SKY_NOW.veilA * 0.92)
    const lamp = lampGeo.attributes.position
    const grounded = flightsSuspended(st)
    for (let i = 0; i < DRONES.length; i++) {
      const d = DRONES[i], l = d.l
      const s = ((d.s0 + t * l.v) % SPAN) - SPAN / 2
      const dx = Math.sin(l.yaw), dz = Math.cos(l.yaw)
      _p.set(l.px + dx * s, l.alt + Math.sin(t * 0.25 + d.bob) * 0.35, l.pz + dz * s)
      const dist = _p.distanceTo(camera.position)
      // shrink away at the ends of the lane and fade into the haze with distance
      const end = THREE.MathUtils.smoothstep(SPAN / 2 - Math.abs(s), 0, 50)
      const haze = THREE.MathUtils.smoothstep(dist, 110, 330) * 0.85 + smoke * THREE.MathUtils.smoothstep(dist, 30, 140) * 0.15
      _q.setFromAxisAngle(Y, l.yaw)
      const on = grounded && !d.keep ? 0 : end
      _s.setScalar(on * DRAW[l.kind][0])
      _m.compose(_p, _q, _s)
      _c.copy(_tint).lerp(_far, Math.min(1, haze))
      const mesh = meshes.current[d.set.key]
      mesh.setMatrixAt(d.k, _m)
      mesh.setColorAt(d.k, _c)
      lamp.setXYZ(i, _p.x, on > 0.5 ? _p.y - DRAW[l.kind][1] * DRAW[l.kind][0] : -999, _p.z)
    }
    for (const x of sets) {
      const m = meshes.current[x.key]
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    lamp.needsUpdate = true
    if (lampMat.current) {
      lampMat.current.opacity = night * (1 - smoke * 0.7)
      lampMat.current.visible = night > 0.02
    }
  })
  return (
    <group ref={group}>
      {sets.map((x) => (
        <instancedMesh key={x.key} ref={(m) => (meshes.current[x.key] = m)} args={[x.geo, null, x.n]} frustumCulled={false}>
          <meshBasicMaterial vertexColors fog={false} />
        </instancedMesh>
      ))}
      {/* one steady cool lamp under each, on after dark and drawn over the night veil */}
      <points geometry={lampGeo} renderOrder={7} frustumCulled={false}>
        <pointsMaterial ref={lampMat} map={dotTex} color={COOL} size={7} sizeAttenuation={false} transparent opacity={0} depthWrite={false} fog={false} blending={THREE.AdditiveBlending} />
      </points>
    </group>
  )
}

export function OutsideWorld() {
  return (
    <>
      <DataCenter />
      <Billboard />
      <Drones />
    </>
  )
}

