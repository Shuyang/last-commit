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
// It spans the road on two pylons, square across it; layout.js inVista keeps trees out of the view.
export const BILLBOARD = { x: -84, z: 56, w: 40, h: 22, foot: 12 }
const YAW = Math.PI / 2 // the screen (+z) looks east, back up the road

const SANS = '"Helvetica Neue", Arial, sans-serif'
const HAND = '"LC Hand Latin", "Marker Felt", "Comic Sans MS", cursive' // LC Hand Latin ships with the game (styles.css)
const MONO = 'Menlo, Consolas, "Courier New", monospace'
const NAVY = '#10283a'
const DEEP = '#0a1c2a'
const TEAL = '#2f8f98'
const PALE = '#e9f3ee'
const CORAL = '#f0603c'
const GOLD = '#f2b84b'

function plugMark(g, x, y, s, col) {
  // a two-pin plug seen from the front: round body, two pins up, a short lead down
  g.fillStyle = col
  g.fillRect(x - s * 0.3, y - s * 0.95, s * 0.16, s * 0.5)
  g.fillRect(x + s * 0.14, y - s * 0.95, s * 0.16, s * 0.5)
  g.beginPath()
  g.moveTo(x - s * 0.5, y - s * 0.5)
  g.lineTo(x + s * 0.5, y - s * 0.5)
  g.lineTo(x + s * 0.5, y - s * 0.1)
  g.arc(x, y - s * 0.1, s * 0.5, 0, Math.PI)
  g.closePath()
  g.fill()
  g.fillRect(x - s * 0.08, y + s * 0.35, s * 0.16, s * 0.4)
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
  g.fillStyle = NAVY
  g.fillRect(0, 0, W, H)
  // a sunrise behind the mark, poster style: flat rays fanning out of the lower right
  const cx = 1560
  const cy = 700
  for (let i = 0; i < 28; i++) {
    const a0 = (i / 28) * Math.PI * 2
    const a1 = ((i + 1) / 28) * Math.PI * 2
    g.fillStyle = i % 2 ? '#1c4a5e' : '#2f8f98'
    g.beginPath()
    g.moveTo(cx, cy)
    g.lineTo(cx + Math.cos(a0) * 2600, cy + Math.sin(a0) * 2600)
    g.lineTo(cx + Math.cos(a1) * 2600, cy + Math.sin(a1) * 2600)
    g.closePath()
    g.fill()
  }
  // the rays fade into the navy on the left, where the words are
  const fade = g.createLinearGradient(700, 0, 1300, 0)
  fade.addColorStop(0, NAVY)
  fade.addColorStop(1, 'rgba(16,40,58,0)')
  g.fillStyle = fade
  g.fillRect(0, 0, 1300, H)
  g.fillStyle = NAVY
  g.fillRect(0, 0, 700, H)
  // rings and the mark
  for (const [r, col] of [[330, GOLD], [306, '#f7d27a'], [282, PALE]]) {
    g.fillStyle = col
    g.beginPath(); g.arc(cx, cy, r, 0, 6.3); g.fill()
  }
  plugMark(g, cx, cy + 40, 300, CORAL)
  // ground line: hills under the sun
  g.fillStyle = DEEP
  g.beginPath()
  g.moveTo(1040, H); g.quadraticCurveTo(1300, H - 150, 1560, H - 96); g.quadraticCurveTo(1820, H - 60, W, H - 150); g.lineTo(W, H); g.closePath()
  g.fill()

  // brand
  plugMark(g, 150, 170, 84, CORAL)
  g.fillStyle = PALE
  g.font = `800 112px ${SANS}`
  g.textBaseline = 'alphabetic'
  g.fillText('clavija', 232, 192)
  g.fillStyle = '#8fd0d0'
  g.font = `600 46px ${SANS}`
  g.fillText('P E R S O N A L I Z A T I O N', 104, 268)
  // headline
  g.fillStyle = PALE
  g.font = `800 132px ${SANS}`
  g.fillText('AI replaced', 96, 520)
  g.fillText('everything.', 96, 664)
  g.fillStyle = GOLD
  g.font = `800 176px ${SANS}`
  g.fillText('Except this.', 92, 858)
  // sub line
  g.fillStyle = PALE
  g.font = `500 52px ${SANS}`
  g.fillText('Built by humans. Trusted by 40 billion agents.', 100, 968)
  g.fillStyle = GOLD
  g.fillRect(100, 1010, 1080, 6)
  // the tagline (user's words, 12-17)
  g.fillStyle = '#8fd0d0'
  g.font = `600 44px ${SANS}`
  g.fillText('Still personalizing (for agents) since 2026.', 100, 1078)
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
  const PINK = '#ff6fa0'
  const LIME = '#eaff5c'
  const INK = '#0b1114'
  spray(['KP was here.', '    thanks PA!'], 925, 132, 102, PINK, INK, -0.05)
  // the heart in front of the thanks
  g.save()
  g.translate(975, 208)
  g.rotate(-0.18)
  g.lineJoin = 'round'
  g.beginPath()
  g.moveTo(0, 34); g.bezierCurveTo(-58, -10, -28, -52, 0, -18); g.bezierCurveTo(28, -52, 58, -10, 0, 34)
  g.strokeStyle = INK; g.lineWidth = 16; g.stroke()
  g.fillStyle = '#ff2f5e'; g.fill()
  g.restore()
  drip(1085, 152, 46, 7, PINK)
  drip(1287, 254, 64, 7, PINK)
  drip(974, 240, 40, 6, '#ff2f5e')
  spray(['Personalization', 'is the most important', 'OKR - GY'], 1470, 96, 62, LIME, INK, 0.03, 1.1)
  drip(1540, 250, 58, 6, LIME)
  drip(1668, 250, 34, 5, LIME)
  t.needsUpdate = true
  }
  paint()
  // the tags use the game's handwriting face: paint again once it has loaded
  document.fonts?.load?.("40px 'LC Hand Latin'", 'KP').then(paint).catch(() => {})
  return t
}

