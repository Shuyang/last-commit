import { useMemo } from 'react'
import * as THREE from 'three'
import { BRIDGES, BRIDGE_STAIR, FLOOR_H, GATE } from './layout.js'
import { ParkBench } from './GardenFable.jsx'
import { heightAt } from './terrain.js'
import { ball, box, fuse, paint, rod, V, xform } from './fableGeo.js'
import { Decal, useArt } from './PosterArt.jsx'
import { EGG_ARTS, EGG_BARE } from './gagTextures.js'
import { PineRibbon } from './TreeRibbonFable.jsx'

// Name-finding spots (docs/script/names.md): small things around the campus that still
// carry somebody's name. Positions for the interactables are in layout.js EGG_SPOTS.

const at = (g, x, y, z, rot) => xform(g, { rot, pos: [x, y, z] })
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })
const brass = new THREE.MeshStandardMaterial({ color: '#b8923f', roughness: 0.45, metalness: 0.6 })

// the bike the bell sticker sits on: first bike of the rack at (-15, 9), see BikeRackFable
const BIKE = { rack: [-15, 9], r: 0.2, at: [-1.0, 0.08], lean: 0.13 }
const STOP = { x: -3.7, z: 51.6 }
// 6: on the south handrail of the stair off the east footbridge (SkyBridgesFable: the rail runs from
// (x0, FLOOR_H + 1.05) down to (x0 - run, 1.17), x0 = bridge x - 1.5), about a metre up from its foot
const RAIL = (() => {
  const br = BRIDGES[1]
  const foot = br.x - 1.5 - BRIDGE_STAIR.run
  const k = (FLOOR_H + 1.05 - 1.17) / BRIDGE_STAIR.run
  const d = 0.95
  return { x: foot + d, y: 1.17 + d * k, z: (br.z0 + br.z1) / 2 + BRIDGE_STAIR.z + 0.55, tilt: Math.atan(k) }
})()
export const RAIL_SCRATCH = RAIL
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
      {/* 6: scratched through the paint of the footbridge stair's handrail, no plate (Shuyang 12-14) */}
      <group position={[RAIL.x, RAIL.y, RAIL.z]} rotation={[0, 0, RAIL.tilt]}>
        <Decal art="nameScratchRail" p={[0, 0.027, 0.027]} s={[0.6, 0.052]} rot={[-Math.PI / 4, 0, 0]} glow={0.25} transparent />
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


// ---------------------------------------------------------------------------
// Batches 2 and 3 (names.md rows 11-43): labels, notes and tags. Sizes come from
// EGG_ARTS so the texture and the decal always share one aspect ratio.
// ---------------------------------------------------------------------------
const SIZE = Object.fromEntries(EGG_ARTS.map(([name, , , w, h]) => [name, [w, h]]))
const HALF = Math.PI / 2
const STYLE = Object.fromEntries(EGG_ARTS.map(([name, style]) => [name, style]))
const Egg = ({ art, p, rot, glow = 0.22 }) => <Decal art={art} p={p} s={SIZE[art]} rot={rot} glow={glow} soft={EGG_BARE.has(STYLE[art])} />

const BENCH = { x: 15.4, z: -3.35 } // south side of the walk to B22, back to the lawn, facing the path (north) (moved from the gate: too many finds there)
const KEYBOX = { x: -32.43, y: 1.4, z: 19.4 } // on the west face of B25's red stair tower, facing the old lot (moved from the guard booth)
const RIBBON_PINE = { x: -5.91, z: 28.47, r: 0.3 }
// third stall of the east row, at its entry end: cars pulled in heading east (+x) towards the wheel stop
const LOT_STALL = { x: -38.0, z: 22.0 }

