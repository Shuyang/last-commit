import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { BENCHES, LAMPS, NOTE } from './layout.js'
import { ParkBench, PicnicTable as PicnicTableFable } from './GardenFable.jsx'
import { RVTrailer } from './RVFable.jsx'
import { Dino as DinoOld } from './Dino.jsx'
import { DinoFable } from './DinoFable.jsx'
import { BikeRackFable } from './BikesFable.jsx'
import { FountainFable } from './FountainFable.jsx'
import { useArt } from './PosterArt.jsx'
import { HistoricSign } from './HistoricSignFable.jsx'
import { CampusFoxes, FoxSign } from './FoxFable.jsx'
import { NameSpots, NameSpots2 } from './NameSpotsFable.jsx'
import { heightAt } from './terrain.js'
import { TreePlaques } from './TreePlaquesFable.jsx'
import { mulberry32 } from './random.js'
import { chainTexture, signTexture } from './textures.js'
import { Debris as DebrisFable, LampPosts } from './StreetPropsFable.jsx'

const metal = new THREE.MeshStandardMaterial({ color: '#4d4a45', roughness: 0.6, metalness: 0.7 })
const rust = new THREE.MeshStandardMaterial({ color: '#6e4a33', roughness: 0.9, metalness: 0.3 })
const wood = new THREE.MeshStandardMaterial({ color: '#6b5a45', roughness: 0.95 })
const stone = new THREE.MeshStandardMaterial({ color: '#a7a397', roughness: 0.95 })
const card = new THREE.MeshStandardMaterial({ color: '#9c7f58', roughness: 1 })
const rubber = new THREE.MeshStandardMaterial({ color: '#222', roughness: 0.9 })
const bikeFrame = new THREE.MeshStandardMaterial({ color: '#8a4b34', roughness: 0.7, metalness: 0.4 })
const binMat = new THREE.MeshStandardMaterial({ color: '#6f7d64', roughness: 0.85, metalness: 0.1 })
const binBand = new THREE.MeshStandardMaterial({ color: '#a7a69c', roughness: 0.6, metalness: 0.4 })
const binMouth = new THREE.MeshStandardMaterial({ color: '#1d1f1c', roughness: 1, side: THREE.DoubleSide })
const chainMat = new THREE.MeshStandardMaterial({
  map: chainTexture(), alphaTest: 0.5, side: THREE.DoubleSide, color: '#8c8a84', metalness: 0.5, roughness: 0.6,
})
// ?oldmodels brings back the first versions of the dinosaur and the bikes
const OLD_MODELS = typeof location !== 'undefined' && new URLSearchParams(location.search).has('oldmodels')
const Dino = OLD_MODELS ? DinoOld : DinoFable
const plastic = new THREE.MeshStandardMaterial({ color: '#2e2f31', roughness: 0.5 })

function Sign() {
  const tex = useMemo(signTexture, [])
  const moon = useArt('moonMacro')
  return (
    <group position={[0, 0, 14]}>
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow material={stone}>
        <boxGeometry args={[6.2, 1.8, 0.9]} />
      </mesh>
      <mesh position={[0, 1.0, 0.46]} rotation={[0, 0, 0]}>
        <planeGeometry args={[4.6, 1.72]} />
        <meshStandardMaterial map={tex} roughness={0.85} />
      </mesh>
      {/* the back still carries the previous tenant: Moon Macrosystems (art 'moonMacro') */}
      <mesh position={[0, 1.0, -0.46]} rotation={[0, Math.PI, 0]} material={moon ? undefined : stone}>
        <planeGeometry args={[5.6, 1.5]} />
        {moon && <meshStandardMaterial map={moon} roughness={0.9} />}
      </mesh>
    </group>
  )
}

