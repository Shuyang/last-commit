import { B23Stairwell } from './StairwellFable.jsx'
import { MyrtlePlaque, PLANT_SIGN } from './TreePlaquesFable.jsx'
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js'
import { pineSurfaceMesh } from './TreesFable.jsx'
import { DinoBase } from './DinoBaseFable.jsx'
import { PlazaScreen } from './PlazaScreenFable.jsx'
import { Fox, FoxPatrol } from './FoxFable.jsx'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { APS, GATE, LAMPS, RV, SOLAR_PATH } from './layout.js'
import { textTexture } from './textures.js'
import { useGame } from '../game/store.js'
import { ParkBench } from './GardenFable.jsx'
import { useArt } from './PosterArt.jsx'
import { OLD_ART } from './PosterArt.jsx'
import { RoofSolar } from './RVSolarFable.jsx'
import { PINE_CARVED } from './vegetation.js'
import { heightAt } from './terrain.js'
import { DINO } from './layout.js'
import { FallenLampBody, GateFable } from './StreetPropsFable.jsx'

// World pieces the story needs: the south gate and its shuttle, AP boxes on the lamp
// posts, the RV roof cable, the B21 plant guide sign, the B23 vent.
const metal = new THREE.MeshStandardMaterial({ color: '#6c6a63', roughness: 0.6, metalness: 0.5 })
const paint = new THREE.MeshStandardMaterial({ color: '#d8d2c2', roughness: 0.8 })

function B({ p, s, c, m, rot, e, ei = 2 }) {
  return (
    <mesh position={p} rotation={rot} castShadow receiveShadow material={m}>
      <boxGeometry args={s} />
      {!m && <meshStandardMaterial color={c} emissive={e || '#000'} emissiveIntensity={e ? ei : 0} roughness={0.8} />}
    </mesh>
  )
}

function Paper({ p, s, rot, lines, opts, art }) {
  // `art` names a poster-style drawing (posterTextures.js) that replaces the plain text
  const drawn = useArt(art)
  const plain = useMemo(() => (drawn ? null : textTexture(lines, opts)), [drawn])
  const tex = drawn || plain
  return (
    <mesh position={p} rotation={rot}>
      <planeGeometry args={s} />
      <meshStandardMaterial map={tex} roughness={0.95} />
    </mesh>
  )
}

