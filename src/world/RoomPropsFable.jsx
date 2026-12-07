import { useMemo } from 'react'
import * as THREE from 'three'
import { useGame } from '../game/store.js'
import { ball, box, fuse, paint, pipe, rod, V, xform } from './fableGeo.js'

// Small things in the rooms that the story points at, rebuilt so they read as
// what they are: the ranger's hi-vis vest and jacket on their hooks, the closed
// Prismbook, the lobby breaker box and the big screen's plug, the fallen file
// cabinet, a straw hat. Positions match the plain boxes they replace, because
// things.js aims the "look at" prompts at those spots.

const at = (g, x, y, z, rot) => xform(g, { rot, pos: [x, y, z] })
const flatMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05, flatShading: true })
const clothMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide })
const metalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.35, flatShading: true })

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
const SANS = '"Helvetica Neue", Arial, sans-serif'

// A flat garment cut from an outline (right half given, mirrored), with a little thickness.
function cutout(half, depth, color) {
  const s = new THREE.Shape()
  const pts = [...half, ...half.slice().reverse().map(([x, y]) => [-x, y])]
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  s.closePath()
  return paint(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), color)
}

// ---- hi-vis vest and jacket by the RV door -----------------------------------
const LIME = '#d3e24a'
const LIME_DEEP = '#b4c53a'
const SILVER = '#dfe2dc'

function vestGeo() {
  const p = []
  // back panel (faces the room): straps, armholes, a shallow neck
  const back = [[0, 0.265], [0.07, 0.3], [0.185, 0.3], [0.19, 0.24], [0.165, 0.16], [0.185, 0.1], [0.24, 0.075], [0.25, -0.29], [0.12, -0.312], [0, -0.305]]
  p.push(at(cutout(back, 0.012, LIME), 0, 0, 0.012))
  // the two front panels hang behind it, a touch lower and open in the middle
  for (const sx of [-1, 1]) {
    const s = new THREE.Shape()
    ;[[0.03, 0.12], [0.075, 0.3], [0.185, 0.3], [0.165, 0.16], [0.255, 0.075], [0.268, -0.33], [0.035, -0.34]].forEach(([x, y], i) => (i ? s.lineTo(sx * x, y) : s.moveTo(sx * x, y)))
    s.closePath()
    p.push(at(paint(new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: false }), LIME_DEEP), 0, 0, -0.012))
  }
  // reflective tape: two hoops round the body, two braces over the shoulders
  for (const y of [-0.105, -0.215]) p.push(at(box(0.49, 0.046, 0.006, SILVER), 0, y, 0.027))
  for (const sx of [-1, 1]) p.push(at(box(0.046, 0.385, 0.006, SILVER), sx * 0.128, 0.108, 0.027))
  for (const y of [-0.105, -0.215]) p.push(at(box(0.49, 0.008, 0.007, '#f6f7f2'), 0, y + 0.012, 0.0275))
  // orange binding along the hem, two creases where it has hung folded
  p.push(at(box(0.5, 0.012, 0.016, '#e07a2c'), 0, -0.302, 0.018))
  for (const x of [-0.06, 0.075]) p.push(at(box(0.004, 0.24, 0.003, LIME_DEEP), x, -0.17, 0.0255, [0, 0, x]))
  // a wooden hanger through the shoulders, hooked over the rail
  p.push(rod(V(-0.2, 0.275, 0.006), V(0, 0.335, 0.006), 0.011, 0.012, '#a8834f', 5))
  p.push(rod(V(0.2, 0.275, 0.006), V(0, 0.335, 0.006), 0.011, 0.012, '#a8834f', 5))
  p.push(pipe([V(0, 0.335, 0.006), V(0, 0.4, 0.006), V(0.012, 0.44, 0.0), V(0.0, 0.468, -0.022), V(-0.014, 0.45, -0.045)], 0.005, '#8d8a84', 12, 4))
  return fuse(p, { jitter: 0.035, seed: 41 })
}

function vestPrint() {
  return canvasTex(320, 200, (g, w) => {
    g.textAlign = 'center'
    g.fillStyle = '#34430e'
    g.font = `800 62px ${SANS}`
    g.font = `800 40px ${SANS}`
    g.fillText('HISTORIC SITE', w / 2, 58)
    g.font = `800 62px ${SANS}`
    g.fillText('RANGER', w / 2, 126)
    g.font = `700 30px ${SANS}`
    g.fillStyle = '#55661c'
    g.fillText('VOLUNTEER', w / 2, 172)
  })
}

