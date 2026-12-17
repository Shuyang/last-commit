import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PALETTE } from '../palette.js'
import { SKY_NOW } from '../Atmosphere.jsx'
import { useGame } from '../game/store.js'
import { box, fuse, rod, V, xform } from './fableGeo.js'
import { heightAt } from './terrain.js'

// The billboard past the west end of the shuttle road (user 12-17), seen from the south gate.
// It belongs to the world outside: a live screen, clean and always lit, selling to the only
// customers left with a budget. "Clavija" (Spanish for a plug) is our own parody of a marketing
// personalization product: who / what / when / where, for agents. Own mark, no real logo.
// Nobody can walk there (the map ends at x -70, ten metres short of it), so it has no collider.

// It spans the road on two legs, square across it, so the whole picture shows down the gap between the
// trees (a first try beside the road at x -118 was half behind the oaks). The compute campus stands above it.
export const BILLBOARD = { x: -80, z: 56, w: 28, h: 12.25, foot: 9.5 }
const YAW = Math.PI / 2 // the screen (+z) looks east, back up the road

const SANS = '"Helvetica Neue", Arial, sans-serif'
const HAND = '"Marker Felt", "Chalkboard SE", "Bradley Hand", "Comic Sans MS", cursive'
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

// one "customer": a flat round agent face, two eyes, an antenna
function agent(g, x, y, r, body, eye) {
  g.fillStyle = body
  g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill()
  g.fillRect(x - r * 0.07, y - r * 1.45, r * 0.14, r * 0.5)
  g.beginPath(); g.arc(x, y - r * 1.5, r * 0.16, 0, 6.3); g.fill()
  g.fillStyle = eye
  g.fillRect(x - r * 0.48, y - r * 0.2, r * 0.3, r * 0.3)
  g.fillRect(x + r * 0.18, y - r * 0.2, r * 0.3, r * 0.3)
}

