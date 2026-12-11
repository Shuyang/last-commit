import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { ball, cone, fuse, rod, taperPipe, V, xform } from './fableGeo.js'
import { heightAt } from './terrain.js'
import { onPath } from './layout.js'
import { useGame } from '../game/store.js'
import { useArt } from './PosterArt.jsx'

// A gray fox, the kind that moved into Valley campuses long before the people
// left: grizzled grey back, rust flanks and legs, cream throat and belly, a
// black stripe down a bushy tail. Built in parts so it can stand and look
// about ("idle"), trot ("trot") and sit ("sit"). It faces +z; origin at its feet.
//
//   <Fox position={[x, y, z]} yaw={0} pose="idle" />      one fox, pose driven by the caller
//   <FoxPatrol path={[[x, z], ...]} />                    trots a loop of waypoints, sits or
//                                                         stands a while at each, moves on when
//                                                         you come close; follows the ground

const GREY = '#84868a'
const GREY_D = '#5f6266'
const RUST = '#b5693a'
const RUST_D = '#9a5527'
const CREAM = '#efe6d6'
const BLACK = '#1e1c1b'
const at = (g, x, y, z, rot, scale) => xform(g, { scale, rot, pos: [x, y, z] })

// recolour each flat triangle by where its centre is
function shade(geo, pick) {
  const g = geo.index ? geo.toNonIndexed() : geo
  const p = g.attributes.position
  const c = g.attributes.color
  const col = new THREE.Color()
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3
    const z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3
    const k = pick(x, y, z)
    if (!k) continue
    col.set(k)
    for (let j = 0; j < 3; j++) c.setXYZ(i + j, col.r, col.g, col.b)
  }
  return g
}
const coat = (yTop, yBelly) => (x, y) => (y > yTop ? GREY : y < yBelly ? CREAM : RUST)

// torso, relative to the hips (origin): spine runs to +z
function torsoGeo() {
  const p = []
  p.push(shade(at(ball(0.105, GREY, 1), 0, 0.02, 0.0, null, [0.95, 1, 1.25]), coat(0.045, -0.05))) // haunch
  p.push(shade(rod(V(0, 0.02, 0.0), V(0, 0.03, 0.3), 0.092, 0.098, GREY, 8), coat(0.06, -0.035)))
  p.push(shade(at(ball(0.11, GREY, 1), 0, 0.03, 0.3, null, [0.92, 1, 1.15]), coat(0.06, -0.04))) // chest
  p.push(shade(rod(V(0, 0.06, 0.34), V(0, 0.16, 0.44), 0.07, 0.05, RUST, 7), (x, y, z) => (z > 0.4 && y < 0.1 ? CREAM : y > 0.14 ? GREY : null))) // neck
  return fuse(p, { jitter: 0.05, seed: 3 })
}

// head, relative to the top of the neck
function headGeo() {
  const p = []
  p.push(shade(at(ball(0.07, GREY, 1), 0, 0.01, 0.02, null, [1, 0.85, 1.1]), (x, y, z) => (y < -0.015 ? CREAM : Math.abs(x) > 0.045 && y < 0.02 ? RUST : null)))
  p.push(shade(at(cone(0.038, 0.11, CREAM, 6), 0, -0.012, 0.115, [Math.PI / 2, 0, 0]), (x, y) => (y > -0.005 ? GREY_D : null))) // muzzle
  p.push(at(ball(0.014, BLACK, 0), 0, -0.008, 0.172))
  for (const s of [-1, 1]) {
    p.push(at(ball(0.011, BLACK, 0), s * 0.036, 0.022, 0.066))
    p.push(shade(at(cone(0.034, 0.095, RUST, 4), s * 0.045, 0.085, -0.005, [-0.15, 0, -s * 0.2]), (x, y) => (y > 0.105 ? BLACK : null)))
    p.push(at(cone(0.02, 0.06, CREAM, 3), s * 0.045, 0.078, 0.008, [-0.15, 0, -s * 0.2]))
    // cheek ruff
    p.push(at(cone(0.03, 0.06, CREAM, 4), s * 0.06, -0.02, 0.01, [0, 0, s * 1.9]))
  }
  return fuse(p, { jitter: 0.05, seed: 5 })
}

// one leg hanging from its pivot; hind legs get a thigh and a hock
function legGeo(hind) {
  const p = []
  if (hind) {
    p.push(at(ball(0.055, RUST, 0), 0, -0.03, 0.0, null, [0.7, 1.2, 1.1]))
    p.push(rod(V(0, -0.05, 0.01), V(0, -0.17, -0.035), 0.03, 0.02, RUST, 5))
    p.push(rod(V(0, -0.17, -0.035), V(0, -0.29, -0.005), 0.019, 0.016, RUST_D, 5))
  } else {
    p.push(rod(V(0, 0.0, 0), V(0, -0.16, 0.005), 0.03, 0.021, RUST, 5))
    p.push(rod(V(0, -0.16, 0.005), V(0, -0.29, 0), 0.02, 0.016, RUST_D, 5))
  }
  p.push(at(ball(0.024, GREY_D, 0), 0, -0.292, 0.012, null, [0.9, 0.6, 1.4]))
  return fuse(p, { jitter: 0.05, seed: hind ? 7 : 9 })
}