function outdoorGeo2() {
  const p = []
  // 14: key box on B25's west wall, facing the old lot: steel case, door hanging open, hooks, one key left
  {
    const { x, y, z } = KEYBOX
    const o = -1 // the box opens towards -x
    p.push(at(box(0.05, 0.46, 0.36, '#8d9496'), x, y, z))
    for (const dz of [-0.18, 0.18]) p.push(at(box(0.09, 0.46, 0.015, '#737a7c'), x + o * 0.045, y, z + dz))
    for (const dy of [-0.23, 0.23]) p.push(at(box(0.09, 0.015, 0.375, '#737a7c'), x + o * 0.045, y + dy, z))
    p.push(at(box(0.012, 0.46, 0.36, '#9aa1a2'), x + o * 0.2, y, z + 0.31, [0, 1.05, 0]))
    for (let i = 0; i < 4; i++) p.push(at(box(0.03, 0.012, 0.012, '#3c4042'), x + o * 0.04, y + 0.15, z - 0.12 + i * 0.08))
    p.push(at(box(0.008, 0.07, 0.022, '#c9a64a'), x + o * 0.05, y + 0.105, z - 0.12))
    p.push(at(box(0.008, 0.03, 0.04, '#c9a64a'), x + o * 0.05, y + 0.14, z - 0.12))
  }
  // 15: the bench on the walk to B22 is a ParkBench, mounted in NameSpots2
  // 34: the ribbon round the pine is TreeRibbonFable.jsx (wrapped on the real trunk)
  return fuse(p, { jitter: 0.05, seed: 78 })
}
const bandMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, side: THREE.DoubleSide })

export function NameSpots2() {
  const geo = useMemo(outdoorGeo2, [])
  const stencil = useArt('eggParking')
  const yb = heightAt(BENCH.x, BENCH.z)
  const yr = heightAt(RIBBON_PINE.x, RIBBON_PINE.z)
  return (
    <group>
      <mesh geometry={geo} material={bandMat} castShadow receiveShadow />
      {/* 14: key tag in the key box on B25's west wall */}
      <Egg art="eggBoothKey" p={[KEYBOX.x - 0.03, KEYBOX.y - 0.08, KEYBOX.z + 0.02]} rot={[0, -HALF, 0.03]} />
      {/* 15: carved into the middle slat of the bench back */}
      <ParkBench x={BENCH.x} y={yb} z={BENCH.z} r={Math.PI} seed={3} />
      <group position={[BENCH.x, yb + 0.8, BENCH.z + 0.24]} rotation={[0.1, 0, 0]}>
        <Egg art="eggBench" p={[0, 0, -0.019]} rot={[0, Math.PI, 0]} glow={0.1} />
      </group>
      {/* 17: brass plate on the back of the north bench (the bench faces B23, so the plate faces -z) */}
      <Egg art="eggNorthBench" p={[9.9, 0.8, -51.792]} rot={[0, Math.PI, 0]} glow={0.14} />
      {/* 33: the vanpool captain's stall in the old lot */}
      {stencil && (
        // like a real stall stencil (user 12-09): across the stall, upright for a driver pulling in,
        // letters stretched along the stall
        <mesh position={[LOT_STALL.x, 0.172, LOT_STALL.z]} rotation={[-HALF, -HALF, 0, 'YXZ']}>
          <planeGeometry args={[2.3, 1.15]} />
          <meshStandardMaterial map={stencil} transparent alphaTest={0.08} roughness={1} depthWrite={false} />
        </mesh>
      )}
      {/* 34: the tail of the ribbon, facing the south walk */}
      <PineRibbon x={RIBBON_PINE.x} z={RIBBON_PINE.z} y={yr + 1.38} />
    </group>
  )
}

// RV (rv-local): 11 tape on the corner of the park poster, 13 the vest's collar tag. 12, the ranger log, rides in the table drawer (RoomsFable.jsx).
export function RVNames() {
  return (
    <group>
      <Egg art="eggRvPoster" p={[-1.086, 1.275, 2.03]} rot={[0, HALF, 0.03]} glow={0.18} />
      <Egg art="eggVest" p={[1.018, 1.6, 0.95]} rot={[0, -HALF, 0]} glow={0.2} />
    </group>
  )
}

// Lobby (lobby-local): 22 a note left on the front desk under the Wi-Fi card
export function LobbyNames() {
  return <Egg art="eggWifi" p={[-0.62, 1.134, -1.32]} rot={[-HALF, 0, HALF]} />
}

// Basement (basement-local): 31 a cable tag on a rack in the first row
export function BasementNames() {
  return <Egg art="eggCable" p={[-2, 1.15, -1.468]} glow={0.45} />
}