// Orange spray paint: "RV" and an arrow pointing west, with a few drips.
function Graffiti({ p }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 256
    const g = c.getContext('2d')
    const spray = (w, a) => {
      g.lineCap = 'round'
      g.lineJoin = 'round'
      g.strokeStyle = `rgba(232,110,40,${a})`
      g.lineWidth = w
      g.shadowColor = 'rgba(232,110,40,0.8)'
      g.shadowBlur = w * 0.8
    }
    const paint = (draw) => {
      spray(30, 0.25)
      draw()
      spray(18, 0.9)
      draw()
    }
    // arrow pointing left (west, towards the old lot)
    paint(() => {
      g.beginPath()
      g.moveTo(470, 168)
      g.lineTo(80, 176)
      g.moveTo(150, 116)
      g.lineTo(78, 176)
      g.lineTo(148, 232)
      g.stroke()
    })
    // "RV"
    g.font = 'bold 110px "Arial Black", Impact, sans-serif'
    g.shadowBlur = 10
    g.shadowColor = 'rgba(232,110,40,0.9)'
    g.fillStyle = 'rgba(236,116,44,0.95)'
    g.save()
    g.translate(210, 120)
    g.rotate(-0.06)
    g.fillText('RV', 0, 0)
    g.restore()
    // drips
    g.shadowBlur = 2
    for (const [x, y, l] of [[230, 122, 34], [300, 116, 22], [400, 178, 30], [120, 186, 18]]) {
      g.fillStyle = 'rgba(232,110,40,0.85)'
      g.fillRect(x, y, 4, l)
      g.beginPath()
      g.arc(x + 2, y + l, 3.5, 0, Math.PI * 2)
      g.fill()
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  return (
    <mesh position={p}>
      <planeGeometry args={[1.7, 0.85]} />
      <meshStandardMaterial map={tex} transparent roughness={0.9} polygonOffset polygonOffsetFactor={-1} />
    </mesh>
  )
}

function Gate() {
  const { x, z } = GATE
  return (
    <group position={[x, 0, z]}>
      {!OLD_ART && <GateFable />}
      {OLD_ART && (
        <>
      {/* fence on both sides of the walk */}
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <B p={[sx * 9, 1.1, 0]} s={[13, 0.06, 0.06]} m={metal} />
          <B p={[sx * 9, 0.4, 0]} s={[13, 0.06, 0.06]} m={metal} />
          {Array.from({ length: 7 }, (_, i) => (
            <B key={i} p={[sx * (3 + i * 2), 0.65, 0]} s={[0.08, 1.3, 0.08]} m={metal} />
          ))}
        </group>
      ))}
      {/* turnstiles, all arms up: no power */}
      {[-1.6, 0, 1.6].map((tx) => (
        <group key={tx} position={[tx, 0, 0]}>
          <B p={[0, 0.5, 0]} s={[0.3, 1.0, 0.9]} m={paint} />
          <B p={[0.4, 1.3, 0]} s={[0.05, 0.6, 0.05]} m={metal} rot={[0, 0, -0.2]} />
        </group>
      ))}
        </>
      )}
      {/* guard booth */}
      <group position={[4.4, 0, 0.6]}>
        {OLD_ART && <B p={[0, 1.25, 0]} s={[2.2, 2.5, 2.2]} c="#d9d3c4" />}
        {OLD_ART && <B p={[0, 2.6, 0]} s={[2.6, 0.18, 2.6]} c="#8d8a80" />}
        {OLD_ART && <B p={[-1.11, 1.55, 0]} s={[0.02, 0.9, 1.6]} c="#3a4a52" />}
        <Paper p={[-1.125, 1.75, 0.45]} rot={[0, -Math.PI / 2, 0]} s={[0.3, 0.42]} art="boothNotice" lines={['VISITORS MUST BE ESCORTED', 'BY A BADGED EMPLOYEE']} opts={{ w: 256, h: 360, bg: '#efe6c6', fg: '#555', size: 30, align: 'center', pad: 120 }} />
        {/* service-window ledge: Ian left the note here */}
        {OLD_ART && <B p={[-1.25, 1.06, 0]} s={[0.32, 0.05, 1.7]} c="#9a958a" />}
        {OLD_ART && <B p={[-1.25, 0.95, -0.6]} s={[0.06, 0.18, 0.06]} c="#7d786e" />}
        {OLD_ART && <B p={[-1.25, 0.95, 0.6]} s={[0.06, 0.18, 0.06]} c="#7d786e" />}
        {/* spray-painted on the side facing the shuttle stop: the way to the RV */}
        <Graffiti p={[0, 1.25, 1.112]} />
      </group>
    </group>
  )
}

// The driverless shuttle that drops Yao Xu off in 1-1, then drives away.
function Shuttle() {
  const bus = useGame((s) => s.bus) // null | 'here' | 'leaving'
  const ref = useRef()
  const t = useRef(0)
  useFrame((_, dt) => {
    if (!ref.current) return
    if (bus === 'leaving') t.current += dt
    const k = t.current
    ref.current.position.set(-6 - k * k * 2.2, 0, GATE.z + 5)
  })
  if (!bus) return null
  return (
    <group ref={ref} rotation={[0, Math.PI / 2, 0]}>
      <B p={[0, 1.5, 0]} s={[2.4, 2.4, 6]} c="#eeeeea" />
      <B p={[0, 1.9, 0]} s={[2.42, 0.8, 5.6]} c="#2a3640" />
      <B p={[0, 0.35, 2]} s={[2.3, 0.6, 0.6]} c="#222" />
      <B p={[0, 0.35, -2]} s={[2.3, 0.6, 0.6]} c="#222" />
      <B p={[0, 2.8, 0]} s={[1, 0.2, 1]} c="#7fb0c8" e="#3fa0d8" ei={1} />
    </group>
  )
}