// The 'o' that fell off the sign. A flat cut-out letter in the sign's own typeface and colour (same
// height as the 'o's still up there), lying where it slid to: tipped back against a stone at the
// edge of the walk, face to the path, its two mounting studs and a ring of moss still on it.
const O_GEO = (() => {
  const sh = new THREE.Shape()
  sh.absellipse(0, 0, 0.2, 0.215, 0, Math.PI * 2, false, 0)
  const hole = new THREE.Path()
  hole.absellipse(0, 0, 0.108, 0.128, 0, Math.PI * 2, true, 0)
  sh.holes.push(hole)
  return new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 28 })
})()
const O_MATS = [
  new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.7, metalness: 0.2 }),
  new THREE.MeshStandardMaterial({ color: '#8d8a82', roughness: 0.5, metalness: 0.6 }),
]
function FallenO() {
  const y = heightAt(2.4, 16.2)
  return (
    <group position={[2.4, y + 0.1, 16.2]} rotation={[0, -0.35, 0]} scale={1.25}>
      {/* the stone it leans on */}
      <mesh position={[0.02, 0.06, -0.2]} rotation={[0.2, 0.6, 0.1]} scale={[0.26, 0.2, 0.17]} castShadow receiveShadow material={stone}>
        <icosahedronGeometry args={[1, 0]} />
      </mesh>
      <group position={[0, 0.2, -0.02]} rotation={[-0.5, 0, 0.14]}>
        <mesh geometry={O_GEO} material={O_MATS} castShadow receiveShadow />
        {/* studs on the back */}
        {[0.165, -0.165].map((sy) => (
          <mesh key={sy} position={[0, sy, -0.03]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.07, 6]} />
            <meshStandardMaterial color="#7a5a3a" roughness={0.8} metalness={0.4} />
          </mesh>
        ))}
        {/* moss on the lower curve, a rust run under the top stud */}
        {[[-0.13, -0.12, 0.05], [-0.04, -0.175, 0.045], [0.07, -0.165, 0.05], [0.15, -0.09, 0.04]].map(([mx, my, r], i) => (
          <mesh key={i} position={[mx, my, 0.05]} scale={[r, r * 0.8, 0.018]}>
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={i % 2 ? '#6c7a3a' : '#586a30'} roughness={1} flatShading />
          </mesh>
        ))}
        <mesh position={[0.012, 0.15, 0.0515]}>
          <planeGeometry args={[0.022, 0.07]} />
          <meshStandardMaterial color="#7a4a26" roughness={1} />
        </mesh>
      </group>
    </group>
  )
}

export function Fountain() {
  return (
    <group>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow material={stone}>
        <cylinderGeometry args={[2.6, 2.7, 0.7, 24, 1, true]} />
      </mesh>
      {/* stagnant water, green */}
      <mesh position={[0, 0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.55, 24]} />
        <meshStandardMaterial color="#3d4a2a" roughness={0.2} metalness={0.2} />
      </mesh>
      {/* the centre pillar cracked and fell; a crape myrtle grows where it stood */}
      <mesh position={[-1.3, 0.55, 0.9]} rotation={[0.2, 0.3, 1.45]} castShadow material={stone}>
        <cylinderGeometry args={[0.35, 0.5, 2, 10]} />
      </mesh>
      <mesh position={[1.4, 0.45, -0.9]} rotation={[0.9, 0, 0.4]} castShadow material={stone}>
        <cylinderGeometry args={[1.1, 0.4, 0.3, 14]} />
      </mesh>
    </group>
  )
}

function Bench({ x, z, r }) {
  return (
    <group position={[x, 0, z]} rotation={[0, r, 0]}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow material={wood}>
        <boxGeometry args={[1.9, 0.08, 0.5]} />
      </mesh>
      <mesh position={[0, 0.8, -0.24]} rotation={[0.15, 0, 0]} castShadow material={wood}>
        <boxGeometry args={[1.9, 0.4, 0.05]} />
      </mesh>
      {[-0.8, 0.8].map((dx) => (
        <mesh key={dx} position={[dx, 0.22, 0]} castShadow material={rust}>
          <boxGeometry args={[0.06, 0.45, 0.45]} />
        </mesh>
      ))}
    </group>
  )
}

function Lamp({ x, z, tilt }) {
  return (
    <group position={[x, 0, z]} rotation={[tilt * 0.4, 0, tilt]}>
      <mesh position={[0, 2.2, 0]} castShadow material={metal}>
        <cylinderGeometry args={[0.06, 0.09, 4.4, 8]} />
      </mesh>
      <mesh position={[0, 4.45, 0]} castShadow material={metal}>
        <boxGeometry args={[0.5, 0.15, 0.5]} />
      </mesh>
      <mesh position={[0, 4.35, 0]}>
        <boxGeometry args={[0.4, 0.05, 0.4]} />
        <meshStandardMaterial color="#3a3a33" roughness={0.3} />
      </mesh>
    </group>
  )
}

// Things people left behind.
function Debris() {
  const items = useMemo(() => {
    const rnd = mulberry32(77)
    const out = []
    // cardboard moving boxes near B2 entrance
    for (let i = 0; i < 9; i++) {
      const s = 0.4 + rnd() * 0.3
      out.push({ mat: card, p: [11.5 + rnd() * 2.5, s / 2 + (i > 6 ? s : 0), -9 + rnd() * 4], r: [0, rnd() * 3, 0], s: [s * 1.3, s, s] })
    }
    // (12-09: the four knocked-over office chairs by B21 were bare prototype boxes, read as black
    // blocks on the paving; removed. The draws stay so the rest of the debris doesn't move.)
    for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) rnd()
    // monitors face-down in the grass
    for (let i = 0; i < 5; i++) {
      out.push({ mat: plastic, p: [-18 + rnd() * 6, 0.05, 6 + rnd() * 6], r: [0, rnd() * 3, 0], s: [0.6, 0.06, 0.4] })
    }
    // a server rack lying on its side by the north walk
    out.push({ mat: metal, p: [4.2, 0.35, -19], r: [0, 0.4, Math.PI / 2], s: [0.7, 2.0, 1.0] })
    return out
  }, [])
  return items.map((it, i) => (
    <mesh key={i} position={it.p} rotation={it.r} material={it.mat} castShadow receiveShadow>
      <boxGeometry args={it.s} />
    </mesh>
  ))
}