function officeGeo2() {
  const p = []
  // 23: the jar on the whiteboard tray, a few coins and a folded bill in it
  p.push(rod(V(-8.84, 0.875, 1.3), V(-8.84, 1.0, 1.3), 0.045, 0.045, '#9fc0c4', 8))
  p.push(at(box(0.07, 0.012, 0.07, '#c9503c'), -8.84, 1.006, 1.3))
  // 37: the stake of the plant tag
  p.push(rod(V(1.47, 0.8, -2.14), V(1.47, 0.98, -2.14), 0.006, 0.006, '#6b5236', 4))
  // 39: the trophy: base, stem, cup
  p.push(at(box(0.18, 0.09, 0.1, '#2a2d2f'), -2.6, 1.945, 7.95))
  p.push(rod(V(-2.6, 1.99, 7.95), V(-2.6, 2.07, 7.95), 0.012, 0.012, '#b8923f', 6))
  p.push(rod(V(-2.6, 2.07, 7.95), V(-2.6, 2.19, 7.95), 0.025, 0.06, '#c9a352', 8))
  // 42: the mahjong box, half out from under a cleared desk (user 12-19: things that carry the names of
  // people outside Dimitri's six stand on or by the cleared desks next door, not on the team's own)
  p.push(at(box(0.34, 0.11, 0.22, '#2f5e5a'), 3.75, 0.056, -1.22, [0, 0.3, 0]))
  p.push(at(box(0.05, 0.03, 0.02, '#b8923f'), 3.75 + 0.105, 0.06, -1.22 + 0.1, [0, 0.3, 0]))
  // 43: the hook the spare badge hangs on, and its lanyard
  p.push(at(box(0.03, 0.02, 0.02, '#4a4d4f'), 7.375, 1.56, 2.82))
  p.push(rod(V(7.378, 1.555, 2.82), V(7.38, 1.53, 2.82), 0.004, 0.004, '#2f5f9a', 4))
  // 25: the slip is the flyleaf, lying tucked in the open swimming book across the right page (Shuyang 12-15: it lay on the desk); 35: a magnet for the fridge note
  p.push(at(box(0.012, 0.03, 0.03, '#c9503c'), -8.4, 0.615, 5.23))
  return fuse(p, { jitter: 0.05, seed: 92 })
}

// Office (office-local): batch 2 rows 23-29 and batch 3
export function OfficeNames() {
  const geo = useMemo(officeGeo2, [])
  return (
    <group>
      <mesh geometry={geo} material={mat} castShadow />
      <Egg art="eggTechJar" p={[-8.93, 1.27, 1.83]} rot={[0, HALF, -0.03]} />
      <Egg art="eggSnacks" p={[-8.93, 1.78, 1.83]} rot={[0, HALF, 0.01]} />
      <Egg art="eggTabs" p={[-8.868, 2.03, 0.8]} rot={[0, HALF, 0]} glow={0.3} />
      <Egg art="eggFridge" p={[-8.405, 0.56, 5.23]} rot={[0, HALF, 0.04]} />
      <Egg art="eggSwim" p={[-0.7, 0.8185, 2.385]} rot={[-HALF, 0, 0.3]} />
      <Egg art="eggPrinter" p={[6.8, 1.004, -5.1]} rot={[-HALF, 0, 0]} />
      <Egg art="eggWarden" p={[8.5, 1.95, -0.155]} />
      <Egg art="eggHeight" p={[8.985, 1.12, 4.75]} rot={[0, -HALF, 0]} glow={0.1} />
      <Egg art="eggPlant" p={[1.47, 0.96, -2.132]} rot={[0, 0, 0.06]} />
      <Egg art="eggTrophy" p={[-2.6, 1.945, 7.898]} rot={[0, Math.PI, 0]} glow={0.15} />
      <Egg art="eggHotpot" p={[4.55, 1.05, 1.766]} rot={[0, 0, -0.04]} />
      <Egg art="eggBooked" p={[7.39, 1.33, 2.25]} rot={[0, -HALF, 0]} />
      <Egg art="eggMahjong" p={[3.75, 0.113, -1.22]} rot={[-HALF, 0, 0.3]} />
      <Egg art="eggBadge" p={[7.385, 1.45, 2.82]} rot={[0, -HALF, 0.05]} />
    </group>
  )
}