function billboardTexture() {
  const W = 2048
  const H = 896
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  g.fillStyle = NAVY
  g.fillRect(0, 0, W, H)
  // right-hand field: a paler block with the crowd of identical agents
  g.fillStyle = TEAL
  g.beginPath(); g.moveTo(1180, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(1060, H); g.closePath(); g.fill()
  g.fillStyle = '#3aa0a6'
  g.beginPath(); g.moveTo(1480, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(1360, H); g.closePath(); g.fill()
  const R = 56
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 5; i++) {
      const x = 1250 + i * 162 - j * 26
      const y = 318 + j * 146
      if (x < 1200) continue
      const one = i === 2 && j === 1
      agent(g, x, y, R, one ? CORAL : '#1d5f6c', one ? PALE : '#8fd0d0')
    }
  }
  // the one that got the personal message
  const bx = 1250 + 2 * 162 - 26 + 44
  const by = 318 + 146 - 150
  g.fillStyle = PALE
  g.beginPath(); g.roundRect(bx, by, 430, 92, 18); g.fill()
  g.beginPath(); g.moveTo(bx + 30, by + 90); g.lineTo(bx + 8, by + 128); g.lineTo(bx + 78, by + 90); g.closePath(); g.fill()
  g.fillStyle = DEEP
  g.font = `700 34px ${MONO}`
  g.textBaseline = 'middle'
  g.fillText('just for you, #7f3a', bx + 22, by + 48)

  // brand
  plugMark(g, 150, 150, 74, CORAL)
  g.fillStyle = PALE
  g.font = `800 96px ${SANS}`
  g.textBaseline = 'alphabetic'
  g.fillText('clavija', 222, 170)
  // headline
  g.font = `800 140px ${SANS}`
  g.fillText('Personalization', 96, 400)
  g.fillStyle = GOLD
  g.fillText('for AI.', 96, 560)
  // sub line
  g.fillStyle = PALE
  g.font = `500 54px ${SANS}`
  g.fillText('Every agent is one in forty billion.', 100, 668)
  // the four columns, and the one they left out
  g.fillStyle = DEEP
  g.fillRect(0, H - 110, 1120, 110)
  g.beginPath(); g.moveTo(1120, H - 110); g.lineTo(1075, H); g.lineTo(1120, H); g.closePath(); g.fill()
  g.fillStyle = '#8fd0d0'
  g.font = `700 42px ${MONO}`
  g.fillText('WHO · WHAT · WHEN · WHERE', 100, H - 40)
  g.fillStyle = '#6f9aa6'
  g.font = `500 34px ${MONO}`
  g.fillText('(why: TBD)', 770, H - 42)
  // two tags sprayed straight on the screen, top right (user 12-17). Somebody climbed the service walk.
  const spray = (lines, x, y, size, col, rot) => {
    g.save()
    g.translate(x, y)
    g.rotate(rot)
    g.font = `700 ${size}px ${HAND}`
    g.textBaseline = 'alphabetic'
    g.lineJoin = 'round'
    lines.forEach((l, i) => {
      g.globalAlpha = 0.25
      g.strokeStyle = col
      g.lineWidth = size * 0.16
      g.strokeText(l, 0, i * size * 1.08) // overspray
      g.globalAlpha = 1
      g.fillStyle = col
      g.fillText(l, 0, i * size * 1.08)
    })
    g.restore()
  }
  spray(['KP was here.'], 1232, 84, 68, '#ffd9e6', -0.03)
  // the heart, then the thanks
  g.save()
  g.translate(1668, 58)
  g.rotate(-0.1)
  g.fillStyle = '#ff5d8a'
  g.beginPath()
  g.moveTo(0, 26); g.bezierCurveTo(-46, -8, -22, -40, 0, -14); g.bezierCurveTo(22, -40, 46, -8, 0, 26)
  g.fill()
  g.restore()
  spray(['thanks PA!'], 1722, 72, 68, '#ffd9e6', -0.03)
  spray(['Personalization is the most', 'important OKR (for 2027)  - GY'], 1226, 158, 54, '#0c1418', 0.012)
  // a drip or two
  g.fillStyle = '#0c1418'
  g.fillRect(1402, 222, 5, 34)
  g.fillRect(1771, 222, 4, 20)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

const hazeCol = new THREE.Color(PALETTE.fog)
const hazed = (c, k) => '#' + new THREE.Color(c).lerp(hazeCol, k).getHexString()

function frameGeo() {
  const { w, h, foot } = BILLBOARD
  const p = []
  const steel = hazed('#3d5560', 0.2)
  const dark = hazed('#2a3d47', 0.2)
  // two legs either side of the road and the beam the screen hangs on
  for (const sx of [-1, 1]) {
    p.push(rod(V(sx * (w / 2 - 1.2), 0, -1.5), V(sx * (w / 2 - 1.2), foot + h * 0.6, -1.5), 0.7, 0.6, steel, 10))
    p.push(xform(box(2.6, 0.5, 2.6, dark), { pos: [sx * (w / 2 - 1.2), 0.25, -1.5] }))
  }
  p.push(xform(box(w, 1.3, 1.4, steel), { pos: [0, foot + h * 0.5, -1.4] }))
  // the cabinet behind the screen and its edge trim
  p.push(xform(box(w + 0.8, h + 0.8, 0.9, dark), { pos: [0, foot + h / 2, -0.5] }))
  // uprights and the service walk under the picture
  for (let i = -3; i <= 3; i++) p.push(xform(box(0.35, h, 0.5, steel), { pos: [(i * w) / 7, foot + h / 2, -1.05] }))
  p.push(xform(box(w + 0.8, 0.18, 1.3, steel), { pos: [0, foot - 0.6, 0.5] }))
  p.push(xform(box(w + 0.8, 0.08, 0.08, steel), { pos: [0, foot + 0.5, 1.1] }))
  for (let i = -4; i <= 4; i++) p.push(xform(box(0.08, 1.1, 0.08, steel), { pos: [(i * (w + 0.6)) / 8, foot - 0.05, 1.1] }))
  return fuse(p, { jitter: 0 })
}

export function Billboard() {
  const tex = useMemo(billboardTexture, [])
  const geo = useMemo(frameGeo, [])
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
    if (glow.current) {
      glow.current.opacity = 0.3 * night * (1 - smoke * 0.6)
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
    </group>
  )
}
