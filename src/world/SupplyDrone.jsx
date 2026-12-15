import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ball, box, fuse, pipe, rod, V, xform } from './fableGeo.js'
import { DRONE_HOOK, DRONE_SPAN, DroneModel } from './DroneFable.jsx'
import { heightAt } from './terrain.js'
import { textTexture } from './textures.js'
import { G, useGame } from '../game/store.js'
import { droneHum } from '../game/audio.js'

// Ch1 1-9a: the day's supply drone comes in over the RV roof from the west, winches the box
// down by the door, lets go and leaves east. The flight is a pure function of time (dropAt), so
// the story can point the camera at it (store.track) and the model just follows.
//
// The drone is the same courier as the ones in the outside lanes (DroneFable.jsx, the one drone
// look); the box is its orange parcel, at the same scale, so the far ones read as the same service.

import { boxHere, boxOpen } from '../game/supply.js'
import { BOX, supplyBox, SUPPLY_TOP } from './MealBoxFable.js'

export const SUPPLY_BOX = [-40.9, 26.3] // on the doorstep of the RV (DOORS.rv), just past the awning's edge so the cable clears it
const g0 = () => heightAt(SUPPLY_BOX[0], SUPPLY_BOX[1])
const HOVER = 4.3 // body height over the ground while the box goes down
const SPAN = 2.4 // wing tip to wing tip, m
const K = SPAN / DRONE_SPAN
const BOX_H = BOX[1]
const HANG = -DRONE_HOOK[1] * K + BOX_H / 2 // (the box is wider than the cradle; fine from below) // box centre below the body when hooked up
const BOX_YAW = 0.08 // long side along the van (its yaw), label on its +x side, out to the lot

// times (s)
export const DROP = { arrive: 7, touch: 10, release: 10.6, reeled: 12, away: 13.2, gone: 23, look: 12.6 }

const IN = [[-96, 34, 13], [-74, 23, 19], [-56, 11, 25], [-47, 5.6, 27.4]] // west, over the lot fence and the RV
const OUT = [[-34, 9, 22], [-16, 20, 10], [8, 34, -8], [36, 48, -28]] // east, over B25, into the lit sky

function cr(P, u) {
  // Catmull-Rom through P (u 0..1 over the whole list)
  const n = P.length - 1
  const f = Math.min(n - 1e-6, Math.max(0, u * n))
  const i = Math.floor(f)
  const k = f - i
  const p = (j) => P[Math.max(0, Math.min(n, j))]
  const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]
  return [0, 1, 2].map((m) => 0.5 * (2 * b[m] + (-a[m] + c[m]) * k + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * k * k + (-a[m] + 3 * b[m] - 3 * c[m] + d[m]) * k * k * k))
}
const ease = (k) => k * k * (3 - 2 * k)
const lerp = (a, b, k) => a + (b - a) * k

// Seconds into the drop. Headless screenshots pin it with globalThis.__lcDropT (the software
// renderer is too slow to catch a moment in real time).
export const dropTime = (d) => globalThis.__lcDropT ?? (performance.now() - d.t0) / 1000

// Where everything is t seconds into the drop.
export function dropAt(t) {
  const g = g0()
  const hover = [SUPPLY_BOX[0], g + HOVER, SUPPLY_BOX[1]]
  let pos
  let cable = 0 // how far the box (or the empty hook) hangs below the hooked-up spot
  let boxDown = false
  if (t < DROP.arrive) {
    // decelerating approach: the last key is the hover spot
    const u = 1 - (1 - t / DROP.arrive) ** 2
    pos = cr([...IN, hover], u)
  } else if (t < DROP.away) {
    pos = [...hover]
    pos[1] += Math.sin(t * 1.7) * 0.05 // a little float while it holds still
    const full = HOVER - HANG - BOX_H / 2
    if (t < DROP.touch) cable = full * ease((t - DROP.arrive) / (DROP.touch - DROP.arrive))
    else if (t < DROP.release) cable = full
    else cable = full * (1 - ease(Math.min(1, (t - DROP.release) / (DROP.reeled - DROP.release))))
    boxDown = t >= DROP.release
    if (t > DROP.reeled) pos[1] += ease((t - DROP.reeled) / (DROP.away - DROP.reeled)) * 0.8
  } else {
    const k = Math.min(1, (t - DROP.away) / (DROP.gone - DROP.away))
    pos = cr([[hover[0], hover[1] + 0.8, hover[2]], ...OUT], k * k)
    boxDown = true
  }
  return { pos, cable, boxDown, done: t >= DROP.gone }
}