function jacketGeo() {
  const p = []
  const C = '#6f7a4a' // ranger olive
  const D = '#5a643c'
  const K = '#4a5332'
  // one flat cut: sloping shoulders, sleeves hanging at the sides, straight hem
  const half = [[0, 0.262], [0.05, 0.3], [0.19, 0.262], [0.262, 0.07], [0.3, -0.2], [0.232, -0.222], [0.196, 0.03], [0.2, -0.33], [0, -0.336]]
  p.push(at(cutout(half, 0.026, C), 0, 0, 0))
  // cuffs, hem band, yoke seam
  for (const sx of [-1, 1]) p.push(at(box(0.078, 0.04, 0.032, K), sx * 0.266, -0.208, 0.013, [0, 0, sx * 0.3]))
  p.push(at(box(0.4, 0.035, 0.03, D), 0, -0.318, 0.014))
  p.push(at(box(0.36, 0.006, 0.004, K), 0, 0.17, 0.028))
  // collar: two points folded down either side of the neck
  for (const sx of [-1, 1]) {
    const sh = new THREE.Shape()
    ;[[0.0, 0.262], [0.062, 0.3], [0.1, 0.24], [0.05, 0.2]].forEach(([x, y], i) => (i ? sh.lineTo(sx * x, y) : sh.moveTo(sx * x, y)))
    sh.closePath()
    p.push(at(paint(new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: false }), D), 0, 0, 0.027))
  }
  // placket with five buttons, two chest pockets with flaps, a name tape and a round shoulder patch
  p.push(at(box(0.034, 0.53, 0.005, D), 0, -0.07, 0.0285))
  for (let i = 0; i < 5; i++) p.push(at(box(0.012, 0.012, 0.004, '#d9d2bd'), 0, 0.15 - i * 0.105, 0.032))
  for (const sx of [-1, 1]) {
    p.push(at(box(0.1, 0.105, 0.005, D), sx * 0.105, 0.045, 0.0285))
    p.push(at(box(0.106, 0.034, 0.006, K), sx * 0.105, 0.092, 0.03))
    p.push(at(box(0.01, 0.01, 0.004, '#d9d2bd'), sx * 0.105, 0.082, 0.034))
  }
  p.push(at(box(0.09, 0.022, 0.004, '#efe6d0'), 0.105, 0.128, 0.0295))
  p.push(xform(paint(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 10), '#e9b44c'), { rot: [Math.PI / 2, 0, 0], pos: [-0.215, 0.14, 0.0285] }))
  p.push(xform(paint(new THREE.CylinderGeometry(0.02, 0.02, 0.005, 10), '#2f5e5a'), { rot: [Math.PI / 2, 0, 0], pos: [-0.215, 0.14, 0.0295] }))
  // soft folds down the body
  for (const [x, len] of [[-0.15, 0.2], [0.14, 0.16], [0.06, 0.12]]) p.push(at(box(0.006, len, 0.003, D), x, -0.2, 0.0275, [0, 0, x * 0.4]))
  // hanging loop at the back of the collar
  p.push(pipe([V(0, 0.29, 0), V(0.01, 0.35, -0.01), V(0, 0.39, -0.03)], 0.005, K, 6, 4))
  return fuse(p, { jitter: 0.03, seed: 42 })
}

// The hook rail by the RV door (room-local): the vest at z = 1.0, the jacket at z = 0.55.
export function RVHooks() {
  const vest = useMemo(vestGeo, [])
  const jacket = useMemo(jacketGeo, [])
  const print = useMemo(vestPrint, [])
  return (
    <>
      <group position={[1.052, 1.345, 0.95]} rotation={[0, -Math.PI / 2, 0.035]}>
        <mesh geometry={vest} material={clothMat} castShadow />
        <mesh position={[0, 0.115, 0.0262]}>
          <planeGeometry args={[0.2, 0.125]} />
          <meshStandardMaterial map={print} transparent roughness={1} depthWrite={false} />
        </mesh>
      </group>
      <group position={[1.04, 1.39, 0.42]} rotation={[0, -Math.PI / 2, -0.03]}>
        <mesh geometry={jacket} material={clothMat} castShadow />
      </group>
    </>
  )
}

