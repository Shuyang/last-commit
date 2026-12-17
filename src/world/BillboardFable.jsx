import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PALETTE } from '../palette.js'
import { SKY_NOW } from '../Atmosphere.jsx'
import { useGame } from '../game/store.js'
import { box, fuse, xform } from './fableGeo.js'

// The Clavija airship (user 12-17; it began as a billboard at the road's west end, then the user
// asked for "an airship flying in the sky instead"). It belongs to the world outside: a slow white
// ship with a live screen down each flank, flying a long lap west of the site, in view from the
// south gate. "Clavija" stands in for the user's own real-life team, so this is a fond in-joke,
// never a dig. The word means a piton, so the mark is a piton laid flat like a pennant (a nod to
// the real product's flag, not a copy). Colours after the real brand, as the user asked: orange
// and white, charcoal ink.
export const AIRSHIP = { cx: -168, cz: 38, rx: 14, rz: 72, alt: 68, len: 150, r: 22, lap: 170 }
const SCREEN = { len: 100, arc: 0.62 } // metres along the hull, radians either side of the waterline

const SANS = '"Helvetica Neue", Arial, sans-serif'
const HAND = '"LC Hand Latin", "Marker Felt", "Comic Sans MS", cursive' // LC Hand Latin ships with the game (styles.css)
const ORANGE = '#f26a2e'
const ORANGE2 = '#f47c45'
const WHITE = '#fffaf2'
const INK = '#232426'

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

function screenTexture() {
  const W = 2048
  const H = 760
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  const paint = () => {
  g.fillStyle = ORANGE
  g.fillRect(0, 0, W, H)
  // one soft lighter band, poster style
  g.fillStyle = ORANGE2
  g.beginPath(); g.moveTo(0, H); g.lineTo(0, 470); g.quadraticCurveTo(700, 330, 1300, H); g.closePath(); g.fill()
  g.textBaseline = 'alphabetic'
  // brand: the piton and a plain wordmark
  piton(g, 84, 128, 62, WHITE, ORANGE)
  g.fillStyle = WHITE
  g.font = `800 104px ${SANS}`
  g.fillText('clavija', 262, 164)
  // the loudest word on the ship
  let size = 200
  g.font = `800 ${size}px ${SANS}`
  size = Math.floor((size * 950) / g.measureText('Personalization').width)
  g.font = `800 ${size}px ${SANS}`
  g.fillText('Personalization', 78, 420)
  g.fillRect(84, 462, 940, 8)
  // sub line and the tagline (user's words, 12-17)
  g.font = `600 43px ${SANS}`
  g.fillText('Built by humans. Trusted by 40 billion agents.', 84, 568)
  g.fillStyle = INK
  g.font = `600 41px ${SANS}`
  g.fillText('Still personalizing (for agents) since 2026.', 84, 660)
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
  // KP in white, GY in charcoal: the two colours a can would show on orange
  const KX = 1076
  const KY = 330
  const KS = 84
  spray(['KP was here.', '    thanks PA!'], KX, KY, KS, WHITE, INK, -0.05)
  // the heart in front of the thanks
  g.save()
  g.translate(KX + KS * 0.49, KY + KS * 0.745)
  g.rotate(-0.18)
  g.scale(KS / 102, KS / 102)
  g.lineJoin = 'round'
  g.beginPath()
  g.moveTo(0, 34); g.bezierCurveTo(-58, -10, -28, -52, 0, -18); g.bezierCurveTo(28, -52, 58, -10, 0, 34)
  g.strokeStyle = INK; g.lineWidth = 16; g.stroke()
  g.fillStyle = '#ffd9cf'; g.fill()
  g.restore()
  drip(KX + 140, KY + 18, 44, 8, WHITE)
  drip(KX + 310, KY + 106, 60, 8, WHITE)
  spray(['Personalization', 'is the most', 'important', 'OKR - GY'], 1524, 236, 74, INK, WHITE, 0.025, 1.06)
  drip(1588, 480, 40, 7, INK)
  drip(1712, 480, 26, 6, INK)
  t.needsUpdate = true
  }
  paint()
  // the tags use the game's handwriting face: paint again once it has loaded
  document.fonts?.load?.("40px 'LC Hand Latin'", 'KP').then(paint).catch(() => {})
  return t
}

const hazeCol = new THREE.Color(PALETTE.fog)
const hazed = (c, k) => new THREE.Color(c).lerp(hazeCol, k)

// hull radius at s metres from the middle: full for most of the length, closing to a point
const hullR = (s) => AIRSHIP.r * Math.sqrt(Math.max(0, 1 - Math.abs(s / (AIRSHIP.len / 2)) ** 3))

