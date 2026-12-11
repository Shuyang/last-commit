import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { SKY_NOW } from '../Atmosphere.jsx'
import { useGame } from '../game/store.js'
import { movers, player } from '../game/events.js'
import { LAWN, ROAD } from './layout.js'
import { box, fuse, paint, rod, V, xform } from './fableGeo.js'
import { annulus, BELLY, BLUR, HULL, PARCEL, pod, ring, TEAL } from './DroneFable.jsx'
import { COOL, softDisc } from './OutsideWorldFable.jsx'

// The groundskeeper across the road (user 12-11): the site is left to go wild on purpose, and
// one step outside it the verge is mown in stripes and the road is swept, by something that
// has never been asked to stop. It is one of the family in DroneFable (pale hull, cooler
// belly, teal trim, orange for whatever it carries, no wheels or open blades): a low skimmer
// on one wide lift ring, a comb in front as wide as one mown stripe, a hopper for what it
// picks up, and a thin mast with a steady cool lamp. It makes no sound and takes no notice
// of the site; if someone stands in its way it waits.
// Nose towards +z, origin on the ground under its middle.

const DECK = 1.3 // the comb, model units
const SCALE = LAWN.band / DECK // drawn so the comb is exactly one mown stripe wide
const FLOAT = 0.13 // clear of the grass

function keeperGeometry() {
  const parts = []
  const y0 = FLOAT
  // lift ring, a little wider than long, teal lip on top
  parts.push(xform(ring(0.5, 0.05, 0.2, HULL, 30), { scale: [1.12, 1, 1], pos: [0, y0 + 0.1, -0.05] }))
  parts.push(xform(ring(0.5, 0.054, 0.04, TEAL, 30), { scale: [1.12, 1, 1], pos: [0, y0 + 0.2, -0.05] }))
  // the fan inside it, as a pale blur seen from above and below
  parts.push(xform(annulus(0.2, 0.47, BLUR, 24), { scale: [1.12, 1, 1], pos: [0, y0 + 0.07, -0.05] }))
  parts.push(xform(annulus(0.2, 0.47, BLUR, 24).rotateX(Math.PI), { scale: [1.12, 1, 1], pos: [0, y0 + 0.06, -0.05] }))
  // body: a low pod riding in the ring, dark sensor band round the nose, spine strip
  parts.push(xform(pod(0.33, 0.2, 0.52), { pos: [0, y0 + 0.2, 0] }))
  parts.push(xform(paint(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0.3, 0.28), TEAL), { rot: [Math.PI / 2, 0, 0], scale: [0.335, 0.205, 0.53], pos: [0, y0 + 0.2, 0] }))
  parts.push(xform(box(0.05, 0.02, 0.5, TEAL), { pos: [0, y0 + 0.4, -0.05] }))
  // four short pylons, pod to ring
  for (const a of [0.7, -0.7, Math.PI - 0.7, Math.PI + 0.7]) parts.push(xform(box(0.3, 0.03, 0.1, BELLY), { pos: [0.4, y0 + 0.14, 0] }).rotateY(a).translate(0, 0, -0.05))
  // the comb: a closed bar one stripe wide, held ahead on two arms; whatever cuts or sweeps is inside
  const zc = 0.72
  parts.push(xform(paint(new THREE.CylinderGeometry(0.1, 0.1, DECK - 0.1, 10).rotateZ(Math.PI / 2), HULL), { pos: [0, 0.13, zc] }))
  parts.push(xform(box(DECK - 0.1, 0.03, 0.07, TEAL), { pos: [0, 0.235, zc - 0.02] })) // spine along the top
  parts.push(xform(box(DECK, 0.05, 0.05, BELLY), { pos: [0, 0.045, zc + 0.02] })) // the lip that rides just over the ground
  for (const sx of [-1, 1]) {
    parts.push(xform(box(0.06, 0.24, 0.26, TEAL), { pos: [sx * (DECK / 2 - 0.03), 0.14, zc] })) // end caps
    parts.push(rod(V(sx * 0.27, y0 + 0.2, 0.38), V(sx * 0.42, 0.2, zc - 0.08), 0.022, 0.022, BELLY, 5))
  }
  // hopper at the back: orange, like every load out there, with the same pale band
  parts.push(xform(box(0.46, 0.24, 0.26, PARCEL), { pos: [0, y0 + 0.24, -0.6] }))
  parts.push(xform(box(0.48, 0.045, 0.27, '#f4e6cf'), { pos: [0, y0 + 0.27, -0.6] }))
  parts.push(xform(box(0.3, 0.04, 0.2, TEAL), { pos: [0, y0 + 0.11, -0.58] }))
  // mast: thin, leaning a little forward, with a flat lamp housing on top
  parts.push(rod(V(0, y0 + 0.36, -0.36), V(0, 1.2, -0.28), 0.016, 0.012, TEAL, 5))
  parts.push(xform(paint(new THREE.CylinderGeometry(0.075, 0.06, 0.035, 12), HULL), { pos: [0, 1.215, -0.28] }))
  return fuse(parts, { jitter: 0.02, seed: 12 }).scale(SCALE, SCALE, SCALE)
}

// What is always lit: the lamp under the mast head and a thin line across the comb.
function lampGeometry() {
  const parts = [
    xform(paint(new THREE.CylinderGeometry(0.05, 0.05, 0.018, 12), '#fff'), { pos: [0, 1.19, -0.28] }),
    xform(box(DECK - 0.3, 0.016, 0.012, '#fff'), { pos: [0, 0.15, 0.823] }),
  ]
  return fuse(parts, { jitter: 0 }).scale(SCALE, SCALE, SCALE)
}