function Bike({ position, rotation, fallen }) {
  const c = fallen ? [Math.PI / 2 - 0.1, 0, 0] : [0, 0, 0]
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <group rotation={c} position={[0, fallen ? 0.08 : 0, 0]}>
        {[-0.5, 0.5].map((dz) => (
          <mesh key={dz} position={[0, 0.34, dz]} rotation={[0, Math.PI / 2, 0]} castShadow material={rubber}>
            <torusGeometry args={[0.32, 0.03, 6, 18]} />
          </mesh>
        ))}
        <mesh position={[0, 0.55, 0]} rotation={[Math.PI / 2 - 0.15, 0, 0]} castShadow material={bikeFrame}>
          <cylinderGeometry args={[0.025, 0.025, 1.0, 5]} />
        </mesh>
        <mesh position={[0, 0.5, -0.18]} rotation={[0.5, 0, 0]} castShadow material={bikeFrame}>
          <cylinderGeometry args={[0.025, 0.025, 0.55, 5]} />
        </mesh>
        <mesh position={[0, 0.82, -0.32]} castShadow material={rubber}>
          <boxGeometry args={[0.1, 0.05, 0.22]} />
        </mesh>
        <mesh position={[0, 0.9, 0.42]} rotation={[0, 0, Math.PI / 2]} castShadow material={bikeFrame}>
          <cylinderGeometry args={[0.02, 0.02, 0.5, 5]} />
        </mesh>
      </group>
    </group>
  )
}

export function BikeRack({ x, z, r }) {
  return (
    <group position={[x, 0, z]} rotation={[0, r, 0]}>
      {[-1.2, -0.4, 0.4, 1.2].map((dx) => (
        <mesh key={dx} position={[dx, 0.35, 0]} rotation={[0, Math.PI / 2, 0]} castShadow material={metal}>
          <torusGeometry args={[0.35, 0.025, 5, 12, Math.PI]} />
        </mesh>
      ))}
      <Bike position={[-1.2, 0, 0.1]} rotation={Math.PI / 2} />
      <Bike position={[0.4, 0, 0.15]} rotation={Math.PI / 2 + 0.15} />
      <Bike position={[1.9, 0, 1.2]} rotation={0.9} fallen />
    </group>
  )
}

function PicnicTable({ x, z, r }) {
  return (
    <group position={[x, 0, z]} rotation={[0, r, 0]}>
      <mesh position={[0, 0.75, 0]} castShadow receiveShadow material={wood}>
        <boxGeometry args={[2, 0.06, 0.8]} />
      </mesh>
      {[-0.65, 0.65].map((dz) => (
        <mesh key={dz} position={[0, 0.45, dz]} castShadow receiveShadow material={wood}>
          <boxGeometry args={[2, 0.05, 0.3]} />
        </mesh>
      ))}
      {[-0.8, 0.8].map((dx) => (
        <mesh key={dx} position={[dx, 0.37, 0]} castShadow material={wood}>
          <boxGeometry args={[0.08, 0.74, 1.5]} />
        </mesh>
      ))}
    </group>
  )
}