const hazeCol = new THREE.Color(PALETTE.fog)
const hazed = (c, k) => '#' + new THREE.Color(c).lerp(hazeCol, k).getHexString()

function frameGeo() {
  const { w, h, foot } = BILLBOARD
  const p = []
  const steel = hazed('#33505c', 0.16)
  const dark = hazed('#1f3540', 0.16)
  const gold = hazed('#c9a04a', 0.12)
  const top = foot + h
  // two pylons that rise past the screen, stepped like a monument, on wide plinths
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 + 1.6)
    p.push(xform(box(6, 1.2, 6, dark), { pos: [x, 0.6, -1] }))
    p.push(xform(box(4.4, 1.2, 4.4, steel), { pos: [x, 1.8, -1] }))
    p.push(xform(box(3.2, top + 4, 3.2, steel), { pos: [x, (top + 4) / 2, -1] }))
    p.push(xform(box(2.4, 4, 2.4, dark), { pos: [x, top + 6, -1] }))
    p.push(xform(box(1.4, 3, 1.4, gold), { pos: [x, top + 9.5, -1] }))
  }
  // the cabinet, a gold frame round the picture, the lintel and its crown
  p.push(xform(box(w + 0.6, h + 0.6, 1.6, dark), { pos: [0, foot + h / 2, -0.9] }))
  for (const sy of [-1, 1]) p.push(xform(box(w + 1.2, 0.6, 0.6, gold), { pos: [0, foot + h / 2 + sy * (h / 2 + 0.3), 0] }))
  for (const sx of [-1, 1]) p.push(xform(box(0.6, h + 1.2, 0.6, gold), { pos: [sx * (w / 2 + 0.3), foot + h / 2, 0] }))
  p.push(xform(box(w + 4, 1.6, 2.6, steel), { pos: [0, top + 1.4, -1] }))
  p.push(xform(box(w * 0.5, 1.2, 2.2, dark), { pos: [0, top + 2.8, -1] }))
  p.push(xform(box(w * 0.5 + 0.6, 0.3, 2.4, gold), { pos: [0, top + 3.5, -1] }))
  p.push(xform(box(w + 4, 1, 2.2, steel), { pos: [0, foot - 0.9, -1] }))
  return fuse(p, { jitter: 0 })
}

// the lit parts besides the screen: a strip of light up each pylon, a line under the lintel
function lightGeo() {
  const { w, h, foot } = BILLBOARD
  const parts = []
  for (const sx of [-1, 1]) {
    const g = new THREE.PlaneGeometry(0.5, foot + h + 2)
    g.translate(sx * (w / 2 + 1.6), (foot + h + 2) / 2 + 1.5, 0.62)
    parts.push(g)
  }
  const g = new THREE.PlaneGeometry(w + 3.6, 0.3)
  g.translate(0, foot + h + 0.75, 0.32)
  parts.push(g)
  return mergeGeometries(parts, false)
}

// the mark again, cut out and standing on the lintel
function crownTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = GOLD
  g.beginPath(); g.arc(128, 128, 126, 0, 6.3); g.fill()
  g.fillStyle = NAVY
  g.beginPath(); g.arc(128, 128, 108, 0, 6.3); g.fill()
  plugMark(g, 128, 144, 110, CORAL)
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
  useFrame(() => {
    const night = THREE.MathUtils.smoothstep(SKY_NOW.veilA, 0.12, 0.6)
    const smoke = Math.min(1, useGame.getState().smoke / 4)
    // by day the haze takes a little off it; after dark it is the brightest thing on the road
    if (screen.current) screen.current.color.setScalar(0.8 + 0.2 * night).lerp(hazeCol, 0.14 * (1 - night) + smoke * 0.45)
    if (badge.current) badge.current.color.copy(screen.current.color)
    if (strips.current) strips.current.opacity = (0.55 + 0.45 * night) * (1 - smoke * 0.6)
    if (glow.current) {
      glow.current.opacity = 0.38 * night * (1 - smoke * 0.6)
      glow.current.visible = glow.current.opacity > 0.005
    }
  })
  const { w, h, foot } = BILLBOARD
  return (
    <group position={[BILLBOARD.x, y0, BILLBOARD.z]} rotation={[0, YAW, 0]}>
      <mesh geometry={geo}>
        <meshBasicMaterial vertexColors fog={false} />
      </mesh>
      {/* drawn after the night veil, like the compute campus lights */}
      <mesh position={[0, foot + h / 2, -1]} renderOrder={6}>
        <planeGeometry args={[w * 2.2, h * 3]} />
        <meshBasicMaterial ref={glow} map={glowTex} color="#6fc6d8" fog={false} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh position={[0, foot + h / 2, 0]} renderOrder={7}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial ref={screen} map={tex} fog={false} transparent />
      </mesh>
      <mesh geometry={lit} renderOrder={7}>
        <meshBasicMaterial ref={strips} color="#dff6ff" fog={false} transparent opacity={0.6} depthWrite={false} />
      </mesh>
      <mesh position={[0, foot + h + 3.6 + 4.2, -0.6]} renderOrder={7}>
        <circleGeometry args={[4.2, 40]} />
        <meshBasicMaterial ref={badge} map={crown} fog={false} transparent />
      </mesh>
    </group>
  )
}