// The round: east along the first stripe of the lawn, a tight turn, back west along the
// road's far edge, and again. Always the same line, which is why the stripes are so even.
const ZA = LAWN.z0 + LAWN.band / 2 // lawn pass: the stripe along the edging, where the ground is level
const ZB = ROAD.z + ROAD.w / 2 - 0.85 // road pass, over the far edge line
const R = (ZA - ZB) / 2
const ZC = (ZA + ZB) / 2
const X = 96 // the turns are far down the road, behind the trees
const LEG = 2 * X
const TURN = Math.PI * R
const LOOP = 2 * LEG + 2 * TURN
const V_CRUISE = 1.7 // m/s: a brisk walk
const WAIT = 4.2 // it stops this far short of anyone ahead of it
const BODY = 0.95 // collider radius

function at(s, o) {
  s = ((s % LOOP) + LOOP) % LOOP
  if (s < LEG) return o.set(-X + s, ZA, 1, 0)
  s -= LEG
  if (s < TURN) {
    const a = s / R
    return o.set(X + R * Math.sin(a), ZC + R * Math.cos(a), Math.cos(a), -Math.sin(a))
  }
  s -= TURN
  if (s < LEG) return o.set(X - s, ZB, -1, 0)
  const a = (s - LEG) / R
  return o.set(-X - R * Math.sin(a), ZC - R * Math.cos(a), -Math.cos(a), Math.sin(a))
}
const _o = new THREE.Vector4() // x, z, heading x, heading z

export function Groundskeeper() {
  const geo = useMemo(keeperGeometry, [])
  const lampGeo = useMemo(lampGeometry, [])
  const glowTex = useMemo(() => softDisc([[0, 'rgba(255,255,255,0.9)'], [0.35, 'rgba(255,255,255,0.4)'], [0.7, 'rgba(255,255,255,0.1)'], [1, 'rgba(255,255,255,0)']]), [])
  const shadeTex = useMemo(() => softDisc([[0, 'rgba(0,0,0,0.55)'], [0.55, 'rgba(0,0,0,0.4)'], [0.85, 'rgba(0,0,0,0.1)'], [1, 'rgba(0,0,0,0)']]), [])
  const group = useRef()
  const hull = useRef()
  const lamp = useRef()
  const pool = useRef()
  // starts west of the gate on the lawn pass, so it comes by about a minute in
  const st = useRef({ s: X - 70, v: V_CRUISE })
  if (typeof window !== 'undefined') window.__keeper = st.current // console: __keeper.s = metres along its round
  const me = useMemo(() => ({ on: false, x: 0, z: 0, r: BODY }), [])
  useEffect(() => {
    movers.push(me)
    return () => void movers.splice(movers.indexOf(me), 1)
  }, [me])
  useFrame(({ clock }, dt) => {
    const g = group.current
    if (!g) return
    const game = useGame.getState()
    const out = game.where === 'outside' || game.where === 'roof'
    g.visible = out
    me.on = out
    const k = st.current
    at(k.s, _o)
    // someone in the way: slow down and wait, however long it takes
    const px = player.x - _o.x, pz = player.z - _o.y
    const d = Math.hypot(px, pz)
    const ahead = px * _o.z + pz * _o.w
    const blocked = game.where === 'outside' && (d < 2.1 || (ahead > 0 && d < WAIT && Math.abs(px * _o.w - pz * _o.z) < 1.5))
    const step = Math.min(dt, 0.1)
    k.v += ((blocked ? 0 : V_CRUISE) - k.v) * Math.min(1, step * 2.2)
    k.s += k.v * step
    at(k.s, _o)
    me.x = _o.x
    me.z = _o.y
    g.position.set(_o.x, 0, _o.y)
    g.rotation.y = Math.atan2(_o.z, _o.w)
    if (hull.current) hull.current.position.y = Math.sin(clock.elapsedTime * 1.1) * 0.012
    const night = THREE.MathUtils.smoothstep(SKY_NOW.veilA, 0.12, 0.6)
    const smoke = Math.min(1, game.smoke / 4)
    if (lamp.current) lamp.current.opacity = 0.75 + 0.25 * night
    if (pool.current) {
      pool.current.opacity = (0.06 + 0.7 * night) * (1 - smoke * 0.4)
    }
  })
  return (
    <group ref={group}>
      <group ref={hull}>
        <mesh geometry={geo} castShadow>
          <meshStandardMaterial vertexColors roughness={0.85} flatShading />
        </mesh>
        <mesh geometry={lampGeo}>
          <meshBasicMaterial ref={lamp} color={COOL} fog={false} transparent opacity={0.8} toneMapped={false} />
        </mesh>
      </group>
      {/* a soft shade under it, so it sits over the lawn rather than on it */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0.05]} renderOrder={2}>
        <planeGeometry args={[2.6, 3.1]} />
        <meshBasicMaterial map={shadeTex} transparent opacity={0.5} depthWrite={false} />
      </mesh>
      {/* the cool, even light it works by: faint by day, a clear pool after dark */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0.5]} renderOrder={3}>
        <planeGeometry args={[6.5, 6.5]} />
        <meshBasicMaterial ref={pool} map={glowTex} color="#8fd6ee" fog={false} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  )
}
