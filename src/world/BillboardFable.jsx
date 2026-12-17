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
// (user 12-16, after trying a floating slab and an airship: back to this fixed one on stone pylons, with
// the later copy: piton mark, no headline, bigger tags.)
// v3 (user: bigger, calmer colours, no plug mark, "Personalization" the loudest word): it stands
// on the lawn side of the road's west end, turned to face the gate, so the compute campus still
// shows to its right; layout.js inVista keeps trees out of the view.
// (user 12-16 later: it looked crooked turned towards the gate. It now stands square across the road,
// a pylon either side, traffic under it; this hides the compute campus from the gate.)
export const BILLBOARD = { x: -110, z: 55, w: 56, h: 30.8, foot: 14 }
const YAW = Math.PI / 2 // the screen (+z) looks east, straight back up the road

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

// (user 12-16: slim white masts were tried and read as odd; the stone pylons stay.)
function frameGeo() {
  const { w, h, foot } = BILLBOARD
  const p = []
  const stone = hazed('#d8cbb2', 0.1)
  const shade = hazed('#b3a58c', 0.1)
  const dark = hazed('#2a3632', 0.12)
  const gold = hazed('#d9a441', 0.08)
  const top = foot + h
  // two stone pylons that rise past the screen, stepped like a monument (they run on below the
  // lawn, which climbs to the south)
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 + 2.6)
    p.push(xform(box(9, 8, 9, shade), { pos: [x, -2, -1.5] }))
    p.push(xform(box(7, 2, 7, stone), { pos: [x, 3, -1.5] }))
    p.push(xform(box(5, top + 2, 5, stone), { pos: [x, 4 + (top + 2) / 2, -1.5] }))
    p.push(xform(box(3.8, 5, 3.8, shade), { pos: [x, top + 8.5, -1.5] }))
    p.push(xform(box(2.4, 4, 2.4, gold), { pos: [x, top + 13, -1.5] }))
  }
  // the cabinet, a gold frame round the picture, the lintel and the plinth for the name
  p.push(xform(box(w + 0.8, h + 0.8, 2.2, dark), { pos: [0, foot + h / 2, -1.2] }))
  for (const sy of [-1, 1]) p.push(xform(box(w + 1.8, 0.9, 0.8, gold), { pos: [0, foot + h / 2 + sy * (h / 2 + 0.45), 0] }))
  for (const sx of [-1, 1]) p.push(xform(box(0.9, h + 1.8, 0.8, gold), { pos: [sx * (w / 2 + 0.45), foot + h / 2, 0] }))
  p.push(xform(box(w + 6, 2.4, 4, stone), { pos: [0, top + 2.1, -1.5] }))
  p.push(xform(box(w * 0.5, 0.8, 3.4, shade), { pos: [0, top + 3.7, -1.5] }))
  p.push(xform(box(w + 6, 1.6, 3.4, stone), { pos: [0, foot - 1.3, -1.5] }))
  return fuse(p, { jitter: 0 })
}

// the lit parts besides the screen: a strip of light up each pylon, a line under the lintel
function lightGeo() {
  const { w, h, foot } = BILLBOARD
  const parts = []
  for (const sx of [-1, 1]) {
    const g = new THREE.PlaneGeometry(0.7, foot + h - 4)
    g.translate(sx * (w / 2 + 2.6), (foot + h - 4) / 2 + 6, 1.02)
    parts.push(g)
  }
  const g = new THREE.PlaneGeometry(w + 5.6, 0.4)
  g.translate(0, foot + h + 1.1, 0.52)
  parts.push(g)
  return mergeGeometries(parts, false)
}

// the name again, in lit letters standing on the lintel
function crownTexture() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const g = c.getContext('2d')
  // (user 12-16: pine green letters with an ochre edge, so they read against the day sky and the night)
  g.font = `800 212px ${SANS}`
  g.textAlign = 'center'
  g.textBaseline = 'alphabetic'
  g.lineJoin = 'round'
  g.strokeStyle = OCHRE
  g.lineWidth = 30
  g.strokeText('clavija', 512, 190)
  g.fillStyle = PINE
  g.fillText('clavija', 512, 190)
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
  const frame = useRef()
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
    if (screen.current) screen.current.color.setScalar(0.86 + 0.14 * night).lerp(hazeCol, 0.14 * (1 - night) + smoke * 0.45)
    if (badge.current) badge.current.color.copy(screen.current.color)
    if (frame.current) frame.current.color.setRGB(1 - 0.72 * night, 1 - 0.68 * night, 1 - 0.58 * night) // stone in the dark, lit a little by its own screen
    if (strips.current) strips.current.opacity = (0.55 + 0.45 * night) * (1 - smoke * 0.6)
    if (glow.current) {
      glow.current.opacity = 0.38 * night * (1 - smoke * 0.6)
      glow.current.visible = glow.current.opacity > 0.005
    }
  })
  const { w, h, foot } = BILLBOARD
  return (
    <group position={[BILLBOARD.x, y0, BILLBOARD.z]} rotation={[0, YAW, 0]}>
      {/* The night veil is a sphere round the camera: from the gate it cut the pylons in two, lit below and
          dark above (user 12-16). The frame is drawn after it and dimmed by hand instead. */}
      <mesh geometry={geo} renderOrder={6}>
        <meshBasicMaterial ref={frame} vertexColors fog={false} transparent />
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
        <meshBasicMaterial ref={strips} color="#fff1cf" fog={false} transparent opacity={0.6} depthWrite={false} />
      </mesh>
      <mesh position={[0, foot + h + 4.1 + 3.6, -1.5]} renderOrder={7}>
        <planeGeometry args={[28, 7]} />
        <meshBasicMaterial ref={badge} map={crown} fog={false} transparent />
      </mesh>
    </group>
  )
}