// ---- straw hat (returns painted parts for a room's merged decor) -------------
export function strawHat(x, y, z, ry = 0.4) {
  const STRAW = '#dcbd74'
  const DARK = '#b9964e'
  const p = []
  const prof = [[0.001, 0.105], [0.06, 0.108], [0.092, 0.098], [0.104, 0.07], [0.11, 0.02], [0.125, 0.008], [0.19, 0.0], [0.245, 0.006], [0.268, 0.02]]
  const lathe = new THREE.LatheGeometry(prof.slice().reverse().map(([r, h]) => new THREE.Vector2(r, h)), 18)
  p.push(paint(lathe, STRAW))
  // underside of the brim, so it is not paper thin from the side
  p.push(paint(new THREE.LatheGeometry([[0.11, 0.0], [0.125, -0.004], [0.245, -0.002], [0.268, 0.02]].map(([r, h]) => new THREE.Vector2(r, h)), 18), DARK))
  // woven rings on the brim and crown, a wide faded ribbon with a flat bow
  for (const [r, h] of [[0.15, 0.007], [0.2, 0.005], [0.24, 0.01]]) p.push(at(paint(new THREE.TorusGeometry(r, 0.004, 3, 18), DARK), 0, h, 0, [Math.PI / 2, 0, 0]))
  p.push(at(paint(new THREE.CylinderGeometry(0.108, 0.114, 0.034, 18, 1, true), '#b5533c'), 0, 0.04, 0))
  p.push(at(box(0.07, 0.03, 0.012, '#9c4432'), 0.112, 0.042, 0, [0, 0, 0]))
  p.push(at(box(0.012, 0.036, 0.02, '#7d3526'), 0.118, 0.042, 0))
  // frayed ends sticking out of the brim
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + 0.3
    p.push(rod(V(Math.cos(a) * 0.262, 0.018, Math.sin(a) * 0.262), V(Math.cos(a + 0.1) * 0.29, 0.03 + (i % 3) * 0.006, Math.sin(a + 0.1) * 0.29), 0.003, 0.002, STRAW, 3))
  }
  return p.map((g) => xform(g, { rot: [0.05, ry, -0.04], pos: [x, y, z] }))
}

// ---- the Prismbook, lid shut ---------------------------------------------------
function prismbookGeo() {
  const p = []
  const SIL = '#b9b9b3'
  const DARK = '#55565a'
  // base tapers toward the front edge; lid sits on it with a hair of a gap
  p.push(at(box(0.34, 0.011, 0.24, DARK), 0, 0.0055, 0))
  p.push(at(box(0.34, 0.01, 0.238, SIL), 0, 0.0185, -0.001))
  p.push(at(box(0.335, 0.003, 0.232, '#2c2e2f'), 0, 0.0125, 0))
  // hinge barrel along the back, rubber feet, ports and a card slot on the side
  p.push(at(paint(new THREE.CylinderGeometry(0.009, 0.009, 0.26, 8), DARK), 0, 0.012, -0.121, [0, 0, Math.PI / 2]))
  for (const [x, z] of [[-0.14, -0.09], [0.14, -0.09], [-0.14, 0.09], [0.14, 0.09]]) p.push(at(box(0.03, 0.004, 0.012, '#2c2e2f'), x, -0.001, z))
  for (const z of [-0.07, -0.04, 0.0]) p.push(at(box(0.004, 0.005, z === 0 ? 0.03 : 0.014, '#1d1e20'), 0.1705, 0.006, z))
  p.push(at(box(0.004, 0.005, 0.014, '#1d1e20'), -0.1705, 0.006, -0.06))
  // worn corners
  for (const [x, z] of [[-0.165, 0.115], [0.165, 0.115]]) p.push(at(box(0.012, 0.011, 0.012, '#d6d6cf'), x, 0.0185, z))
  return fuse(p, { jitter: 0.03, seed: 43 })
}

