import { useMemo } from 'react'
import * as THREE from 'three'
import { GATE } from './layout.js'
import { heightAt } from './terrain.js'
import { ball, box, fuse, rod, V, xform } from './fableGeo.js'
import { Decal, useArt } from './PosterArt.jsx'

// Name-finding spots (docs/script/names.md): small things around the campus that still
// carry somebody's name. Positions for the interactables are in layout.js EGG_SPOTS.

const at = (g, x, y, z, rot) => xform(g, { rot, pos: [x, y, z] })
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })
const brass = new THREE.MeshStandardMaterial({ color: '#b8923f', roughness: 0.45, metalness: 0.6 })

// the bike the bell sticker sits on: first bike of the rack at (-15, 9), see BikeRackFable
const BIKE = { rack: [-15, 9], r: 0.2, at: [-1.0, 0.08], lean: 0.13 }
const STOP = { x: -3.7, z: 51.6 }
const PLATE = { x: 14.3, z: -27.0 }
const STONE = { x: 19.2, z: 11.4 }
const TAG = { x: 0.9, z: 3.08 }

function outdoorGeo() {
  const p = []
  // 1: shuttle stop: pole, flag sign, plaque backing, a concrete foot
  {
    const y = heightAt(STOP.x, STOP.z)
    p.push(rod(V(STOP.x, y, STOP.z), V(STOP.x + 0.02, y + 2.62, STOP.z), 0.035, 0.03, '#6f7577', 6))
    p.push(at(box(0.3, 0.1, 0.3, '#9a958a'), STOP.x, y + 0.05, STOP.z))
    p.push(at(box(0.52, 0.52, 0.025, '#22424a'), STOP.x + 0.3, y + 2.3, STOP.z))
    p.push(at(box(0.58, 0.43, 0.025, '#22424a'), STOP.x, y + 1.45, STOP.z + 0.05))
    for (const dy of [-0.15, 0.15]) p.push(at(box(0.1, 0.03, 0.06, '#4a4d4f'), STOP.x, y + 1.45 + dy, STOP.z + 0.02))
  }
  // 3: the stake the brass tag is screwed to
  {
    const y = heightAt(TAG.x, TAG.z)
    p.push(rod(V(TAG.x, y, TAG.z - 0.03), V(TAG.x, y + 0.42, TAG.z - 0.05), 0.014, 0.014, '#4a4d4f', 5))
    p.push(at(box(0.36, 0.16, 0.014, '#5a4520'), TAG.x, y + 0.45, TAG.z, [-0.6, 0, 0]))
  }
  // 6: the kick plate that dropped off the footbridge, and two of its bolts
  {
    const y = heightAt(PLATE.x, PLATE.z)
    p.push(at(box(1.06, 0.024, 0.33, '#c44424'), PLATE.x, y + 0.15, PLATE.z, [0.03, 0.25, 0.02]))
    p.push(at(box(0.05, 0.03, 0.05, '#8a4a26'), PLATE.x + 0.75, y + 0.15, PLATE.z + 0.2, [0, 0.6, 0]))
    p.push(at(box(0.05, 0.03, 0.05, '#8a4a26'), PLATE.x - 0.5, y + 0.15, PLATE.z - 0.35, [0, 0.2, 0]))
  }
  // 7: the cornerstone, and chips of the wall that used to sit on it
  {
    const y = heightAt(STONE.x, STONE.z)
    p.push(at(box(0.96, 0.6, 0.5, '#a39c8e'), STONE.x, y + 0.28, STONE.z, [0, -Math.PI / 2 + 0.12, 0.05]))
    p.push(at(box(0.5, 0.2, 0.4, '#8f897c'), STONE.x + 0.1, y + 0.08, STONE.z - 0.85, [0.2, 0.5, 0.1]))
    p.push(at(box(0.3, 0.16, 0.26, '#b0a999'), STONE.x - 0.25, y + 0.07, STONE.z + 0.8, [0.1, 1.1, 0.3]))
  }
  // 8: backing plate tied to the gantry's service ladder
  p.push(at(box(0.014, 0.28, 0.42, '#2a2d2f'), -4.53, 1.45, -29.56))
  return fuse(p, { jitter: 0.06, seed: 77 })
}

