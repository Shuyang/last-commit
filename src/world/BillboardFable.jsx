import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE } from '../palette.js'
import { SKY_NOW } from '../Atmosphere.jsx'
import { useGame } from '../game/store.js'
import { box, fuse, xform } from './fableGeo.js'
import { heightAt } from './terrain.js'

// The billboard over the west end of the shuttle road (user 12-17), seen from the south gate.
// It belongs to the world outside: a live screen, clean and always lit. "Clavija" (Spanish for a
// plug) stands in for the user's own real-life team, so this is a fond in-joke, never a dig: in
// this world it is the one company that still matters, and its sign is bigger than the compute
// campus behind it. Own mark, no real logo. Nobody can walk there (the map ends at x -70).
// v4 (user 12-17): "clavija" is a piton, the pin a climber drives into rock, so the mark is a piton
// laid flat like a pennant (a nod to the real product's flag, not a copy). The sign is of the outside
// world, so nothing holds it up: a thin slab of screen hangs over the road's west end on four lift
// rings (the DroneFable family), high enough for anything to drive under. It is turned to face the
// gate; layout.js inVista keeps trees out of the view.
// (user, later: farther and bigger, part of the future world in the background, not of the site.)
// The whole thing is built at half size and drawn at K, out past the first ridge, south of the road's line
// so that the compute campus still shows beside it.
export const BILLBOARD = { x: -180, z: 96, w: 56, h: 30.8, foot: 20 }
const K = 2
const YAW = Math.atan2(0 - BILLBOARD.x, 52 - BILLBOARD.z) // the screen (+z) faces the south gate

const SANS = '"Helvetica Neue", Arial, sans-serif'
const HAND = '"LC Hand Latin", "Marker Felt", "Comic Sans MS", cursive' // LC Hand Latin ships with the game (styles.css)
const MONO = 'Menlo, Consolas, "Courier New", monospace'
// the game's own poster colours: pine shade, cream, ochre, rust
const PINE = '#1d342e'
const PINE2 = '#24403a'
const PINE3 = '#2b4b42'
const CREAM = '#f2e6c8'
const OCHRE = '#e8b04a'
const RUST = '#d9683a'
const SAGE = '#a9c4a8'

// a piton seen from the side: a square head with its eye, a blade tapering to the point
function piton(g, x, y, s, col, hole) {
  g.fillStyle = col
  g.beginPath()
  g.moveTo(x, y - s * 0.42)
  g.lineTo(x + s * 0.95, y - s * 0.42)
  g.lineTo(x + s * 2.5, y - s * 0.07)
  g.lineTo(x + s * 2.5, y + s * 0.07)
  g.lineTo(x + s * 0.95, y + s * 0.42)
  g.lineTo(x, y + s * 0.42)
  g.closePath()
  g.fill()
  g.fillStyle = hole
  g.beginPath(); g.arc(x + s * 0.46, y, s * 0.2, 0, 6.3); g.fill()
}