function tailGeo() {
  const p = []
  const stripe = (x, y, z) => (z < -0.34 ? BLACK : y > 0.012 - z * 0.05 ? GREY_D : y < -0.03 + z * 0.03 ? RUST : null)
  p.push(shade(taperPipe([V(0, 0, 0), V(0, -0.02, -0.1), V(0, -0.05, -0.2)], 0.03, 0.07, GREY, 6, 6), stripe))
  p.push(shade(taperPipe([V(0, -0.05, -0.2), V(0, -0.07, -0.32), V(0, -0.06, -0.43)], 0.07, 0.012, GREY, 7, 6), stripe))
  return fuse(p, { jitter: 0.06, seed: 11 })
}

const fur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })
const HIP = 0.305 // hip height standing
const POSES = {
  idle: { hip: HIP, pitch: 0, front: 0, hind: 0, head: 0, tailX: -0.55, tailY: 0 },
  trot: { hip: HIP, pitch: 0, front: 0, hind: 0, head: -0.1, tailX: 0.05, tailY: 0 },
  sit: { hip: 0.135, pitch: -0.72, front: 0.72, hind: -1.25, head: 0.55, tailX: -0.1, tailY: 1.15 },
}

export function Fox({ position = [0, 0, 0], yaw = 0, pose = 'idle', scale = 1, seed = 0, poseRef = null }) {
  const geo = useMemo(() => ({ torso: torsoGeo(), head: headGeo(), front: legGeo(false), hind: legGeo(true), tail: tailGeo() }), [])
  const r = { root: useRef(), body: useRef(), head: useRef(), tail: useRef(), fl: useRef(), fr: useRef(), hl: useRef(), hr: useRef() }
  const cur = useRef({ ...POSES.idle, gait: 0, phase: seed * 1.7 })
  useFrame(({ clock }, dt) => {
    const want = POSES[(poseRef && poseRef.current) || pose] || POSES.idle
    const trotting = ((poseRef && poseRef.current) || pose) === 'trot'
    const c = cur.current
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 6)
    for (const key of ['hip', 'pitch', 'front', 'hind', 'head', 'tailX', 'tailY']) c[key] += (want[key] - c[key]) * k
    c.gait += ((trotting ? 1 : 0) - c.gait) * k
    c.phase += Math.min(dt, 0.1) * 13 * c.gait
    const t = clock.elapsedTime + seed * 3.1
    const sw = Math.sin(c.phase) * 0.62 * c.gait
    const bob = Math.abs(Math.cos(c.phase)) * 0.014 * c.gait
    const still = 1 - c.gait
    r.body.current.position.y = c.hip + bob + Math.sin(t * 1.9) * 0.003 * still
    r.body.current.rotation.x = c.pitch
    r.fl.current.rotation.x = c.front + sw
    r.fr.current.rotation.x = c.front - sw
    r.hl.current.rotation.x = c.hind - sw
    r.hr.current.rotation.x = c.hind + sw
    // looking about when still: slow turns with the odd quick glance, ears do the rest
    const look = Math.sin(t * 0.37) * 0.5 + Math.sin(t * 0.93 + 1) * 0.25 + (Math.sin(t * 0.21) > 0.93 ? 0.6 : 0)
    r.head.current.rotation.set(c.head + Math.sin(t * 0.5) * 0.08 * still - bob * 3, look * still, Math.sin(t * 0.61) * 0.12 * still)
    r.tail.current.rotation.set(c.tailX + Math.sin(c.phase * 2) * 0.08 * c.gait, c.tailY + Math.sin(t * 1.3) * 0.18 * still + Math.sin(c.phase) * 0.15 * c.gait, 0)
  })
  return (
    <group ref={r.root} position={position} rotation={[0, yaw, 0]} scale={scale}>
      <group ref={r.body} position={[0, HIP, -0.15]}>
        <mesh geometry={geo.torso} material={fur} castShadow />
        <group ref={r.head} position={[0, 0.17, 0.45]}>
          <mesh geometry={geo.head} material={fur} castShadow />
        </group>
        <group ref={r.tail} position={[0, 0.03, -0.09]}>
          <mesh geometry={geo.tail} material={fur} castShadow />
        </group>
        <group ref={r.fl} position={[0.062, 0, 0.3]}><mesh geometry={geo.front} material={fur} castShadow /></group>
        <group ref={r.fr} position={[-0.062, 0, 0.3]}><mesh geometry={geo.front} material={fur} castShadow /></group>
        <group ref={r.hl} position={[0.07, 0, 0]}><mesh geometry={geo.hind} material={fur} castShadow /></group>
        <group ref={r.hr} position={[-0.07, 0, 0]}><mesh geometry={geo.hind} material={fur} castShadow /></group>
      </group>
    </group>
  )
}