// Ch2 2-5a, 6/17 beat (user 12-09: the nest wasn't in the shot): the north AP's box hangs open and
// a nest spills out of it, three pale eggs in the cup. Only while store.nestShot is set.
const twig = new THREE.MeshStandardMaterial({ color: '#7a5a36', roughness: 1, flatShading: true })
const twig2 = new THREE.MeshStandardMaterial({ color: '#a07a48', roughness: 1, flatShading: true })
const egg = new THREE.MeshStandardMaterial({ color: '#cfe0dc', roughness: 0.6 })
function ApNest() {
  return (
    <group position={[0.14, 3.36, 0]} scale={1.4}>
      {/* the box's front cover, swung open on its hinge */}
      <B p={[0.11, -0.16, 0.1]} rot={[0, 1.2, 0]} s={[0.012, 0.28, 0.16]} c="#e4e0d4" />
      <mesh material={twig} position={[0.02, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.12, 0.055, 5, 9]} /></mesh>
      <mesh material={twig2} position={[0.02, 0.06, 0]} rotation={[Math.PI / 2, 0, 0.6]}><torusGeometry args={[0.135, 0.03, 4, 8]} /></mesh>
      <mesh material={twig} position={[0.02, -0.01, 0]}><cylinderGeometry args={[0.1, 0.07, 0.05, 8]} /></mesh>
      {/* stray straws hanging down the front */}
      <B p={[0.15, -0.08, 0.03]} rot={[0.2, 0, 0.4]} s={[0.01, 0.16, 0.01]} c="#a07a48" />
      <B p={[0.13, -0.1, -0.05]} rot={[-0.3, 0, -0.3]} s={[0.01, 0.2, 0.01]} c="#7a5a36" />
      {[[0.0, 0.035, 0.03], [0.05, 0.035, -0.03], [-0.03, 0.035, -0.035]].map((p, i) => (
        <mesh key={i} material={egg} position={p} scale={[1, 1.3, 1]}><sphereGeometry args={[0.025, 8, 6]} /></mesh>
      ))}
    </group>
  )
}

function ApBoxes() {
  const aps = useGame((s) => s.aps)
  const nest = useGame((s) => !!s.nestShot)
  const opened = useGame((s) => !!s.flags.ap22Opened)
  return (
    <>
      {APS.map((ap) => {
        const lamp = LAMPS.find((l) => Math.hypot(l.x - ap.x, l.z - ap.z) < 0.5)
        const st = aps[ap.id]
        const col = st === 'on' ? '#3f6' : st === 'yellow' ? '#fc3' : '#311'
        return (
          <group key={ap.id} position={[ap.x, 0, ap.z]} rotation={lamp ? [lamp.tilt * 0.4, 0, lamp.tilt] : undefined}>
            {!lamp && <B p={[0, 1.8, 0]} s={[0.12, 3.6, 0.12]} m={metal} />}
            <B p={[0.12, 3.2, 0]} s={[0.16, 0.28, 0.1]} c="#e4e0d4" />
            <B p={[0.205, 3.28, 0]} s={[0.02, 0.06, 0.06]} c={col} e={st && st !== 'off' ? col : null} ei={4} />
            {/* fuse box at hand height, with a status light band you can see from any side
                (playtest: nothing visibly changed when the fuse went in) */}
            <B p={[0.1, 1.2, 0]} s={[0.14, 0.3, 0.2]} c="#8b8f86" />
            <B p={[0.1, 1.31, 0]} s={[0.15, 0.025, 0.21]} c={st && st !== 'off' ? col : '#2a2a26'} e={st && st !== 'off' ? col : null} ei={4} />
            {/* ch2 2-2: once opened, the B22 box stands open. Inside, a dried snail, a white streak
                across its shell (the same streak as on Latency's photo on the pet board) */}
            {opened && ap.id === 'b22' && (
              <group>
                <B p={[0.172, 1.2, 0]} s={[0.006, 0.26, 0.17]} c="#1f2422" />
                <B p={[0.21, 1.2, 0.135]} rot={[0, -1.2, 0]} s={[0.012, 0.29, 0.19]} c="#8b8f86" />
                <mesh position={[0.183, 1.105, -0.03]} scale={[0.5, 1, 1]}><sphereGeometry args={[0.024, 8, 6]} /><meshStandardMaterial color="#a87a48" roughness={0.9} /></mesh>
                <B p={[0.196, 1.108, -0.03]} rot={[0.5, 0, 0]} s={[0.004, 0.04, 0.008]} c="#f6f1e4" />
                <B p={[0.18, 1.2, 0.02]} s={[0.012, 0.07, 0.02]} c="#2a2622" />
              </group>
            )}
            {nest && ap.id === 'north' && <ApNest />}
          </group>
        )
      })}
    </>
  )
}