function billboardTexture() {
  const W = 2048
  const H = 1126
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  const paint = () => {
  g.fillStyle = PINE
  g.fillRect(0, 0, W, H)
  // a quiet sunburst in two near tones of the ground colour, and a small poster sun
  const cx = 1860
  const cy = 1020
  for (let i = 0; i < 32; i++) {
    const a0 = (i / 32) * Math.PI * 2
    const a1 = ((i + 1) / 32) * Math.PI * 2
    g.fillStyle = i % 2 ? PINE2 : PINE3
    g.beginPath()
    g.moveTo(cx, cy)
    g.lineTo(cx + Math.cos(a0) * 2800, cy + Math.sin(a0) * 2800)
    g.lineTo(cx + Math.cos(a1) * 2800, cy + Math.sin(a1) * 2800)
    g.closePath()
    g.fill()
  }
  for (const [r, col] of [[128, RUST], [106, OCHRE], [84, CREAM]]) {
    g.fillStyle = col
    g.beginPath(); g.arc(cx, cy, r, 0, 6.3); g.fill()
  }
  g.textBaseline = 'alphabetic'
  // brand: the piton and a plain wordmark
  piton(g, 100, 152, 76, OCHRE, PINE)
  g.fillStyle = CREAM
  g.font = `800 128px ${SANS}`
  g.fillText('clavija', 318, 196)
  // the loudest word on the board, fitted to its width
  let size = 300
  g.font = `800 ${size}px ${SANS}`
  size = Math.floor((size * 1856) / g.measureText('Personalization').width)
  g.font = `800 ${size}px ${SANS}`
  g.fillStyle = OCHRE
  g.fillText('Personalization', 92, 748)
  g.fillRect(100, 798, 1848, 10)
  // sub line and the tagline (user's words, 12-17)
  g.fillStyle = CREAM
  g.font = `600 70px ${SANS}`
  g.fillText('Built by humans. Trusted by 40 billion agents.', 100, 912)
  g.fillStyle = SAGE
  g.font = `600 62px ${SANS}`
  g.fillText('Still personalizing (for agents) since 2026.', 100, 1030)
  // two tags sprayed straight on the screen, top right, side by side (user 12-17). Somebody climbed
  // up there. The game's own handwriting face, so it looks the same on every machine.
  const spray = (lines, x, y, size, col, edge, rot, lead = 1.02) => {
    g.save()
    g.translate(x, y)
    g.rotate(rot)
    g.font = `400 ${size}px ${HAND}`
    g.textBaseline = 'alphabetic'
    g.lineJoin = 'round'
    g.lineCap = 'round'
    lines.forEach((l, i) => {
      const yy = i * size * lead
      const xx = (i % 2) * size * 0.12
      g.globalAlpha = 0.22
      g.strokeStyle = col
      g.lineWidth = size * 0.42
      g.strokeText(l, xx, yy) // the mist round a spray line
      g.globalAlpha = 1
      g.strokeStyle = edge
      g.lineWidth = size * 0.2
      g.strokeText(l, xx, yy)
      g.strokeStyle = col
      g.lineWidth = size * 0.07
      g.strokeText(l, xx, yy) // fattens the pen face into a can stroke
      g.fillStyle = col
      g.fillText(l, xx, yy)
    })
    g.restore()
  }
  const drip = (x, y, len, wd, col) => {
    g.strokeStyle = col
    g.lineWidth = wd
    g.lineCap = 'round'
    g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + len); g.stroke()
  }
  const PINK = '#f3b6c4'
  const LIME = '#a8d4dc'
  const INK = '#0e1a17'
  const KX = 800
  const KY = 190
  const KS = 124
  spray(['KP was here.', '    thanks PA!'], KX, KY, KS, PINK, INK, -0.05)
  // the heart in front of the thanks
  g.save()
  g.translate(KX + KS * 0.49, KY + KS * 0.745)
  g.rotate(-0.18)
  g.scale(KS / 102, KS / 102)
  g.lineJoin = 'round'
  g.beginPath()
  g.moveTo(0, 34); g.bezierCurveTo(-58, -10, -28, -52, 0, -18); g.bezierCurveTo(28, -52, 58, -10, 0, 34)
  g.strokeStyle = INK; g.lineWidth = 16; g.stroke()
  g.fillStyle = '#d8452e'; g.fill()
  g.restore()
  drip(KX + 196, KY + 26, 60, 10, PINK)
  drip(KX + 440, KY + 150, 80, 10, PINK)
  drip(KX + KS * 0.49, KY + KS * 0.745 + 40, 52, 8, '#d8452e')
  // (user: one more line break, and bigger)
  spray(['Personalization', 'is the most', 'important', 'OKR - GY'], 1440, 112, 104, LIME, INK, 0.025, 1.06)
  drip(1530, 452, 46, 9, LIME)
  drip(1700, 452, 30, 8, LIME)
  t.needsUpdate = true
  }
  paint()
  // the tags use the game's handwriting face: paint again once it has loaded
  document.fonts?.load?.("40px 'LC Hand Latin'", 'KP').then(paint).catch(() => {})
  return t
}

const hazeCol = new THREE.Color(PALETTE.fog)
const hazed = (c, k) => '#' + new THREE.Color(c).lerp(hazeCol, k).getHexString()

// the slab behind the screen and the four ring housings; all of it dark, thin and clean
const RINGS = (() => {
  const { w, h, foot } = BILLBOARD
  const out = []
  for (const sx of [-1, 1]) for (const top of [0, 1]) out.push([sx * (w / 2 + 5.5), top ? foot + h - 3 : foot + 3, -1])
  return out
})()
const RING_R = 3.6

function frameGeo() {
  const { w, h, foot } = BILLBOARD
  const p = []
  const dark = hazed('#22302e', 0.25)
  const mid = hazed('#3c4f4c', 0.3)
  p.push(xform(box(w + 0.5, h + 0.5, 0.7, dark), { pos: [0, foot + h / 2, -0.45] }))
  p.push(xform(box(w * 0.7, h * 0.5, 0.5, mid), { pos: [0, foot + h / 2, -1.0] }))
  for (const [x, y, z] of RINGS) {
    // a short arm out to each ring, and the ring's hub
    p.push(xform(box(5.5, 0.35, 0.5, mid), { pos: [x - Math.sign(x) * 2.75, y, z + 0.4] }))
    p.push(xform(box(0.9, 0.5, 0.9, dark), { pos: [x, y, z] }))
  }
  return fuse(p, { jitter: 0 })
}