// A campus litter bin: slatted green body, steel rim, domed lid with a dark mouth (12-09: the
// bare cylinder read as a black post).
function Bin({ x, z, tipped }) {
  return (
    <group position={[x, tipped ? 0.3 : 0, z]} rotation={tipped ? [Math.PI / 2, 0, 0.6] : [0, 0, 0]}>
      <group position={[0, tipped ? -0.45 : 0, 0]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow material={binMat}>
          <cylinderGeometry args={[0.29, 0.26, 0.84, 14]} />
        </mesh>
        {[0.12, 0.72].map((y) => (
          <mesh key={y} position={[0, y, 0]} material={binBand}>
            <cylinderGeometry args={[0.295 - y * 0.03, 0.295 - y * 0.03, 0.05, 14]} />
          </mesh>
        ))}
        <mesh position={[0, 0.86, 0]} castShadow material={binBand}>
          <cylinderGeometry args={[0.31, 0.3, 0.05, 14]} />
        </mesh>
        <mesh position={[0, 0.88, 0]} scale={[1, 0.45, 1]} castShadow material={binMat}>
          <sphereGeometry args={[0.3, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <mesh position={[0, 0.93, 0.2]} rotation={[-0.5, 0, 0]} material={binMouth}>
          <planeGeometry args={[0.3, 0.12]} />
        </mesh>
      </group>
    </group>
  )
}

// A run of chain-link fence, partly down.
function Fence({ from, to, fallenFrom = 99 }) {
  const dx = to[0] - from[0]
  const dz = to[1] - from[1]
  const len = Math.hypot(dx, dz)
  const n = Math.round(len / 3)
  const ang = Math.atan2(dz, dx)
  return (
    <group position={[from[0], 0, from[1]]} rotation={[0, -ang, 0]}>
      {Array.from({ length: n }, (_, i) => {
        const down = i >= fallenFrom
        return (
          <group key={i} position={[i * 3 + 1.5, 0, 0]} rotation={down ? [1.35, 0, 0] : [0, 0, (i % 3) * 0.04]}>
            <mesh position={[-1.5, 1, 0]} castShadow material={metal}>
              <cylinderGeometry args={[0.04, 0.04, 2, 5]} />
            </mesh>
            <mesh position={[0, 1, 0]} material={chainMat}>
              <planeGeometry args={[3, 1.9]} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

export function Note({ highlighted }) {
  const glow = useRef()
  const art = useArt('benchNote')
  const [x, y, z] = NOTE.position
  useFrame(({ clock }) => {
    if (glow.current) glow.current.emissiveIntensity = highlighted ? 0.6 + Math.sin(clock.elapsedTime * 4) * 0.25 : 0.08
  })
  return (
    <group>
      <mesh position={NOTE.position} rotation={[-Math.PI / 2, 0, NOTE.rotationY]} castShadow>
        <planeGeometry args={[0.22, 0.3]} />
        <meshStandardMaterial ref={glow} color={art ? '#fff' : '#efe8d2'} map={art} emissive="#fff2c8" emissiveIntensity={0.08} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {/* the pebble holding it down */}
      <mesh position={[x + 0.04, y + 0.03, z - 0.06]} scale={[0.06, 0.035, 0.05]} castShadow material={stone}>
        <dodecahedronGeometry args={[1, 0]} />
      </mesh>
    </group>
  )
}

export function Props({ noteHighlighted }) {
  return (
    <group>
      <Sign />
      {!OLD_MODELS && <HistoricSign />}
      {!OLD_MODELS && <CampusFoxes />}
      {!OLD_MODELS && <FoxSign />}
      {!OLD_MODELS && <NameSpots />}
      {!OLD_MODELS && <NameSpots2 />}
      {!OLD_MODELS && <TreePlaques />}
      {OLD_MODELS ? <Fountain /> : <FountainFable />}
      {BENCHES.map((b, i) => (
        OLD_MODELS ? <Bench key={i} {...b} /> : <ParkBench key={i} {...b} y={heightAt(b.x, b.z)} w={1.9} tilt={0.15} seed={i + 1} />
      ))}
      {OLD_MODELS ? LAMPS.map((l, i) => <Lamp key={i} {...l} />) : <LampPosts />}
      {OLD_MODELS ? <Debris /> : <DebrisFable />}
      <FallenO />
      <RVTrailer />
      <Dino />
      {OLD_MODELS ? <BikeRack x={-15} z={9} r={0.2} /> : <BikeRackFable x={-15} z={9} r={0.2} />}
      {OLD_MODELS ? <BikeRack x={11.5} z={-2.5} r={Math.PI / 2} /> : <BikeRackFable x={11.5} z={-2.5} r={Math.PI / 2} />}
      {OLD_MODELS ? <PicnicTable x={8} z={22} r={0.3} /> : <PicnicTableFable x={8} z={22} r={0.3} seed={1} />}
      {OLD_MODELS ? <PicnicTable x={-9} z={18} r={-0.2} /> : <PicnicTableFable x={-9} z={18} r={-0.2} seed={2} />}
      {OLD_MODELS ? <PicnicTable x={9} z={29} r={1.2} /> : <PicnicTableFable x={9} z={29} r={1.2} seed={3} />}
      <Bin x={-2.8} z={10} />
      <Bin x={2.8} z={-10} tipped />
      <Bin x={-12} z={-1.2} />
      <Fence from={[-40, 40]} to={[-10, 46]} fallenFrom={5} />
      <Fence from={[38, -30]} to={[44, 10]} fallenFrom={9} />
      <Note highlighted={noteHighlighted} />
    </group>
  )
}