const _dir = new THREE.Vector3()

// A fox on a loop of waypoints. At each one it stands or sits for a while, then
// trots on; if the camera comes within `shy` metres while it rests, it leaves early.
export function FoxPatrol({ path, speed = 2.1, rest = [5, 11], shy = 4.5, seed = 0, start = 0 }) {
  const g = useRef()
  const poseRef = useRef('idle')
  const st = useRef({ i: start % path.length, x: path[start % path.length][0], z: path[start % path.length][1], yaw: 0, wait: 3 + seed, n: seed })
  useFrame(({ camera }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1)
    const s = st.current
    const near = Math.hypot(camera.position.x - s.x, camera.position.z - s.z) < shy
    if (s.wait > 0) {
      s.wait -= dt * (near ? 6 : 1)
      if (s.wait <= 0) {
        s.i = (s.i + 1) % path.length
        poseRef.current = 'trot'
      }
    } else {
      const [tx, tz] = path[s.i]
      const dx = tx - s.x
      const dz = tz - s.z
      const d = Math.hypot(dx, dz)
      const v = speed * (near ? 1.7 : 1)
      if (d < v * dt + 0.02) {
        s.x = tx
        s.z = tz
        s.n += 1
        s.wait = rest[0] + ((s.n * 0.618) % 1) * (rest[1] - rest[0])
        poseRef.current = s.n % 2 ? 'sit' : 'idle'
      } else {
        s.x += (dx / d) * v * dt
        s.z += (dz / d) * v * dt
        const want = Math.atan2(dx, dz)
        let da = want - s.yaw
        da = Math.atan2(Math.sin(da), Math.cos(da))
        s.yaw += da * Math.min(1, dt * 8)
      }
    }
    g.current.position.set(s.x, heightAt(s.x, s.z) + (onPath(s.x, s.z) ? 0.12 : 0), s.z)
    g.current.rotation.y = s.yaw
    // the player sees it: within 14 m and inside the middle of the view (ambient.js a-fox, Yao's fox line)
    const dx = s.x - camera.position.x
    const dz = s.z - camera.position.z
    const dist = Math.hypot(dx, dz)
    if (dist < 14 && dist > 0.1) {
      camera.getWorldDirection(_dir)
      const h = Math.hypot(_dir.x, _dir.z) || 1
      if ((_dir.x * dx + _dir.z * dz) / (h * dist) > 0.8) globalThis.__lcFoxSeenAt = performance.now()
    }
  })
  return (
    <group ref={g}>
      <Fox poseRef={poseRef} seed={seed} />
    </group>
  )
}

// The campus fox the player meets without any story: a loop up and down the south walk (on the paving: the lawn grass is taller than a fox).
// Set flags.foxScripted to hide it while a story beat places its own <Fox />.
export const FOX_ROUTE = [[-1.8, 16.5], [-1.9, 29], [1.8, 33], [1.9, 17.5]]
export function CampusFoxes() {
  const scripted = useGame((s) => !!s.flags.foxScripted)
  if (scripted) return null
  return <FoxPatrol path={FOX_ROUTE} seed={1} />
}

// "FOX CROSSING" on a post beside the north walk, facing the plaza (art 'foxCrossing').
export const FOX_SIGN = { x: 3.0, z: -19.5, yaw: -0.2 }
export function FoxSign() {
  const tex = useArt('foxCrossing')
  return (
    <group position={[FOX_SIGN.x, 0, FOX_SIGN.z]} rotation={[0, FOX_SIGN.yaw, 0.03]}>
      <mesh position={[0, 1.1, -0.03]} castShadow>
        <boxGeometry args={[0.06, 2.2, 0.04]} />
        <meshStandardMaterial color="#6d7573" roughness={0.6} metalness={0.5} />
      </mesh>
      {tex && (
        <>
          <mesh position={[0, 1.62, 0]}>
            <planeGeometry args={[0.9, 1.14]} />
            <meshStandardMaterial map={tex} alphaTest={0.5} emissive="#fff" emissiveMap={tex} emissiveIntensity={0.25} roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.62, -0.055]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.9, 1.14]} />
            <meshStandardMaterial map={tex} alphaTest={0.5} color="#4a4d4c" roughness={0.7} />
          </mesh>
        </>
      )}
    </group>
  )
}