// A lamp post that fell over long ago, lying across the paved B22 path (easy to spot,
// no grass on it): the fuse donor in chapter 2. Its fuse box is painted safety yellow.
export const FALLEN_LAMP = { x: 13.2, z: -7.6, rot: 0.5 }
function FallenLamp() {
  return (
    <group position={[FALLEN_LAMP.x, 0.12, FALLEN_LAMP.z]} rotation={[0, FALLEN_LAMP.rot, 0]}>
      {!OLD_ART && <FallenLampBody />}
      {OLD_ART && (
        <>
          <B p={[0, 0.1, 2.2]} s={[0.14, 0.14, 4.4]} m={metal} />
          <B p={[0, 0.18, 4.45]} s={[0.5, 0.15, 0.5]} m={metal} />
          <B p={[0, 0.1, 4.45]} s={[0.4, 0.04, 0.4]} c="#e8dcc0" />
          <B p={[0, 0.12, -0.1]} s={[0.36, 0.22, 0.36]} c="#6e6a60" />
        </>
      )}
      <mesh position={[0.14, 0.24, 0.8]}>
        <boxGeometry args={[0.36, 0.22, 0.26]} />
        <meshStandardMaterial color="#f2c230" emissive="#f2a818" emissiveIntensity={0.35} roughness={0.7} />
      </mesh>
    </group>
  )
}

// On the RV roof: a dusty solar panel and the cable with a broken end.
function RoofCable() {
  const clean = useGame((s) => s.flags.panelClean)
  const fixed = useGame((s) => s.flags.cableFixed)
  return (
    <group position={[RV.x, 0, RV.z]} rotation={[0, RV.rot, 0]}>
      {/* dust and leaves on the panel */}
      {!clean && (
        <>
          <B p={[0, 3.6, -0.8]} s={[1.5, 0.015, 1.9]} c="#a79a83" />
          <B p={[0.3, 3.62, -0.5]} s={[0.15, 0.01, 0.1]} c="#8a6a2a" rot={[0, 0.6, 0]} />
          <B p={[-0.4, 3.62, -1.2]} s={[0.12, 0.01, 0.1]} c="#7a5a22" rot={[0, 1.6, 0]} />
        </>
      )}
      {/* cable from the panel to the junction near the front */}
      <B p={[0.6, 3.5, 0.6]} s={[0.03, 0.03, 1.6]} c="#222" />
      <B p={[0.6, 3.5, 1.9]} s={[0.03, 0.03, fixed ? 0.9 : 0.4]} c="#222" />
      {fixed && <B p={[0.6, 3.5, 1.5]} s={[0.06, 0.06, 0.16]} c="#2a3a6a" />}
      <B p={[0.6, 3.52, 2.45]} s={[0.15, 0.08, 0.15]} c="#555" />
    </group>
  )
}

// Charging light on the RV, visible through the window at night.
// Night beacons: the RV's porch lamp and a trail of solar garden lights from the
// plaza to the old lot, so the way home can be found after dark.
let glowTex = null
function glowTexture() {
  if (glowTex) return glowTex
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.18, 'rgba(255,255,255,0.55)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  glowTex = new THREE.CanvasTexture(c)
  return glowTex
}

function Glow({ p, color, size, opacity = 1 }) {
  return (
    <sprite position={p} scale={[size, size, 1]}>
      <spriteMaterial map={glowTexture()} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
    </sprite>
  )
}

const bulbOn = new THREE.MeshBasicMaterial({ color: '#ffd9a0', toneMapped: false })
const bulbOff = new THREE.MeshStandardMaterial({ color: '#6a655c', roughness: 0.4 })
const solarOn = new THREE.MeshBasicMaterial({ color: '#cfe8ff', toneMapped: false })

function RvGlow() {
  const charging = useGame((s) => s.charging)
  const time = useGame((s) => s.time)
  const dark = time === 'night' || time === 'dusk' || time === 'blue' || time === 'sunset'
  // porch lamp by the door, on the solar battery
  const lamp = [RV.x + 1.5, 2.35, RV.z - 0.9]
  return (
    <group>
      <mesh position={lamp} material={dark ? bulbOn : bulbOff}>
        <sphereGeometry args={[0.09, 10, 8]} />
      </mesh>
      <B p={[RV.x + 1.44, 2.48, RV.z - 0.9]} s={[0.16, 0.05, 0.16]} m={metal} />
      {dark && (
        <>
          <pointLight position={[lamp[0] + 0.4, lamp[1], lamp[2]]} color="#ffb060" intensity={time === 'night' ? 6 : 3} distance={11} decay={1.6} />
          <Glow p={lamp} color="#ffb565" size={time === 'night' ? 2.6 : 1.6} />
        </>
      )}
      {charging && time === 'night' && <pointLight position={[RV.x, 1.6, RV.z]} color="#ff9a3a" intensity={2} distance={6} />}
    </group>
  )
}