// Where the camera should look t seconds in: the drone while it flies, then between the drone
// and the box on its cable, so both stay in frame while it goes down.
export function dropLook(t) {
  const s = dropAt(t)
  if (t < DROP.arrive - 0.5 || t > DROP.away) return s.pos
  const hookY = s.pos[1] - HANG - s.cable
  return [s.pos[0], s.boxDown ? (s.pos[1] + g0()) / 2 : (s.pos[1] + hookY) / 2, s.pos[2]]
}

const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true })
const C = { parcel: '#e8742c', tape: '#f4e6cf', inside: '#7a3f1c', tray: '#c98a4a', apple: '#b8442e', bottle: '#9cc3c4' }

// The supply box is a hard-shell returnable container (Shuyang 12-13), the same one as the six
// left on the Fe's Kitchen table: MealBoxFable.js.
function crateGeo() {
  return fuse(supplyBox(false), { jitter: 0.04, seed: 5 })
}
// The day's fruit (script 1-9a 【每天的菜单】): an apple on the first day (6/14), then one row a day
// from 6/15, eight rows round and round.
const FRUITS = ['orange', 'grapes', 'banana', 'pear', 'blueberries', 'apple', 'peaches', 'plums']
export function fruitOf(date) {
  const days = Math.round((Date.parse(date + 'T00:00:00Z') - Date.parse('2046-06-15T00:00:00Z')) / 864e5)
  return days < 0 || Number.isNaN(days) ? 'apple' : FRUITS[days % 8]
}
function fruitParts(kind, x, y, z) {
  const b = (r, c, dx = 0, dy = 0, dz = 0, sc) => xform(ball(r, c, 1), { scale: sc, pos: [x + dx, y + r * (sc ? sc[1] : 1) + dy, z + dz] })
  const stem = (dx = 0, top = 0.075, dz = 0) => rod(V(x + dx, y + top - 0.012, z + dz), V(x + dx + 0.008, y + top + 0.012, z + dz), 0.004, 0.003, '#5a4028', 4)
  switch (kind) {
    case 'orange': return [b(0.04, '#e8922c'), xform(ball(0.006, '#5e7a3a', 0), { pos: [x, y + 0.08, z] })]
    case 'grapes': return [...[[0, 0, 0], [0.028, 0, 0.01], [-0.026, 0, 0.012], [0.012, 0, -0.026], [-0.012, 0, 0.034], [0.04, 0, -0.02], [0.004, 0.024, 0.004], [0.026, 0.022, -0.012], [-0.016, 0.022, 0.02]].map(([dx, dy, dz]) => b(0.017, '#5f3f7d', dx, dy, dz)), rod(V(x + 0.03, y + 0.045, z - 0.01), V(x + 0.075, y + 0.03, z - 0.04), 0.004, 0.003, '#6b5236', 4)]
    case 'banana': return [pipe([V(x - 0.075, y + 0.03, z + 0.01), V(x - 0.04, y + 0.016, z - 0.012), V(x + 0.01, y + 0.014, z - 0.02), V(x + 0.055, y + 0.02, z - 0.008), V(x + 0.078, y + 0.036, z + 0.012)], 0.016, '#e6c443', 8, 5), xform(ball(0.008, '#5a4028', 0), { pos: [x + 0.08, y + 0.038, z + 0.014] })]
    case 'pear': return [b(0.036, '#b9c05a'), b(0.022, '#c3c768', 0, 0.045), stem(0, 0.1)]
    case 'blueberries': return [box(0.1, 0.035, 0.1, '#cfe0dc').translate(x, y + 0.0175, z), ...[[-0.025, -0.025], [0.02, -0.03], [-0.03, 0.02], [0.025, 0.022], [0, 0], [0.03, -0.002], [-0.004, 0.032]].map(([dx, dz]) => b(0.013, '#33447a', dx, 0.026, dz))]
    case 'peaches': return [b(0.036, '#e9a070', -0.036, 0, 0), b(0.034, '#e58f6a', 0.038, 0, 0.012), xform(ball(0.012, '#c9584a', 0), { pos: [x - 0.03, y + 0.06, z + 0.012] })]
    case 'plums': return [b(0.024, '#5a2f52', -0.03, 0, 0.006), b(0.024, '#6b3358', 0.024, 0, -0.016), b(0.023, '#55294c', 0.012, 0, 0.034)]
    default: return [b(0.036, '#b8442e'), stem()]
  }
}
function openCrateGeo(fruit = 'apple') {
  // lid swung back, the meal in the liner's wells
  const [w, , d] = BOX
  const y = SUPPLY_TOP
  const p = supplyBox(true)
  p.push(box(w * 0.5, 0.05, d * 0.36, C.tray).translate(0, y + 0.03, d * 0.2))
  p.push(...fruitParts(fruit, w * 0.2, y + 0.006, -d * 0.22))
  p.push(paintIt(xform(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 6).toNonIndexed(), { rot: [Math.PI / 2, 0, 0], pos: [-w * 0.2, y + 0.035, -d * 0.22] }), C.bottle))
  return fuse(p, { jitter: 0.04, seed: 6 })
}
function paintIt(g, color) {
  g.deleteAttribute('uv')
  const c = new THREE.Color(color)
  const arr = new Float32Array(g.attributes.position.count * 3)
  for (let i = 0; i < arr.length; i += 3) { arr[i] = c.r; arr[i + 1] = c.g; arr[i + 2] = c.b }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3))
  return g
}