function BellSticker() {
  const tex = useArt('nameBell')
  return (
    <group position={[BIKE.rack[0], heightAt(BIKE.rack[0], BIKE.rack[1]), BIKE.rack[1]]} rotation={[0, BIKE.r, 0]}>
      <group position={[BIKE.at[0], 0, BIKE.at[1]]} rotation={[0, 0, BIKE.lean]}>
        {/* the bell on the left bar, and the sticker on a tag zip-tied next to it */}
        <mesh position={[-0.2, 1.105, 0.305]} material={brass} castShadow>
          <sphereGeometry args={[0.028, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <group position={[-0.07, 1.085, 0.33]} rotation={[0, Math.PI, 0]}>
          <group rotation={[-Math.PI / 2 + 0.5, 0, 0]}>
            <mesh>
              <boxGeometry args={[0.15, 0.09, 0.004]} />
              <meshStandardMaterial color="#e9e3d2" roughness={0.9} />
            </mesh>
            {tex && (
              <mesh position={[0, 0, 0.003]}>
                <planeGeometry args={[0.146, 0.085]} />
                <meshStandardMaterial map={tex} emissive="#fff" emissiveMap={tex} emissiveIntensity={0.2} roughness={0.9} />
              </mesh>
            )}
          </group>
        </group>
      </group>
    </group>
  )
}

// Everything outdoors. Mounted from Props.jsx.
export function NameSpots() {
  const geo = useMemo(outdoorGeo, [])
  const ys = heightAt(STOP.x, STOP.z)
  const yt = heightAt(TAG.x, TAG.z)
  const yp = heightAt(PLATE.x, PLATE.z)
  const yc = heightAt(STONE.x, STONE.z)
  return (
    <group>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      <Decal art="shuttleStop" p={[STOP.x + 0.3, ys + 2.3, STOP.z + 0.014]} s={[0.48, 0.48]} glow={0.2} />
      <Decal art="shuttleStop" p={[STOP.x + 0.3, ys + 2.3, STOP.z - 0.014]} s={[0.48, 0.48]} rot={[0, Math.PI, 0]} glow={0.2} />
      <Decal art="nameShuttle" p={[STOP.x, ys + 1.45, STOP.z + 0.064]} s={[0.54, 0.386]} glow={0.22} />
      <Decal art="nameDuty" p={[GATE.x + 4.4 - 1.129, 1.5, GATE.z + 0.6 - 0.35]} s={[0.5, 0.308]} rot={[0, -Math.PI / 2, 0]} glow={0.25} />
      <group position={[TAG.x, yt + 0.45, TAG.z]} rotation={[-0.6, 0, 0]}>
        <Decal art="nameBrass" p={[0, 0, 0.009]} s={[0.34, 0.138]} glow={0.12} rough={0.5} />
      </group>
      <BellSticker />
      <group position={[PLATE.x, yp + 0.15, PLATE.z]} rotation={[0.03, 0.25, 0.02]}>
        <Decal art="nameScratch" p={[0, 0.0135, 0]} s={[1.02, 0.295]} rot={[-Math.PI / 2, 0, 0]} glow={0.12} />
      </group>
      <group position={[STONE.x, yc + 0.28, STONE.z]} rotation={[0, -Math.PI / 2 + 0.12, 0.05]}>
        <Decal art="nameStone" p={[0, 0, 0.253]} s={[0.92, 0.58]} glow={0.1} rough={1} />
      </group>
      <Decal art="nameAV" p={[-4.521, 1.45, -29.56]} s={[0.38, 0.24]} rot={[0, Math.PI / 2, 0]} glow={0.22} />
    </group>
  )
}

// 4: the tent nameplate on the B21 front desk (lobby-local coordinates)
export function LobbyNameplate() {
  return (
    <group position={[-0.42, 1.13, 0.9]} rotation={[0, Math.PI / 2, 0]}>
      <group position={[0, 0.085, 0]} rotation={[-0.3, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.5, 0.18, 0.012]} />
          <meshStandardMaterial color="#3a3d3f" roughness={0.6} />
        </mesh>
        <Decal art="nameDesk" p={[0, 0, 0.008]} s={[0.47, 0.162]} glow={0.25} />
      </group>
      <mesh position={[0, 0.07, -0.05]} rotation={[0.35, 0, 0]}>
        <boxGeometry args={[0.5, 0.15, 0.01]} />
        <meshStandardMaterial color="#3a3d3f" roughness={0.6} />
      </mesh>
    </group>
  )
}

// 9: the coffee corner of the B23 office (office-local coordinates): a counter on
// the west wall, the machine that never recovered, and the mug that owns up to it.
export const COFFEE = { x: -8.7, z: 4.95, w: 0.6, d: 1.14 }

function coffeeGeo() {
  const p = []
  const { x, z } = COFFEE
  p.push(at(box(0.55, 0.9, 1.1, '#e4dccb'), x, 0.45, z))
  p.push(at(box(0.6, 0.04, 1.14, '#6b5236'), x, 0.92, z))
  for (const dz of [-0.28, 0.28]) {
    p.push(at(box(0.012, 0.74, 0.5, '#d2c9b6'), x + 0.278, 0.47, z + dz))
    p.push(at(box(0.02, 0.12, 0.02, '#6f7577'), x + 0.29, 0.62, z + dz - Math.sign(dz) * 0.2))
  }
  // the coffee machine: body, head, drip tray, a cracked jug, the plug pulled out
  p.push(at(box(0.3, 0.4, 0.32, '#2a2d2f'), x - 0.08, 1.14, z - 0.3))
  p.push(at(box(0.34, 0.1, 0.34, '#16181a'), x - 0.06, 1.37, z - 0.3))
  p.push(at(box(0.2, 0.015, 0.26, '#6f7577'), x + 0.12, 0.95, z - 0.3))
  p.push(at(box(0.06, 0.05, 0.06, '#c9503c'), x + 0.075, 1.3, z - 0.3))
  p.push(rod(V(x - 0.2, 0.96, z - 0.1), V(x + 0.05, 0.95, z + 0.05), 0.008, 0.008, '#16181a', 4))
  p.push(at(box(0.05, 0.035, 0.03, '#16181a'), x + 0.07, 0.955, z + 0.06, [0, 0.5, 0]))
  // paper cups, sugar tin, a stirrer jar, a tea box
  for (let i = 0; i < 3; i++) p.push(rod(V(x - 0.12, 0.94 + i * 0.012, z + 0.42), V(x - 0.12, 1.03 + i * 0.012, z + 0.42), 0.03, 0.04, '#efe6cf', 8))
  p.push(rod(V(x - 0.14, 0.94, z + 0.22), V(x - 0.14, 1.06, z + 0.22), 0.045, 0.045, '#3f7f8a', 8))
  p.push(at(box(0.16, 0.07, 0.1, '#e9b44c'), x + 0.05, 0.975, z + 0.42, [0, 0.3, 0]))
  p.push(at(ball(0.035, '#8a5a26', 1), x + 0.16, 0.95, z - 0.02, null))
  return fuse(p, { jitter: 0.05, seed: 91 })
}

export function OfficeCoffee() {
  const geo = useMemo(coffeeGeo, [])
  const tex = useArt('nameMug')
  const mug = useMemo(() => new THREE.CylinderGeometry(0.052, 0.046, 0.115, 20, 1, true), [])
  const handle = useMemo(() => new THREE.TorusGeometry(0.03, 0.008, 5, 10, Math.PI).rotateZ(-Math.PI / 2).rotateY(Math.PI / 2), [])
  const mx = COFFEE.x + 0.14
  const mz = COFFEE.z + 0.2
  return (
    <group>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      <group position={[mx, 0.94 + 0.0575, mz]}>
        <mesh geometry={mug} castShadow>
          <meshStandardMaterial map={tex || null} color="#f3efe6" side={THREE.DoubleSide} roughness={0.5} emissive="#fff" emissiveMap={tex || null} emissiveIntensity={tex ? 0.18 : 0} />
        </mesh>
        <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.046, 16]} />
          <meshStandardMaterial color="#4a3320" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
        {/* handle, on the side away from the text */}
        <mesh geometry={handle} position={[0, 0, -0.05]}>
          <meshStandardMaterial color="#f3efe6" roughness={0.5} />
        </mesh>
      </group>
    </group>
  )
}

// 10: label-maker tape on rack 7 (basement-local coordinates)
export function BasementRackLabel() {
  return <Decal art="nameRack" p={[-4, 1.7, 2.128]} s={[0.56, 0.093]} glow={0.45} />
}