// the hull, lying along x: white on top, shaded warm grey underneath, an orange nose and tail
function hullGeo() {
  const pos = []
  const col = []
  const idx = []
  const NS = 40
  const NA = 28
  const top = hazed('#fbf6ec', 0.1)
  const belly = hazed('#b9ad9c', 0.18)
  const orange = hazed('#ee6a30', 0.1)
  const orangeLow = hazed('#b9532a', 0.16)
  const c = new THREE.Color()
  for (let i = 0; i <= NS; i++) {
    const s = (i / NS - 0.5) * AIRSHIP.len
    const r = hullR(s)
    const tip = Math.abs(s) > AIRSHIP.len * 0.39
    for (let j = 0; j <= NA; j++) {
      const a = (j / NA) * Math.PI * 2
      pos.push(s, Math.sin(a) * r, Math.cos(a) * r)
      const k = THREE.MathUtils.smoothstep(Math.sin(a), -0.75, 0.35)
      c.copy(tip ? orangeLow : belly).lerp(tip ? orange : top, k)
      col.push(c.r, c.g, c.b)
    }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NA; j++) {
    const a = i * (NA + 1) + j
    const b = a + NA + 1
    idx.push(a, b, a + 1, a + 1, b, b + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  return g
}

// a screen wrapped on one flank (side = 1: the +z flank), read left to right from outside
function screenGeo(side) {
  const pos = []
  const uv = []
  const idx = []
  const NS = 32
  const NA = 10
  for (let i = 0; i <= NS; i++) {
    const s = (i / NS - 0.5) * SCREEN.len
    const r = hullR(s) + 0.3
    for (let j = 0; j <= NA; j++) {
      const a = (j / NA - 0.5) * 2 * SCREEN.arc
      pos.push(s, Math.sin(a) * r, side * Math.cos(a) * r)
      uv.push(side > 0 ? i / NS : 1 - i / NS, j / NA)
    }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NA; j++) {
    const a = i * (NA + 1) + j
    const b = a + NA + 1
    idx.push(a, b, a + 1, a + 1, b, b + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

// fins, the car under the belly, the two ring housings at the tail
const TAIL = -AIRSHIP.len / 2
const RINGS = [[TAIL + 16, -4, 21], [TAIL + 16, -4, -21]]
function partsGeo() {
  const p = []
  const orange = '#' + hazed('#ee6a30', 0.12).getHexString()
  const dark = '#' + hazed('#3a3c40', 0.2).getHexString()
  const grey = '#' + hazed('#cfc6b8', 0.16).getHexString()
  for (const a of [Math.PI / 2, Math.PI * 1.17, Math.PI * 1.83]) {
    // three swept fins round the tail
    p.push(xform(box(26, 20, 0.9, orange), { rot: [a - Math.PI / 2, 0, 0], pos: [TAIL + 17, Math.sin(a) * 17, Math.cos(a) * 17] }))
  }
  p.push(xform(box(30, 4.5, 7, grey), { pos: [8, -AIRSHIP.r - 1.2, 0] }))
  p.push(xform(box(30.4, 1.3, 7.2, dark), { pos: [8, -AIRSHIP.r - 0.6, 0] })) // window band
  for (const [x, y, z] of RINGS) p.push(xform(box(1.2, 1.2, 9, dark), { pos: [x, y, z * 0.78] }))
  return fuse(p, { jitter: 0 })
}

export function Billboard() {
  const tex = useMemo(screenTexture, [])
  const hull = useMemo(hullGeo, [])
  const parts = useMemo(partsGeo, [])
  const flanks = useMemo(() => [screenGeo(1), screenGeo(-1)], [])
  const body = useRef()
  const screen = useRef()
  const halo = useRef()
  const glow = useRef()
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
    // a long lap: south on the near leg, north on the far one, so a flank always faces the site
    const A = AIRSHIP
    const th = window.__airshipAt ?? (clock.elapsedTime / A.lap) * Math.PI * 2 + 1.2 // __airshipAt: fixed spot for screenshots
    const m = body.current
    if (m) {
      m.position.set(A.cx + Math.cos(th) * A.rx, A.alt + Math.sin(clock.elapsedTime * 0.3) * 0.8, A.cz + Math.sin(th) * A.rz)
      m.rotation.y = Math.atan2(-Math.cos(th) * A.rz, -Math.sin(th) * A.rx) // the nose (+x) leads
    }
    const night = THREE.MathUtils.smoothstep(SKY_NOW.veilA, 0.12, 0.6)
    const smoke = Math.min(1, useGame.getState().smoke / 4)
    // by day the haze takes a little off it; after dark it is the brightest thing in the west
    if (screen.current) screen.current.color.setScalar(0.9 + 0.1 * night).lerp(hazeCol, 0.12 * (1 - night) + smoke * 0.45)
    if (halo.current) halo.current.opacity = 0.7 + 0.3 * Math.sin(clock.elapsedTime * 1.3)
    if (glow.current) {
      glow.current.opacity = 0.3 * night * (1 - smoke * 0.6)
      glow.current.visible = glow.current.opacity > 0.005
    }
  })
  return (
    <group ref={body}>
      <mesh geometry={hull}>
        <meshBasicMaterial vertexColors fog={false} />
      </mesh>
      <mesh geometry={parts}>
        <meshBasicMaterial vertexColors fog={false} />
      </mesh>
      {/* drawn after the night veil, like the compute campus lights */}
      {[1, -1].map((sd) => (
        <mesh key={sd} position={[0, 0, sd * (AIRSHIP.r + 2)]} rotation={[0, sd > 0 ? 0 : Math.PI, 0]} renderOrder={6}>
          <planeGeometry args={[SCREEN.len * 1.5, AIRSHIP.r * 4.5]} />
          <meshBasicMaterial ref={sd > 0 ? glow : undefined} map={glowTex} color="#ffb98a" fog={false} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
      <mesh geometry={flanks[0]} renderOrder={7}>
        <meshBasicMaterial ref={screen} map={tex} fog={false} transparent side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={flanks[1]} renderOrder={7}>
        <meshBasicMaterial map={tex} fog={false} transparent side={THREE.DoubleSide} />
      </mesh>
      {/* lift rings at the tail: a dark hoop and the cool light inside it, like the couriers' */}
      {RINGS.map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]} rotation={[0, Math.PI / 2, 0]}>
          <mesh>
            <torusGeometry args={[5, 0.6, 8, 32]} />
            <meshBasicMaterial color="#3a3c40" fog={false} />
          </mesh>
          <mesh renderOrder={7}>
            <torusGeometry args={[4.2, 0.2, 6, 32]} />
            <meshBasicMaterial ref={i ? undefined : halo} color="#dff6ff" fog={false} transparent depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