function SolarLights() {
  const time = useGame((s) => s.time)
  const dark = time === 'night' || time === 'dusk' || time === 'blue' || time === 'sunset'
  return (
    <group>
      {SOLAR_PATH.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <B p={[0, 0.25, 0]} s={[0.07, 0.5, 0.07]} m={metal} />
          <mesh position={[0, 0.54, 0]} material={dark ? solarOn : bulbOff}>
            <cylinderGeometry args={[0.07, 0.09, 0.08, 8]} />
          </mesh>
          {dark && <Glow p={[0, 0.56, 0]} color="#bfe0ff" size={time === 'night' ? 1.2 : 0.95} opacity={0.95} />}
        </group>
      ))}
    </group>
  )
}

// "Campus Tree Walk · Stop 1": a small plaque on a stake by the fountain, under fallen
// leaves until chapter 4 (TreePlaquesFable.jsx; a tall ivy-covered board until 12-06).
export { PLANT_SIGN }
function PlantSign() {
  const cleared = useGame((s) => s.flags.vinesCleared)
  const drawn = useArt('plantSign')
  const plain = useMemo(
    () => textTexture(['CAMPUS TREE WALK · STOP 1', '', 'Crape Myrtle', 'Lagerstroemia indica', 'Blooms all summer,', 'up to a hundred days.'], { w: 512, h: 512, bg: '#2f4a3a', fg: '#e8e2cc', size: 30 }),
    [],
  )
  if (!OLD_ART) return <MyrtlePlaque cleared={cleared} />
  return (
    <group position={[PLANT_SIGN.x, 0, PLANT_SIGN.z]} rotation={[0, PLANT_SIGN.yaw, 0]}>
      <B p={[0, 0.5, 0]} s={[0.08, 1, 0.08]} m={metal} />
      <mesh position={[0, 1.15, 0.05]}>
        <planeGeometry args={[0.8, 0.8]} />
        <meshStandardMaterial map={drawn || plain} roughness={0.9} />
      </mesh>
      {!cleared && <B p={[0, 0.95, 0.09]} s={[0.86, 0.45, 0.06]} c="#4f6b36" />}
    </group>
  )
}

// B23 north side: a basement window well at the foot of the wall, dark glass, and behind it
// a green light that never goes off (playtest: the old LED faced into the wall, nobody saw it).
function Vent() {
  const led = useRef()
  useFrame(({ clock }) => {
    const on = Math.sin(clock.elapsedTime * 2.2) > 0.2
    // a small pilot light, not a beacon (Shuyang 12-14: it drew the eye before the crack did):
    // you find it once the crack has led you down to the well
    if (led.current) led.current.material.emissiveIntensity = on ? 3 : 1
  })
  return (
    <group position={[12, 0, -49]}>
      {/* concrete well and sill */}
      <B p={[0, 0.06, -0.35]} s={[1.6, 0.12, 0.7]} c="#8a8a80" />
      <B p={[0, 0.95, -0.06]} s={[1.5, 0.08, 0.14]} c="#9a9a90" />
      {/* dark glass with a louvred grille */}
      <mesh position={[0, 0.55, -0.03]}>
        <planeGeometry args={[1.3, 0.72]} />
        <meshStandardMaterial color="#0c1210" roughness={0.15} metalness={0.4} side={THREE.DoubleSide} />
      </mesh>
      {[0.28, 0.42, 0.56, 0.7, 0.84].map((y) => (
        <B key={y} p={[0, y, -0.07]} s={[1.32, 0.025, 0.04]} m={metal} />
      ))}
      {/* the green light inside, seen between the slats */}
      <mesh ref={led} position={[0.35, 0.49, -0.045]}>
        <sphereGeometry args={[0.022, 10, 8]} />
        <meshStandardMaterial color="#3f6" emissive="#3f6" emissiveIntensity={5} toneMapped={false} />
      </mesh>
    </group>
  )
}