// The lid from above: brushed grey, the prism mark, and eleven years of stickers.
function lidTexture() {
  return canvasTex(680, 480, (g, w, h) => {
    g.fillStyle = '#b9b9b3'
    g.fillRect(0, 0, w, h)
    g.globalAlpha = 0.07
    for (let i = 0; i < 60; i++) {
      g.fillStyle = i % 2 ? '#fff' : '#000'
      g.fillRect(0, (i * 53) % h, w, 2)
    }
    g.globalAlpha = 1
    // prism: a triangle splitting one white line into four colours
    g.save()
    g.translate(w / 2, h / 2 - 10)
    g.strokeStyle = '#f2f2ee'
    g.lineWidth = 7
    g.beginPath(); g.moveTo(-150, 14); g.lineTo(-34, -6); g.stroke()
    ;['#d95a4a', '#e9b44c', '#4f9a6a', '#3d6f9e'].forEach((c, i) => {
      g.strokeStyle = c
      g.beginPath(); g.moveTo(30, -4 + i * 5); g.lineTo(150, -34 + i * 26); g.stroke()
    })
    g.fillStyle = '#8f9094'
    g.beginPath(); g.moveTo(0, -62); g.lineTo(62, 46); g.lineTo(-62, 46); g.closePath(); g.fill()
    g.fillStyle = '#a4a5a8'
    g.beginPath(); g.moveTo(0, -62); g.lineTo(0, 46); g.lineTo(-62, 46); g.closePath(); g.fill()
    g.restore()
    g.fillStyle = '#7d7e82'
    g.font = `600 22px ${SANS}`
    g.textAlign = 'center'
    g.fillText('Prismbook', w / 2, h / 2 + 76)
    // stickers
    const sticker = (x, y, rot, bw, bh, bg, draw) => {
      g.save()
      g.translate(x, y)
      g.rotate(rot)
      g.fillStyle = '#f4f1e8'
      g.fillRect(-bw / 2 - 5, -bh / 2 - 5, bw + 10, bh + 10)
      g.fillStyle = bg
      g.fillRect(-bw / 2, -bh / 2, bw, bh)
      draw()
      g.restore()
    }
    sticker(118, 96, -0.14, 170, 64, '#2f5e5a', () => {
      g.fillStyle = '#f6e9c8'; g.font = `800 25px ${SANS}`; g.fillText('I ♥ ON-CALL', 0, -2)
      g.font = `600 13px ${SANS}`; g.fillText('(sticker is load-bearing)', 0, 20)
    })
    sticker(560, 388, 0.1, 176, 60, '#e9b44c', () => {
      g.fillStyle = '#2f2c27'; g.font = `800 22px ${SANS}`; g.fillText('WORKS ON MY', 0, -4)
      g.fillText('MACHINE', 0, 20)
    })
    sticker(566, 86, 0.2, 120, 86, '#b8432f', () => {
      g.fillStyle = '#f6e9c8'; g.font = `800 38px ${SANS}`; g.fillText('LGTM', 0, 6)
      g.font = `600 12px ${SANS}`; g.fillText('(did not read)', 0, 28)
    })
    sticker(110, 392, 0.08, 150, 54, '#3d6f9e', () => {
      g.fillStyle = '#f4f1e8'; g.font = `700 17px ${SANS}`; g.fillText('PROPERTY OF', 0, -4)
      g.font = `800 19px ${SANS}`; g.fillText('LOGOOG IT', 0, 18)
    })
    // a half-peeled one
    g.fillStyle = 'rgba(244,241,232,0.55)'
    g.beginPath(); g.ellipse(330, 420, 46, 22, 0.1, 0, 6.3); g.fill()
  })
}

export function PrismbookClosed() {
  const geo = useMemo(prismbookGeo, [])
  const lid = useMemo(lidTexture, [])
  return (
    <>
      <mesh geometry={geo} material={metalMat} castShadow />
      <mesh position={[0, 0.0238, -0.001]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.338, 0.236]} />
        <meshStandardMaterial map={lid} roughness={0.5} metalness={0.3} />
      </mesh>
    </>
  )
}