function Crate({ open }) {
  const fruit = useGame((s) => fruitOf(s.date))
  const geo = useMemo(() => (open ? openCrateGeo(fruit) : crateGeo()), [open, fruit])
  const label = useMemo(() => textTexture(['SUPPLY', 'Site A-0291 · Ranger'], { w: 256, h: 96, bg: '#f4e6cf', fg: '#2f3a3c', size: 26, pad: 14 }), [])
  return (
    <group>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      {/* label on the long +x side, which faces out to the lot */}
      <mesh position={[BOX[0] / 2 + 0.006, -BOX_H * 0.14, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[BOX[2] * 0.52, BOX[2] * 0.2]} />
        <meshStandardMaterial map={label} roughness={0.9} />
      </mesh>
    </group>
  )
}
// The whole drop, driven by store.drop = { t0 } (performance.now() ms when it started).
// After it, store.flags.supplyDrop keeps the box at the door for the rest of chapter 1.
// Ch2 2-5a, 6/21 beat (user 12-09): lunch on the fountain rim, the box open beside Yao, and a
// courier passing far off in the sky (not the one that brought it: boxes land at the RV door).
// store.lunchShot is true for that beat; the courier's crossing starts when it mounts.
const RIM_BOX = [0.55, 0.74, -2.5] // north rim of the fountain, facing the montage camera
function LunchShot() {
  const t0 = useRef(performance.now()).current
  const drone = useRef()
  const rotors = useRef([])
  useFrame(({ camera }, dt) => {
    globalThis.__lcCam = camera // headless checks project points with it
    globalThis.__lcLunchDrone = drone.current
    if (!drone.current) return
    const t = globalThis.__lcDropT ?? (performance.now() - t0) / 1000 // pinned for headless shots
    drone.current.position.set(-40 + 1.0 * t, 18 + 1.1 * t, -44) // ~60 m out, climbing away through the open sky over B21 (stays in frame)
    for (const r of rotors.current) if (r) r.rotation.y += dt * 22
  })
  return (
    <group>
      <group position={RIM_BOX} rotation={[0, Math.PI + 0.2, 0]}>
        <Crate open />
      </group>
      <group ref={drone} position={[-40, 18, -44]} rotation={[0, Math.PI / 2, 0]}>
        <DroneModel span={DRONE_SPAN} loaded />
      </group>
    </group>
  )
}

// Ch2 2-5a, 6/27 beat ("same sky"): a big bank of sunset clouds, poster style: flat stacked
// shapes, lit gold-orange underneath, cool mauve on top, no fog. Only while store.cloudShot is set.
const CLOUD_COLS = ['#f6d4a2', '#f0a868', '#e07a4c', '#b97a8a', '#8a6f93']
function CloudBank({ at = [150, 170, -100], face = [17.2, 0.7, -27] }) {
  const ref = useRef()
  useEffect(() => { ref.current?.lookAt(...face) }, [])
  const g = useMemo(() => {
    let s = 11
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    const puffs = []
    for (let i = 0; i < 26; i++) {
      const x = (rnd() - 0.5) * 220
      const row = Math.floor(rnd() * 3)
      puffs.push({ x, y: row * 9 + rnd() * 6, w: 26 + rnd() * 40, h: 7 + rnd() * 7, row })
    }
    return puffs
  }, [])
  return (
    <group ref={ref} position={at} scale={2.4}>
      {/* (12-14 retest: the bank was a thin strip behind the trees; it now fills the sky over Old Dan) */}
      {g.map((p, i) => (
        <group key={i} position={[p.x, p.y, -p.row * 4]}>
          {/* each puff: a cool top, a warm lit belly, a hot rim at the bottom */}
          <mesh position={[0, p.h * 0.25, 0]} scale={[p.w, p.h, 1]}><circleGeometry args={[0.5, 18]} /><meshBasicMaterial color={CLOUD_COLS[3 + (p.row % 2)]} fog={false} /></mesh>
          <mesh position={[0, -p.h * 0.05, 0.2]} scale={[p.w * 0.92, p.h * 0.7, 1]}><circleGeometry args={[0.5, 18]} /><meshBasicMaterial color={CLOUD_COLS[1]} fog={false} /></mesh>
          <mesh position={[0, -p.h * 0.3, 0.4]} scale={[p.w * 0.7, p.h * 0.28, 1]}><circleGeometry args={[0.5, 18]} /><meshBasicMaterial color={CLOUD_COLS[p.row === 0 ? 2 : 0]} fog={false} /></mesh>
        </group>
      ))}
    </group>
  )
}

export function SupplyDrop() {
  const clouds = useGame((s) => !!s.cloudShot)
  const lunch = useGame((s) => s.lunchShot)
  const drop = useGame((s) => s.drop)
  const landed = useGame(boxHere)
  const opened = useGame(boxOpen)
  const drone = useRef()
  const crate = useRef()
  const cable = useRef()
  const rotors = useRef([])
  const yaw = useRef(Math.PI / 2)
  const last = useRef(null)
  const g = g0()

  const hum = useRef(null)
  useFrame(({ camera }, dt) => {
    const d = G().drop
    if (!d || !drone.current) {
      if (hum.current) { hum.current.stop(); hum.current = null }
      return
    }
    const t = dropTime(d)
    const s = dropAt(t)
    // the hum: louder as it nears, panned to its side, a touch higher while it climbs away
    if (!hum.current && !s.done) hum.current = droneHum()
    if (hum.current) {
      const dx = s.pos[0] - camera.position.x
      const dz = s.pos[2] - camera.position.z
      const dist = Math.hypot(dx, dz, s.pos[1] - camera.position.y)
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion)
      const pan = (dx * right.x + dz * right.z) / Math.max(1, Math.hypot(dx, dz))
      hum.current.set(s.done ? 0 : 0.11 / (1 + dist / 7), pan * 0.8, t > DROP.away ? 1.08 : t < DROP.arrive ? 1.03 : 1)
      if (s.done) { hum.current.stop(); hum.current = null }
    }
    drone.current.visible = !s.done
    drone.current.position.set(...s.pos)
    // nose along the way it's flying; holds its heading while it hovers
    if (last.current) {
      const dx = s.pos[0] - last.current[0]
      const dz = s.pos[2] - last.current[2]
      if (Math.hypot(dx, dz) > 0.02) {
        const want = Math.atan2(dx, dz)
        let dy = want - yaw.current
        while (dy > Math.PI) dy -= 2 * Math.PI
        while (dy < -Math.PI) dy += 2 * Math.PI
        yaw.current += dy * Math.min(1, dt * 2.5)
      }
    }
    last.current = s.pos
    drone.current.rotation.set(0, yaw.current, 0)
    for (const r of rotors.current) if (r) r.rotation.y += dt * 22
    // the box: on the hook, on the cable, then on the ground
    const hookY = s.pos[1] - HANG - s.cable
    if (crate.current) {
      crate.current.visible = true
      if (s.boxDown) crate.current.position.set(SUPPLY_BOX[0], g + BOX_H / 2 + 0.03, SUPPLY_BOX[1])
      else crate.current.position.set(s.pos[0], hookY, s.pos[2])
    }
    if (cable.current) {
      const top = s.pos[1] - 0.17
      const bottom = hookY + 0.2
      const len = Math.max(0.01, top - bottom)
      cable.current.visible = !s.done && len > 0.05
      cable.current.position.set(s.pos[0], (top + bottom) / 2, s.pos[2])
      cable.current.scale.set(1, len, 1)
    }
  })

  if (clouds) return <CloudBank />
  if (lunch) return <LunchShot />
  if (!drop && !landed) return null
  return (
    <group>
      {drop && (
        <group ref={drone}>
          <DroneModel span={SPAN} rotorRef={rotors} />
          {/* nav lights: warm white nose, red tail (it's dusk) */}
          <mesh position={[0, 0, 0.95 * K]}><sphereGeometry args={[0.035, 6, 4]} /><meshBasicMaterial color="#fff1c8" fog={false} toneMapped={false} /></mesh>
          <mesh position={[0, 0.05, -0.9 * K]}><sphereGeometry args={[0.035, 6, 4]} /><meshBasicMaterial color="#ff5a3c" fog={false} toneMapped={false} /></mesh>
        </group>
      )}
      {drop && (
        <mesh ref={cable}>
          <cylinderGeometry args={[0.008, 0.008, 1, 4]} />
          <meshBasicMaterial color="#1f2a2b" />
        </mesh>
      )}
      <group ref={crate} position={[SUPPLY_BOX[0], g + BOX_H / 2 + 0.03, SUPPLY_BOX[1]]} rotation={[0, BOX_YAW, 0]}>
        <Crate open={opened} />
      </group>
    </group>
  )
}