// B23 north wall: a crack running down from a 2F window sill (2-6 "记录外墙裂缝"), the first thing to
// catch the eye on this side (Shuyang 12-14): a wide fissure with pale spalled edges across the band
// under the 2F windows, on through a ground-floor pane (white fractures in the dark glass), and
// down the plinth to end beside the basement window well. Rubble lies where the pieces fell.
function crackTexture(w, h, seed0, glass = false) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  let seed = seed0
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const pts = []
  const n = 22
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const end = i === 0 || i === n ? 0 : 1 // both ends land exactly, so the three pieces join up
    pts.push([w * (0.88 - 0.76 * t) + (rnd() - 0.5) * w * 0.1 * end, h * t + (rnd() - 0.5) * h * 0.04 * end])
  }
  const stroke = (lw, col, list = pts) => {
    g.strokeStyle = col
    g.lineWidth = lw
    g.lineJoin = 'miter'
    g.beginPath()
    list.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)))
    g.stroke()
  }
  const branch = (k, dir, len) => {
    const [bx, by] = pts[k]
    return [[bx, by], [bx + dir * w * 0.1 * len, by + h * 0.07 * len], [bx + dir * w * 0.13 * len, by + h * 0.17 * len], [bx + dir * w * 0.22 * len, by + h * 0.22 * len]]
  }
  if (glass) {
    // a broken pane: bright fracture lines, a fan of them from the worst point
    stroke(14, 'rgba(210,225,220,0.35)')
    stroke(5.5, 'rgba(240,248,244,0.95)')
    for (const [k, dir, len] of [[4, -1, 1.6], [9, 1, 1.3], [12, -1, 2.2], [12, 1, 1.0], [17, 1, 1.5], [7, -1, 0.8]]) stroke(3, 'rgba(235,245,240,0.8)', branch(k, dir, len))
    const [hx, hy] = pts[12]
    g.fillStyle = 'rgba(4,6,6,0.95)'
    g.beginPath(); g.moveTo(hx - 16, hy - 20); g.lineTo(hx + 14, hy - 8); g.lineTo(hx + 8, hy + 22); g.lineTo(hx - 18, hy + 10); g.closePath(); g.fill()
  } else {
    stroke(100, 'rgba(60,50,38,0.16)') // damp stain along it
    stroke(52, 'rgba(232,226,210,0.7)') // spalled edge: fresh pale concrete where the face broke away
    stroke(28, 'rgba(22,19,16,0.95)')
    stroke(14, 'rgba(0,0,0,1)')
    for (const [k, dir, len] of [[5, -1, 1.2], [10, 1, 1], [15, -1, 1.4], [18, 1, 0.8]]) {
      const b = branch(k, dir, len)
      stroke(22, 'rgba(232,226,210,0.6)', b)
      stroke(10, 'rgba(12,10,8,0.95)', b)
    }
    // chips gone from the face beside it
    for (const k of [3, 8, 13, 19]) {
      const [bx, by] = pts[k]
      const r = w * (0.02 + rnd() * 0.02)
      g.fillStyle = 'rgba(232,226,210,0.7)'
      g.beginPath(); g.moveTo(bx - r * 1.6, by - r); g.lineTo(bx + r * 1.3, by - r * 0.6); g.lineTo(bx + r, by + r * 1.2); g.lineTo(bx - r * 1.2, by + r * 0.8); g.closePath(); g.fill()
      g.fillStyle = 'rgba(18,15,12,0.95)'
      g.beginPath(); g.moveTo(bx - r, by - r * 0.5); g.lineTo(bx + r * 0.8, by - r * 0.3); g.lineTo(bx + r * 0.5, by + r * 0.7); g.lineTo(bx - r * 0.7, by + r * 0.4); g.closePath(); g.fill()
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
// The pane under the crack (Shuyang 12-14: glass does not crack in a zigzag, it would have fallen
// out): a stress fracture, the way a pane goes when its frame is racked. A few long, smooth lines
// run from the point on the head of the frame where the wall crack lands out to the pane's edges,
// and one small shard is gone at that point. u, v from the pane's top left as seen from outside.
function paneCrackTexture() {
  const w = 512
  const h = 436
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  const o = [0.64 * w, 0]
  const run = (cx, cy, ex, ey, lw, a) => {
    g.strokeStyle = `rgba(236,246,242,${a})`
    g.lineWidth = lw
    g.lineCap = 'round'
    g.beginPath(); g.moveTo(o[0], o[1]); g.quadraticCurveTo(cx * w, cy * h, ex * w, ey * h); g.stroke()
  }
  for (const [cx, cy, ex, ey] of [[0.6, 0.55, 0.53, 1], [0.8, 0.2, 1, 0.42], [0.42, 0.14, 0, 0.3]]) {
    run(cx, cy, ex, ey, 5, 0.22)
    run(cx, cy, ex, ey, 1.8, 0.95)
  }
  run(0.7, 0.3, 0.74, 0.62, 1.4, 0.8) // one that stopped short
  g.fillStyle = 'rgba(3,5,5,0.96)'
  g.beginPath(); g.moveTo(o[0] - 26, 0); g.lineTo(o[0] + 30, 0); g.lineTo(o[0] + 6, 44); g.closePath(); g.fill()
  g.strokeStyle = 'rgba(236,246,242,0.9)'; g.lineWidth = 1.6
  g.beginPath(); g.moveTo(o[0] - 26, 0); g.lineTo(o[0] + 6, 44); g.lineTo(o[0] + 30, 0); g.stroke()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
const CRACK_X = 11.79 // the wall crack lands on the window head at world x 12.1; the pane under it is centred on 12.375
function Crack() {
  const wall = useMemo(() => crackTexture(1280, 400, 11), [])
  const foot = useMemo(() => crackTexture(384, 440, 29), [])
  const pane = useMemo(() => paneCrackTexture(), [])
  return (
    <group position={[CRACK_X, 0, -49.08]} rotation={[0, Math.PI, 0]}>
      {/* a long one (Shuyang 12-14): three metres along the band, from a 2F sill down to the window head */}
      <mesh position={[-0.31 + 0.38 * 3.6, 3.4, 0]}>
        <planeGeometry args={[3.6, 1.14]} />
        <meshStandardMaterial map={wall} transparent depthWrite={false} roughness={1} emissive="#fff" emissiveMap={wall} emissiveIntensity={0.12} polygonOffset polygonOffsetFactor={-4} />
      </mesh>
      <mesh position={[CRACK_X - 12.375, 1.9, 0.055]}>
        <planeGeometry args={[2.0, 1.7]} />
        <meshStandardMaterial map={pane} transparent depthWrite={false} roughness={0.4} emissive="#fff" emissiveMap={pane} emissiveIntensity={0.3} polygonOffset polygonOffsetFactor={-4} />
      </mesh>
      {/* ...and on below the sill, down the plinth beside the window well to the ground */}
      <mesh position={[0.865, 0.51, 0]} scale={[-1, 1, 1]}>
        <planeGeometry args={[0.855, 0.98]} />
        <meshStandardMaterial map={foot} transparent depthWrite={false} roughness={1} side={THREE.DoubleSide} emissive="#fff" emissiveMap={foot} emissiveIntensity={0.12} polygonOffset polygonOffsetFactor={-4} />
      </mesh>
      {/* what fell: lumps of the facing at the foot of the wall */}
      {[[0.7, 0.07, 0.3, 0.16, 0.4], [1.05, 0.05, 0.5, 0.1, 1.2], [0.5, 0.04, 0.9, 0.09, 2.1], [0.9, 0.035, 0.85, 0.07, 0.7], [-0.4, 0.16, 0.5, 0.06, 2.8]].map(([px, py, pz, r, ry], i) => (
        <mesh key={i} position={[px, py, pz]} rotation={[0.3, ry, 0.2]} scale={[1.5, 0.6, 1]} castShadow>
          <icosahedronGeometry args={[r, 0]} />
          <meshStandardMaterial color={i % 2 ? '#c9c4b4' : '#a8a498'} roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  )
}

// B23 east stairs: the basement door with a dead card reader and the old on-call sheet.
export const B23_STAIRS = { x: 19.1, z: -46 }
function BasementDoor() {
  const open = useGame((s) => !!s.flags.basementOpen && !!s.flags.badged)
  return (
    <group position={[B23_STAIRS.x, 0, B23_STAIRS.z]}>
      <B p={[0.06, 1.1, 0]} s={[0.1, 2.2, 1.1]} c={open ? '#3a3f42' : '#7f8784'} />
      <B p={[0.12, 1.3, -0.8]} s={[0.04, 0.16, 0.1]} c="#222" />
      <B p={[0.145, 1.36, -0.8]} s={[0.01, 0.04, 0.06]} c={open ? '#3f6' : '#111'} e={open ? '#3f6' : null} />
      <Paper p={[0.12, 1.55, 1.15]} rot={[0, Math.PI / 2, 0]} s={[0.42, 0.56]} art="oncall" lines={['HUMAN COMPATIBILITY ENGINEERING', 'HUMAN ESCALATION · 2035', '08/03 – 08/09  Kenji W. / Lan S.', '08/10 – 08/16  Olu A. / Asha R.', '08/17 – 08/23  Lan S. / Kenji W.', '08/24 – 08/30  Dimitri V. / Asha R.', '+ shadow: Yiming ☺']} opts={{ w: 320, h: 420, bg: '#e9dfbf', fg: '#444', size: 22 }} />
      <Paper p={[0.12, 2.0, 0]} rot={[0, Math.PI / 2, 0]} s={[0.8, 0.2]} art="basementSign" lines={['B23 · LEVEL B1 · SERVER ROOM · AUTHORIZED PERSONNEL ONLY']} opts={{ w: 512, h: 128, bg: '#c33', fg: '#fff', size: 34, align: 'center', pad: 40 }} />
    </group>
  )
}

function NorthBench() {
  return <ParkBench x={9.5} y={heightAt(9.5, -52)} z={-52} r={Math.PI} tilt={0.02} seed={5} />
}


// Ch5: the carved Canary pine on the south walk. A pale scar facing the path with the letters cut
// into it (playtest: "looks like every other pine, carving not visible").
function CarvedPine() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 384
    const g = c.getContext('2d')
    g.textAlign = 'center'
    // pale, freshly cut wood on dark bark (user 12-07: dark letters could not be read), with a dark edge under each stroke
    for (const [dx, col] of [[3, 'rgba(20,12,8,0.9)'], [-1, 'rgba(20,12,8,0.55)'], [0, 'rgba(244,228,188,1)']]) {
      g.fillStyle = col
      g.font = 'bold 46px Georgia, serif'
      g.fillText('KENJI + JULIAN', 256 + dx, 170 + dx)
      g.font = 'bold 44px Georgia, serif'
      g.fillText('THE 502s · 2019', 256 + dx, 250 + dx)
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  const geo = useMemo(() => {
    if (!PINE_CARVED) return null
    const { x, z } = PINE_CARVED
    const mesh = pineSurfaceMesh(PINE_CARVED)
    const towardWalk = new THREE.Vector3(-Math.sign(x), 0, 0)
    const origin = new THREE.Vector3(x, 1.45, z).addScaledVector(towardWalk, 3)
    const ray = new THREE.Raycaster(origin, towardWalk.clone().negate(), 0, 6)
    const hit = ray.intersectObject(mesh)[0]
    if (!hit) { mesh.geometry.dispose(); return null }
    const yaw = Math.atan2(towardWalk.x, towardWalk.z)
    const decal = new DecalGeometry(mesh, hit.point, new THREE.Euler(0, yaw, 0), new THREE.Vector3(0.72, 0.54, 0.28))
    mesh.geometry.dispose()
    return decal
  }, [])
  if (!geo) return null
  return (
    <mesh geometry={geo} renderOrder={2}>
      <meshStandardMaterial map={tex} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} roughness={1} emissive="#fff" emissiveMap={tex} emissiveIntensity={0.3} />
    </mesh>
  )
}

// The soil banked against the foot of the dinosaur plinth's back, over the oldest signatures,
// until it is scraped away in chapter 5 (DinoBaseFable.jsx). Old look: a mound that shows up in ch5.
function DigMound() {
  const dug = useGame((s) => !!s.flags.dinoDig)
  const show = useGame((s) => s.chapter === 5 && !s.flags.dinoDig)
  if (!OLD_ART) return <DinoBase dug={dug} />
  if (!show) return null
  return (
    <group position={[DINO.x + 3.15, 0, DINO.z + 0.6]}>
      <mesh position={[0, 0.02, 0]} scale={[0.7, 0.32, 1.5]}>
        <sphereGeometry args={[1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#6b4f33" roughness={1} />
      </mesh>
    </group>
  )
}

export function StoryProps() {
  return (
    <>
      <Gate />
      {/* the shuttle is heard (audio.js), not seen: Shuyang cut the model 12-06 */}
      <ApBoxes />
      <FallenLamp />
      {OLD_ART ? <RoofCable /> : <RoofSolar />}
      <RvGlow />
      <SolarLights />
      <PlantSign />
      <Vent />
      <Crack />
      <CarvedPine />
      <DigMound />
      {OLD_ART ? <BasementDoor /> : <B23Stairwell />}
      <NorthBench />
      {!OLD_ART && <PlazaScreen />}
      <StoryFox />
    </>
  )
}

// A fox the story places (store.fox = { pos: [x, z], yaw, pose, y?, path?, speed? }); story code also
// sets flags.foxScripted so the ambient one hides. Outdoors only.
function StoryFox() {
  const fox = useGame((s) => s.fox)
  const where = useGame((s) => s.where)
  if (!fox || where !== 'outside') return null
  if (fox.path) return <FoxPatrol path={fox.path} speed={fox.speed || 2.1} rest={fox.rest || [5, 11]} shy={fox.shy ?? 4.5} />
  const [x, z] = fox.pos
  return <Fox position={[x, heightAt(x, z) + (fox.y || 0), z]} yaw={fox.yaw || 0} pose={fox.pose || 'sit'} />
}