// ---- lobby: breaker box with its door swung back flat against the wall ---------
// Built round the roster panel (room-local x = 3, on the north wall): the roster
// is taped inside the door, which is why nobody saw it for eleven years.
function breakerGeo() {
  const p = []
  const G1 = '#8c8f88'
  const G2 = '#6f726c'
  const BX = 3.62
  // the open door (roster goes on this) with its hinge and latch
  p.push(at(box(0.6, 0.82, 0.03, G1), 3.0, 1.5, 0.045))
  p.push(at(box(0.56, 0.78, 0.008, '#a3a69e'), 3.0, 1.5, 0.064))
  for (const y of [1.2, 1.5, 1.8]) p.push(at(paint(new THREE.CylinderGeometry(0.014, 0.014, 0.09, 6), G2), 3.31, y, 0.05))
  p.push(at(box(0.03, 0.09, 0.03, G2), 2.715, 1.5, 0.07))
  // enclosure: back plate, four walls, DIN rails
  p.push(at(box(0.6, 0.82, 0.02, G2), BX, 1.5, 0.01))
  for (const sx of [-1, 1]) p.push(at(box(0.02, 0.82, 0.15, G1), BX + sx * 0.29, 1.5, 0.075))
  for (const sy of [-1, 1]) p.push(at(box(0.6, 0.02, 0.15, G1), BX, 1.5 + sy * 0.4, 0.075))
  p.push(at(box(0.5, 0.7, 0.05, '#d6d2c6'), BX, 1.5, 0.045))
  // main switch, then two columns of breakers; the one for the big screen is tripped
  p.push(at(box(0.14, 0.09, 0.05, '#2c2e2f'), BX, 1.79, 0.085))
  p.push(at(box(0.05, 0.05, 0.03, '#b8432f'), BX, 1.805, 0.118))
  for (let c = 0; c < 2; c++) {
    for (let r = 0; r < 6; r++) {
      const x = BX - 0.11 + c * 0.22
      const y = 1.66 - r * 0.085
      const tripped = c === 1 && r === 3
      p.push(at(box(0.16, 0.06, 0.04, '#3a3c3e'), x, y, 0.085))
      p.push(at(box(0.035, 0.03, 0.03, tripped ? '#e07a2c' : '#e9e6dc'), x + (tripped ? 0.0 : 0.035), y, 0.115))
      p.push(at(box(0.05, 0.022, 0.004, tripped ? '#f6e58a' : '#f6f0e0'), x - 0.045, y, 0.107))
    }
  }
  // conduits up to the ceiling, a warning triangle on the frame
  for (const dx of [-0.15, 0.0, 0.15]) p.push(rod(V(BX + dx, 1.91, 0.06), V(BX + dx, 6, 0.06), 0.022, 0.022, '#a9aca4', 6))
  p.push(at(box(0.66, 0.03, 0.1, G2), BX, 2.6, 0.05))
  return fuse(p, { jitter: 0.03, seed: 44 })
}

export function BreakerBox({ z }) {
  const geo = useMemo(breakerGeo, [])
  return <mesh geometry={geo} material={metalMat} position={[0, 0, z]} castShadow receiveShadow />
}

// ---- lobby: the big screen's socket and plug -----------------------------------
function plugGeo(plugged) {
  const p = []
  // double socket plate on the wall (wall is the plane x = 0, room is +x)
  p.push(at(box(0.012, 0.13, 0.085, '#efece2'), 0.006, 0.4, 0))
  for (const dy of [-0.03, 0.03]) {
    for (const dz of [-0.012, 0.012]) p.push(at(box(0.004, 0.02, 0.006, '#2c2e2f'), 0.013, 0.4 + dy + 0.004, dz))
    p.push(at(box(0.004, 0.008, 0.008, '#2c2e2f'), 0.013, 0.4 + dy - 0.014, 0))
  }
  p.push(at(box(0.004, 0.008, 0.008, '#8d8a84'), 0.013, 0.4, 0))
  // the plug: a fat old moulded one on a grey cord that runs off toward the screen
  if (plugged) {
    p.push(at(box(0.05, 0.045, 0.045, '#2c2e2f'), 0.038, 0.43, 0))
    p.push(pipe([V(0.062, 0.425, 0), V(0.09, 0.36, -0.02), V(0.07, 0.1, -0.08), V(0.05, 0.02, -0.3), V(0.04, 0.02, -1.4), V(0.03, 0.02, -2.6)], 0.011, '#55565a', 30, 5))
  } else {
    p.push(at(box(0.05, 0.045, 0.045, '#2c2e2f'), 0.2, 0.024, -0.1, [0.2, 0.7, 1.5]))
    for (const dz of [-0.012, 0.012]) p.push(at(box(0.022, 0.004, 0.007, '#c9b26a'), 0.2 + 0.03, 0.03, -0.075 + dz, [0, 0.7, 0]))
    p.push(pipe([V(0.19, 0.022, -0.13), V(0.14, 0.02, -0.24), V(0.2, 0.02, -0.42), V(0.07, 0.02, -0.7), V(0.04, 0.02, -1.4), V(0.03, 0.02, -2.6)], 0.011, '#55565a', 30, 5))
  }
  return fuse(p, { jitter: 0.03, seed: 45 })
}