// the lit parts besides the screen: a hairline of light round the slab
function lightGeo() {
  const { w, h, foot } = BILLBOARD
  const parts = []
  for (const sy of [-1, 1]) {
    const g = new THREE.PlaneGeometry(w + 0.9, 0.22)
    g.translate(0, foot + h / 2 + sy * (h / 2 + 0.34), 0.02)
    parts.push(g)
  }
  for (const sx of [-1, 1]) {
    const g = new THREE.PlaneGeometry(0.22, h + 0.9)
    g.translate(sx * (w / 2 + 0.34), foot + h / 2, 0.02)
    parts.push(g)
  }
  return mergeGeometries(parts, false)
}

// the mark and the name again, in lit letters floating over the slab
function crownTexture() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = OCHRE
  g.font = `800 236px ${SANS}`
  g.textAlign = 'center'
  g.textBaseline = 'alphabetic'
  piton(g, 70, 128, 78, OCHRE, 'rgba(0,0,0,0)')
  g.globalCompositeOperation = 'destination-out'
  g.beginPath(); g.arc(70 + 78 * 0.46, 128, 78 * 0.2, 0, 6.3); g.fill()
  g.globalCompositeOperation = 'source-over'
  g.fillStyle = OCHRE
  g.font = `800 216px ${SANS}`
  g.fillText('clavija', 630, 196)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function Billboard() {
  const tex = useMemo(billboardTexture, [])
  const geo = useMemo(frameGeo, [])
  const lit = useMemo(lightGeo, [])
  const crown = useMemo(crownTexture, [])
  const strips = useRef()
  const badge = useRef()
  const screen = useRef()
  const glow = useRef()
  const y0 = useMemo(() => heightAt(BILLBOARD.x, BILLBOARD.z), [])
  const body = useRef()
  const halos = useRef()
  const glowTex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const x = c.getContext('2d')
    const r = x.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, 'rgba(255,255,255,0.9)')
    r.addColorStop(0.4, 'rgba(255,255,255,0.3)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = r
    x.fillRect(0, 0, 128, 128)
    return new THREE.CanvasTexture(c)
  }, [])
  useFrame(({ clock }) => {
    // it hangs there, breathing a hand's width up and down
    if (body.current) body.current.position.y = y0 + Math.sin(clock.elapsedTime * 0.4) * 0.6
    if (halos.current) halos.current.opacity = 0.7 + 0.3 * Math.sin(clock.elapsedTime * 1.3)
    const night = THREE.MathUtils.smoothstep(SKY_NOW.veilA, 0.12, 0.6)
    const smoke = Math.min(1, useGame.getState().smoke / 4)
    // by day the haze takes a little off it; after dark it is the brightest thing on the road
    if (screen.current) screen.current.color.setScalar(0.86 + 0.14 * night).lerp(hazeCol, 0.2 * (1 - night) + smoke * 0.45)
    if (badge.current) badge.current.color.copy(screen.current.color)
    if (strips.current) strips.current.opacity = (0.55 + 0.45 * night) * (1 - smoke * 0.6)
    if (glow.current) {
      glow.current.opacity = 0.38 * night * (1 - smoke * 0.6)
      glow.current.visible = glow.current.opacity > 0.005
    }
  })
  const { w, h, foot } = BILLBOARD
  return (
    <group ref={body} position={[BILLBOARD.x, y0, BILLBOARD.z]} rotation={[0, YAW, 0]} scale={K}>
      <mesh geometry={geo}>
        <meshBasicMaterial vertexColors fog={false} />
      </mesh>
      {/* drawn after the night veil, like the compute campus lights */}
      <mesh position={[0, foot + h / 2, -1]} renderOrder={6}>
        <planeGeometry args={[w * 2.2, h * 3]} />
        <meshBasicMaterial ref={glow} map={glowTex} color="#e8c890" fog={false} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh position={[0, foot + h / 2, 0]} renderOrder={7}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial ref={screen} map={tex} fog={false} transparent />
      </mesh>
      <mesh geometry={lit} renderOrder={7}>
        <meshBasicMaterial ref={strips} color="#dff6ff" fog={false} transparent opacity={0.6} depthWrite={false} />
      </mesh>
      {/* lift rings: a dark hoop and the cool light inside it, like the couriers' */}
      {RINGS.map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <torusGeometry args={[RING_R, 0.3, 8, 40]} />
            <meshBasicMaterial color="#22302e" fog={false} />
          </mesh>
          <mesh renderOrder={7}>
            <torusGeometry args={[RING_R - 0.42, 0.1, 6, 40]} />
            <meshBasicMaterial ref={i ? undefined : halos} color="#dff6ff" fog={false} transparent depthWrite={false} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, foot + h + 5, 0]} renderOrder={7}>
        <planeGeometry args={[28, 7]} />
        <meshBasicMaterial ref={badge} map={crown} fog={false} transparent />
      </mesh>
    </group>
  )
}