export function ScreenPlug({ x, z }) {
  const plugged = useGame((s) => !!(s.flags.screenPlugged || s.flags.screenOn))
  const geo = useMemo(() => plugGeo(plugged), [plugged])
  return <mesh geometry={geo} material={flatMat} position={[x, 0, z]} castShadow />
}

// ---- office: the file cabinet that fell across the way to the stairs -----------
// 2.6 long (it stood upright once), lying on its back with the drawer fronts up.
function cabinetGeo() {
  const p = []
  const G1 = '#7d8580'
  const G2 = '#687069'
  p.push(at(box(0.6, 0.66, 2.6, G1), 0, 0.33, 0))
  p.push(at(box(0.62, 0.68, 0.06, G2), 0, 0.34, -1.3)) // plinth end
  p.push(at(box(0.62, 0.68, 0.03, G2), 0, 0.34, 1.3))
  for (let i = 0; i < 4; i++) {
    const z = -0.94 + i * 0.63
    const ajar = i === 2
    const y = 0.672 + (ajar ? 0.06 : 0)
    p.push(at(box(0.54, 0.024, 0.57, ajar ? '#8a928c' : '#868e88'), 0, y, z, ajar ? [0.07, 0, 0] : undefined))
    p.push(at(box(0.22, 0.03, 0.03, '#c9c5b8'), 0, y + 0.028, z + 0.16, ajar ? [0.07, 0, 0] : undefined))
    p.push(at(box(0.12, 0.004, 0.05, '#f6f0e0'), 0, y + 0.014, z - 0.02))
    p.push(at(box(0.03, 0.01, 0.03, '#55565a'), 0.21, y + 0.014, z + 0.2))
    if (ajar) {
      p.push(at(box(0.5, 0.3, 0.02, G2), 0, 0.5, z - 0.27))
      // hanging folders showing in the gap
      for (let k = 0; k < 5; k++) p.push(at(box(0.46, 0.012, 0.03, ['#d2a03c', '#f6f0e0', '#8fb3ad', '#d8874a', '#f6f0e0'][k]), 0, 0.685 + k * 0.004, z + 0.3 - k * 0.015, [0.5, 0, 0]))
    }
  }
  // a dent where it hit, a strip of old label tape down the side
  p.push(at(box(0.3, 0.02, 0.4, G2), 0.1, 0.665, 1.02, [0, 0.3, 0.05]))
  p.push(at(box(0.004, 0.05, 0.5, '#f6e58a'), -0.302, 0.4, -0.5))
  // papers that slid out when it went over
  ;[[0.5, -0.3, 0.4], [0.62, 0.1, -0.3], [0.45, 0.5, 1.1], [0.7, 0.75, 0.2], [-0.5, 0.2, 0.7]].forEach(([x, z, r], i) => {
    p.push(at(box(0.21, 0.003, 0.3, i % 2 ? '#f6f0e0' : '#efe6d0'), x, 0.004 + i * 0.002, z, [0, r, 0]))
  })
  p.push(at(box(0.24, 0.02, 0.32, '#d2a03c'), 0.56, 0.012, -0.75, [0, 0.5, 0]))
  return fuse(p, { jitter: 0.035, seed: 46 })
}

export function FileCabinet() {
  const moved = useGame((s) => s.flags.cabinetMoved)
  const geo = useMemo(cabinetGeo, [])
  return (
    <mesh
      geometry={geo}
      material={metalMat}
      position={moved ? [6.25, 0, 5.55] : [7.5, 0, 4.5]}
      rotation={moved ? [0, Math.PI / 2 + 0.1, 0] : [0, 0.04, 0]}
      castShadow
      receiveShadow
    />
  )
}
