import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useGame } from '../game/store.js'
import { ball, box, fuse, pipe, rod, V, xform } from './fableGeo.js'
import { ivyLeaf } from './PlantSignFable.jsx'
import { Decal } from './PosterArt.jsx'

// Look (Shuyang 12-09, after the Hacker Square screen): a big black LED box, its casing much wider
// than the picture, carried on fat red steel columns; the band with the square's name is on the casing.
// The Geek Square screen: Logoog's outdoor video wall, hung from a steel gantry over
// the end of the north walk, above and in front of the B23 entrance; the Friday all-hands used
// to be held under it. A 7.2 m LED wall of 24 cabinets between two braced legs.
// Eleven summers on: one cabinet has been lifted out and left against a leg, one hangs by
// a corner, the feeder cable lies unplugged by the switch box, ivy has a leg.
// It still works. Repair flags: screenPanel (cabinet back in its slot), screenPlugged
// (feeder plug in the box), screenBreaker (handle up). It lights when flags.screenOn is set and scrolls store.credits
// (same contract as the old lobby screen), and it faces south (+z).

export const PLAZA_SCREEN = { x: 0, z: -28.2 }
const LEG = 4.75 // legs stand this far either side of the walk's centre line
// its footprint (collider, flat ground, no trees or grass) is PLAZA_SCREEN_BOX in layout.js

const W = 7.2
const H = 4.05
const Y0 = 5.2 // bottom edge of the picture
const YC = Y0 + H / 2
const COLS = 6
const ROWS = 4
const MW = W / COLS
const MH = H / ROWS
const GONE = [5, 0] // cabinet lifted out (column, row from the bottom)
const HANG = [0, 3] // cabinet hanging by a corner
const DEAD = [[2, 1]] // dark even when the wall is on

const C = {
  steel: '#c4402c', steelDark: '#2a2d30', case: '#1c1f22', caseEdge: '#2b2f33', cream: '#d9d2bf', creamDark: '#bdb6a2', black: '#141618', panel: '#1b1e22',
  conc: '#a39e92', concDark: '#857f74', rust: '#9a5a2c', grey: '#7d8580', yellow: '#e8b030',
}
const LEAF = ['#4b6a36', '#5f7a3c', '#3f5c30', '#6f8a40']
const at = (g, x, y, z, rot) => xform(g, { rot, pos: [x, y, z] })
const cell = (c, r) => [-W / 2 + (c + 0.5) * MW, Y0 + (r + 0.5) * MH]

function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

function structureGeo() {
  const p = []
  const rnd = rng(21)
  const add = (g) => p.push(g)
  const span = (xa, xb, ya, yb, za, zb, c) => add(at(box(xb - xa, yb - ya, zb - za, c), (xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2))
  // a concrete plinth under each leg
  for (const s of [-1, 1]) {
    span(s * LEG - 0.6, s * LEG + 0.6, 0, 0.5, -2.7, 0.0, C.conc)
    span(s * LEG - 0.66, s * LEG + 0.66, 0, 0.14, -2.76, 0.06, C.concDark)
  }
  // two legs: box column, raking back-stay, lattice between them
  for (const s of [-1, 1]) {
    const x = s * LEG
    add(rod(V(x, 0.5, -0.46), V(x, Y0 + H + 0.5, -0.46), 0.24, 0.24, C.steel, 12))
    add(rod(V(x, 0.5, -2.3), V(x, Y0 + H + 0.2, -0.5), 0.13, 0.13, C.steel, 8))
    add(rod(V(x, 0.5, -0.46), V(x, 0.62, -0.46), 0.34, 0.34, C.steel, 12)) // collar at the foot
    for (let i = 0; i < 6; i++) {
      const y0 = 0.9 + i * 0.95
      const zs = (y) => -2.3 + ((y - 0.5) / (Y0 + H - 0.3)) * 1.8
      add(rod(V(x, y0, -0.46), V(x, y0 + 0.5, zs(y0 + 0.5)), 0.035, 0.035, '#9e3122', 5))
      add(rod(V(x, y0 + 0.5, zs(y0 + 0.5)), V(x, y0 + 0.95, -0.46), 0.035, 0.035, '#9e3122', 5))
    }
    span(x - 0.35, x + 0.35, 0.5, 0.58, -0.8, -0.12, C.steelDark) // base plates
    span(x - 0.3, x + 0.3, 0.5, 0.58, -2.6, -2.0, C.steelDark)
    for (const [bx, bz] of [[-0.27, -0.72], [0.27, -0.72], [-0.27, -0.2], [0.27, -0.2]]) add(at(box(0.06, 0.05, 0.06, C.rust), x + bx, 0.6, bz))
  }
  // three trusses behind the wall, service catwalk with a rail, ladder on the west leg
  for (const y of [Y0 + 0.3, YC, Y0 + H - 0.3]) span(-LEG, LEG, y - 0.07, y + 0.07, -0.42, -0.28, C.steelDark)
  span(-LEG, LEG, Y0 - 0.1, Y0 - 0.05, -1.25, -0.4, C.steelDark)
  span(-LEG, LEG, Y0 + H + 0.32, Y0 + H + 0.5, -0.62, -0.3, C.steel) // head beam the wall hangs from
  for (let x = -4.2; x <= 4.21; x += 1.4) add(rod(V(x, Y0 - 0.05, -1.22), V(x, Y0 + 0.95, -1.22), 0.02, 0.02, C.steel, 5))
  add(rod(V(-4.2, Y0 + 0.95, -1.22), V(4.2, Y0 + 0.95, -1.22), 0.025, 0.025, C.steel, 5))
  add(rod(V(-4.2, Y0 + 0.5, -1.22), V(4.2, Y0 + 0.5, -1.22), 0.015, 0.015, C.steel, 5))
  for (const dx of [-0.2, 0.2]) add(rod(V(-LEG + dx, 0.5, -1.36), V(-LEG + dx, Y0 + 0.9, -1.36), 0.02, 0.02, C.steel, 5))
  for (let y = 0.8; y < Y0; y += 0.3) add(rod(V(-LEG - 0.2, y, -1.36), V(-LEG + 0.2, y, -1.36), 0.014, 0.014, C.steel, 4))
  // cabinet backs: one dark slab with a door and vent slots per cabinet
  span(-W / 2, W / 2, Y0, Y0 + H, -0.26, -0.03, C.panel)
  for (const x of [-2.4, 0, 2.4]) span(x - 0.05, x + 0.05, Y0 + H, Y0 + H + 0.34, -0.5, -0.4, C.steelDark) // hangers
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
    const [x, y] = cell(c, r)
    add(at(box(MW - 0.16, MH - 0.16, 0.02, '#2a2f33'), x, y, -0.27))
    for (let k = 0; k < 3; k++) add(at(box(0.5, 0.02, 0.01, C.black), x, y - 0.2 + k * 0.07, -0.285))
  }
  // the casing: a black box much bigger than the picture (side cheeks, a deep chin that carries the
  // name band, a lid), open at the back to the catwalk; drip stains down the chin
  const b = 0.9 // chin
  const side = LEG - 0.2 - W / 2 // cheeks reach the columns
  span(-W / 2 - side, W / 2 + side, Y0 + H, Y0 + H + 0.4, -0.3, 0.07, C.case)
  span(-W / 2 - side, W / 2 + side, Y0 - b, Y0, -0.3, 0.07, C.case)
  span(-W / 2 - side, -W / 2, Y0, Y0 + H, -0.3, 0.07, C.case)
  span(W / 2, W / 2 + side, Y0, Y0 + H, -0.3, 0.07, C.case)
  for (const sx of [-1, 1]) span(sx * (W / 2 + side) - 0.04, sx * (W / 2 + side) + 0.04, Y0 - b, Y0 + H + 0.4, -1.25, -0.3, C.case) // side walls
  span(-W / 2 - side, W / 2 + side, Y0 + H + 0.4, Y0 + H + 0.46, -1.25, 0.1, C.caseEdge) // lid
  span(-W / 2 - side, W / 2 + side, Y0 - b - 0.05, Y0 - b, -0.3, 0.1, C.caseEdge) // lip under the chin
  for (let i = 0; i < 9; i++) {
    const x = -3.5 + rnd() * 7
    const l = 0.15 + rnd() * 0.5
    span(x, x + 0.03 + rnd() * 0.04, Y0 - l, Y0, 0.071, 0.074, '#3a3530')
  }
  // the hole where a cabinet was lifted out: ribs, a connector block, ribbon cables hanging
  {
    const [x, y] = cell(...GONE)
    span(x - MW / 2, x + MW / 2, y - MH / 2, y + MH / 2, -0.02, 0.0, '#0c0d0e')
    for (const dx of [-0.35, 0, 0.35]) span(x + dx - 0.02, x + dx + 0.02, y - MH / 2, y + MH / 2, -0.02, 0.03, C.grey)
  }
  // line-array speakers either side (the east one lost its lowest two boxes), a nest on top
  for (const s of [-1, 1]) {
    const n = s < 0 ? 5 : 3
    for (let i = 0; i < n; i++) {
      const y = Y0 + H - 0.35 - i * 0.42
      add(at(box(0.5, 0.38, 0.42, C.black), s * (W / 2 + 0.55), y, 0.0 + i * 0.03, [0.06 * i, 0, 0]))
      add(at(box(0.42, 0.3, 0.02, '#2c3034'), s * (W / 2 + 0.55), y, 0.22 + i * 0.03, [0.06 * i, 0, 0]))
    }
    add(rod(V(s * (W / 2 + 0.55), Y0 + H - 0.15, 0), V(s * (W / 2 + 0.2), Y0 + H + 0.3, -0.1), 0.03, 0.03, C.steelDark, 5))
  }
  for (let i = 0; i < 26; i++) {
    const a = rnd() * 6.28
    add(rod(V(-W / 2 - 0.55 + Math.cos(a) * 0.16, Y0 + H - 0.14 + rnd() * 0.05, Math.sin(a) * 0.14), V(-W / 2 - 0.55 + Math.cos(a + 1.9) * 0.2, Y0 + H - 0.12 + rnd() * 0.07, Math.sin(a + 1.9) * 0.17), 0.008, 0.006, ['#8a6a3c', '#6d5230', '#a0824a'][i % 3], 3))
  }
  add(at(ball(0.035, '#d9e6e0'), -W / 2 - 0.57, Y0 + H - 0.1, 0.02))
  add(at(ball(0.035, '#cfdcd6'), -W / 2 - 0.5, Y0 + H - 0.1, -0.03))
  // switch box on the front of the east leg with its door open, conduit up the leg to the wall
  {
    const x = LEG
    span(x - 0.3, x + 0.3, 0.85, 1.75, -0.3, -0.1, C.grey)
    add(at(box(0.6, 0.9, 0.025, C.creamDark), x + 0.55, 1.3, 0.04, [0, 0.9, 0]))
    span(x - 0.23, x + 0.23, 0.92, 1.68, -0.1, -0.09, '#22262a')
    span(x - 0.16, x - 0.02, 1.16, 1.66, -0.09, -0.085, '#3a3f44') // slot the breaker handle rides in
    span(x + 0.05, x + 0.17, 1.02, 1.14, -0.09, -0.05, '#111') // the socket
    add(rod(V(x - 0.24, 1.75, -0.2), V(x - 0.24, Y0 + 0.2, -0.2), 0.03, 0.03, C.grey, 5))
  }
  // leaves blown against the plinths
  for (let i = 0; i < 60; i++) {
    const sd = i % 2 ? 1 : -1
    add(at(box(0.1 + rnd() * 0.07, 0.006, 0.05 + rnd() * 0.04, ['#b0822e', '#8a5a26', '#c79a3c', '#7d6a3c'][i % 4]), sd * (LEG - 0.7 - rnd() * rnd() * 1.2), 0.125 + rnd() * 0.01, -2.6 + rnd() * 2.9, [rnd() * 0.4, rnd() * 6.3, rnd() * 0.4]))
  }
  return fuse(p, { jitter: 0.06, seed: 17, stain: { color: '#6a5a44', mask: (x, y, z, r) => (y < 0.5 ? 0.12 + r * 0.14 : y > Y0 + H ? r * 0.2 : 0) } })
}

// what shows while the cabinet is out (flags.screenPanel unset): the connector block
// and ribbon cables in the hole, and the cabinet itself leaning on the east plinth
function looseGeo() {
  const p = []
  const add = (g) => p.push(g)
  const span = (xa, xb, ya, yb, za, zb, c) => add(at(box(xb - xa, yb - ya, zb - za, c), (xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2))
  {
    const [x, y] = cell(...GONE)
    span(x - 0.18, x + 0.18, y + 0.1, y + 0.28, 0, 0.05, '#2c4f7a')
    for (const [dx, col] of [[-0.1, '#c9c5b8'], [0.02, '#b8432f'], [0.12, '#c9c5b8']]) add(pipe([V(x + dx, y + 0.1, 0.05), V(x + dx + 0.05, y - 0.25, 0.12), V(x + dx - 0.04, y - 0.62, 0.1), V(x + dx + 0.03, y - 0.95, 0.12)], 0.012, col, 10, 4))
  }
  add(at(box(MW, MH, 0.16, '#2a2f33'), LEG - 1.25, 0.5, -0.9, [0, Math.PI / 2 + 0.15, -0.28]))
  add(at(box(MW - 0.1, MH - 0.1, 0.02, C.black), LEG - 1.34, 0.5, -0.9, [0, Math.PI / 2 + 0.15, -0.28]))
  return fuse(p, { jitter: 0.05, seed: 8 })
}

function labelTexture() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 96
  const g = c.getContext('2d')
  g.fillStyle = '#e8b030'
  g.fillRect(0, 0, 512, 96)
  g.fillStyle = '#1c1d1f'
  g.fillRect(0, 0, 512, 8)
  g.fillRect(0, 88, 512, 8)
  g.font = '800 50px "Helvetica Neue", Arial, sans-serif'
  g.textAlign = 'center'
  g.fillText('SCREEN SERVICE', 256, 66)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function ivyGeo() {
  const p = []
  const rnd = rng(63)
  const stem = (pts, r, every, spread) => {
    const curve = new THREE.CatmullRomCurve3(pts)
    p.push(pipe(pts, r, '#5a4a30', pts.length * 6, 4))
    const n = Math.floor(curve.getLength() / every)
    for (let i = 1; i <= n; i++) {
      const q = curve.getPointAt(i / (n + 1))
      p.push(at(ivyLeaf(0.13 + rnd() * 0.09, rnd() < 0.07 ? '#9a7a3a' : LEAF[Math.floor(rnd() * 4)], 0.1 + rnd() * 0.2), q.x + (rnd() - 0.5) * spread, q.y + (rnd() - 0.5) * spread, q.z + 0.03 + rnd() * spread * 0.5, [(rnd() - 0.5) * 1.0, (rnd() - 0.5) * 1.6, Math.PI + (rnd() - 0.5) * 1.6]))
    }
  }
  const x = -LEG
  const spiral = (top, ph, r) => Array.from({ length: 12 }, (_, i) => V(x + Math.cos(i * 0.9 + ph) * r, 0.5 + (i / 11) * (top - 0.5), -0.3 + Math.abs(Math.sin(i * 0.9 + ph)) * 0.06))
  stem(spiral(Y0 + 1.2, 0, 0.2), 0.02, 0.09, 0.3)
  stem(spiral(Y0 - 0.2, 2, 0.22), 0.016, 0.1, 0.3)
  // it has got as far as the bottom-left corner of the bezel
  stem([V(x, Y0 - 0.3, -0.3), V(-4.3, Y0 - 0.12, -0.2), V(-3.85, Y0 - 0.1, 0.08), V(-3.7, Y0 + 0.5, 0.09), V(-3.4, Y0 + 0.95, 0.09), V(-2.9, Y0 + 0.2, 0.09)], 0.012, 0.08, 0.22)
  stem([V(x, 0.5, -0.3), V(x + 0.3, 0.52, -0.05), V(x + 0.5, 0.3, 0.08), V(x + 0.9, 0.13, 0.5), V(x + 0.6, 0.13, 1.1)], 0.014, 0.1, 0.3)
  return fuse(p, { jitter: 0.1, seed: 5 })
}

function bandTexture() {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 128
  const g = c.getContext('2d')
  g.fillStyle = '#1c1f22'
  g.fillRect(0, 0, 2048, 128)
  ;['#4a7fb5', '#c8553d', '#e9b44c', '#5f9a6a'].forEach((col, i) => {
    g.fillStyle = col
    g.beginPath(); g.arc(70 + i * 46, 64, 16, 0, 6.3); g.fill()
  })
  g.fillStyle = '#ece4cf'
  g.font = '800 62px "Helvetica Neue", Arial, sans-serif'
  g.fillText('GEEK SQUARE', 270, 86)
  g.font = '600 40px "Helvetica Neue", Arial, sans-serif'
  g.fillStyle = '#b3ac9b'
  g.textAlign = 'right'
  g.fillText('TGIF · FRIDAYS 4:30 PM · BRING A HUMAN', 1990, 80)
  for (let i = 0; i < 300; i++) {
    g.fillStyle = `rgba(90,70,40,${Math.random() * 0.12})`
    g.fillRect(Math.random() * 2048, Math.random() * 128, 2 + Math.random() * 8, 1 + Math.random() * 30)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

const steelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true })
const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true, side: THREE.DoubleSide })
const darkGlass = new THREE.MeshStandardMaterial({ color: '#0d1013', roughness: 0.35, metalness: 0.3 })
const seamMat = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.55 })

function FeederCable({ plugged }) {
  const geo = useMemo(() => {
    const p = []
    // out of the east plinth to a coil on the paving
    const cx = LEG - 0.2
    const coil = Array.from({ length: 22 }, (_, i) => V(cx + Math.cos(i * 0.9) * (0.32 + i * 0.004), 0.15 + i * 0.006, 0.75 + Math.sin(i * 0.9) * (0.32 + i * 0.004)))
    p.push(pipe([V(cx - 0.3, 0.3, 0.0), V(cx - 0.35, 0.15, 0.25), V(cx - 0.1, 0.15, 0.5), ...coil], 0.028, '#1c1d1f', 90, 5))
    const end = coil[coil.length - 1]
    if (plugged) {
      p.push(pipe([end, V(LEG + 0.3, 0.5, 0.5), V(LEG + 0.2, 0.9, 0.15), V(LEG + 0.11, 1.08, -0.02)], 0.028, '#1c1d1f', 30, 5))
      p.push(at(box(0.1, 0.1, 0.12, C.yellow), LEG + 0.11, 1.08, -0.03))
    } else {
      p.push(pipe([end, V(cx + 0.2, 0.15, 1.2), V(cx + 0.45, 0.15, 1.3)], 0.028, '#1c1d1f', 10, 5))
      p.push(at(box(0.1, 0.1, 0.2, C.yellow), cx + 0.54, 0.17, 1.36, [0, 0.9, 0]))
      for (const d of [-0.025, 0.025]) p.push(at(box(0.012, 0.03, 0.06, '#c9c5b8'), cx + 0.64 + d, 0.17, 1.44, [0, 0.9, 0]))
    }
    return fuse(p, { jitter: 0.03, seed: 3 })
  }, [plugged])
  return <mesh geometry={geo} material={steelMat} castShadow />
}

// humans.txt rows ("Name<pad to 24> username year") as three columns: name, username (smaller, grey), year.
// Comments and anything else are centred.
function drawRow(g, l, w, py) {
  const m = !l.startsWith('#') && l.length > 25 && /^(.{24}) (\S*)\s*(\d{4})?$/.exec(l)
  if (!m) {
    g.textAlign = 'center'
    g.fillText(l, w / 2, py)
    return
  }
  const font = g.font
  g.textAlign = 'right'
  g.fillText(m[1].trim(), w * 0.47, py) // (12-14 retest: the three columns sat right of centre, the left 40% of the wall was empty)
  g.textAlign = 'left'
  if (m[2]) {
    g.save()
    g.font = '400 34px Menlo, Consolas, monospace'
    g.fillStyle = '#a9a494'
    g.fillText(m[2], w * 0.51, py - 4)
    g.restore()
  }
  if (m[3]) g.fillText(m[3], w * 0.76, py)
  g.font = font
}

function useScroll(on, lines) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 1280
    c.height = 720
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    t.userData.canvas = c
    return t
  }, [])
  const y = useRef(0)
  const seen = useRef(null)
  const jumped = useRef(null)
  useFrame((_, dt) => {
    if (!on || !lines) return
    const c = tex.userData.canvas
    const g = c.getContext('2d')
    // story control (game thread): store.creditsSpeed px/s (default 40), store.creditsOnce = no wrap,
    // a new credits array restarts from the bottom; globalThis.__lcScreen reports where the scroll is
    const st = useGame.getState()
    if (seen.current !== lines) { seen.current = lines; y.current = 0 }
    // montage cuts (game thread): store.creditsJump = { y, n } puts the scroll at y once per n
    if (st.creditsJump && st.creditsJump.n !== jumped.current) { jumped.current = st.creditsJump.n; y.current = st.creditsJump.y }
    y.current += Math.min(dt, 0.1) * (st.creditsSpeed ?? 40)
    globalThis.__lcScreen = { y: y.current, lh: 88, h: c.height, n: lines.length, lines }
    g.fillStyle = '#05070a'
    g.fillRect(0, 0, c.width, c.height)
    g.fillStyle = '#efe8d6'
    g.textAlign = 'center'
    const lh = 88
    g.font = '400 58px Noteworthy, "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive' // Asha's handwritten font
    if (lines.length < 3) {
      // a status line ("No Signal") sits still, with the blue of an idle input
      g.fillStyle = '#0b1a3a'
      g.fillRect(0, 0, c.width, c.height)
      g.fillStyle = '#e8ecf6'
      lines.forEach((l, i) => g.fillText(l, c.width / 2, c.height / 2 + 18 + (i - (lines.length - 1) / 2) * lh))
    } else {
      const total = lines.length * lh + c.height
      const off = st.creditsOnce ? Math.min(y.current, total) : y.current % total
      const first = Math.max(0, Math.floor((off - c.height) / lh))
      for (let i = first; i < Math.min(lines.length, first + 11); i++) {
        const py = c.height - off + i * lh
        g.globalAlpha = Math.max(0, Math.min(1, Math.min(py, c.height - py) / 110))
        drawRow(g, lines[i], c.width, py)
      }
      g.globalAlpha = 1
    }
    // a tiny line in the bottom-right corner (the player's commit) — store.screenCorner, fades with screenCornerA
    if (st.screenCorner && lines.length >= 3) {
      g.globalAlpha = st.screenCornerA ?? 1
      g.font = '400 26px Menlo, Consolas, monospace'
      g.textAlign = 'right'
      g.fillStyle = '#9a968c'
      g.fillText(st.screenCorner, c.width - 40, c.height - 36)
      g.globalAlpha = 1
    }
    tex.needsUpdate = true
  })
  return tex
}

// The square's name set into the ground, the way Hacker Square has HACK in its paving (Shuyang 12-08;
// reference photos 12-09: NOT brick, neutral grey, joints on the letter edges). This sheet is the whole
// north half of the square: pale concrete slabs with the word laid in mid-grey slabs of the same
// module, GEEK at the screen's foot and SQUARE below it, reading as you walk up from the fountain.
// Every letter is built on the slab grid (0.5 m across, 1 m along), so each straight edge lies on a
// joint; only the diagonals of K, Q and R cut through slabs, as the K does in the reference.
export const APRON = { w: 16.5, d: 21, z: 6.7 } // local to PLAZA_SCREEN: covers layout.js PATHS[2] (z -32 … -11)
const GLYPH = {
  G: ['1111', '1000', '1000', '1011', '1001', '1001', '1111'],
  E: ['1111', '1000', '1000', '1110', '1000', '1000', '1111'],
  K: ['1000', '1000', '1000', '1000', '1000', '1000', '1000'],
  S: ['1111', '1000', '1000', '1111', '0001', '0001', '1111'],
  Q: ['1111', '1001', '1001', '1001', '1001', '1001', '1111'],
  U: ['1001', '1001', '1001', '1001', '1001', '1001', '1111'],
  A: ['1111', '1001', '1001', '1111', '1001', '1001', '1001'],
  R: ['1111', '1001', '1001', '1111', '1000', '1000', '1000'],
}
// diagonals, in glyph units (x 0…4, y 0…7)
const DIAG = {
  K: [[[1, 2.6], [3, 0], [4, 0], [1.6, 3.5], [4, 7], [3, 7], [1, 4.4]]],
  Q: [[[2, 4.6], [2.8, 4.6], [4.5, 7.5], [3.7, 7.5]]],
  R: [[[1, 4], [2, 4], [4, 7], [3, 7]]],
}
function apronTexture() {
  const C = 32 // px per 0.5 m cell
  const c = document.createElement('canvas')
  c.width = 33 * C
  c.height = 42 * C
  const g = c.getContext('2d')
  let s = 2035
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  // which cells are letter: a mask canvas, one glyph at a time
  const mk = document.createElement('canvas')
  mk.width = c.width
  mk.height = c.height
  const m = mk.getContext('2d')
  m.fillStyle = '#fff'
  const word = (text, col0, row0, w, gap) => {
    ;[...text].forEach((ch, i) => {
      const x0 = (col0 + i * (w + gap)) * C, y0 = row0 * C
      GLYPH[ch].forEach((row, r) => {
        for (let k = 0; k < 4; k++) {
          if (row[k] !== '1') continue
          // column 0 and 3 are the one-cell stems; the middle two stretch with the letter's width
          const xa = k === 0 ? 0 : k === 3 ? w - 1 : k === 1 ? 1 : 1 + (w - 2) / 2
          const xb = k === 0 ? 1 : k === 3 ? w : k === 1 ? 1 + (w - 2) / 2 : w - 1
          m.fillRect(x0 + xa * C, y0 + r * 2 * C, (xb - xa) * C, 2 * C)
        }
      })
      for (const poly of DIAG[ch] || []) {
        m.beginPath()
        poly.forEach(([px, py], j) => m[j ? 'lineTo' : 'moveTo'](x0 + (px / 4) * w * C, y0 + py * 2 * C))
        m.closePath()
        m.fill()
      }
    })
  }
  word('GEEK', 2, 8, 5, 3) // 29 cells = 14.5 m
  word('SQUARE', 2, 26, 4, 1)
  // slabs: pale field, then the letter tone drawn through the mask. Neutral warm greys: under the
  // teal evening shade a cool grey goes blue
  const pave = (ctx, tones, joint) => {
    ctx.fillStyle = joint
    ctx.fillRect(0, 0, c.width, c.height)
    for (let r = 0; r < 21; r++) {
      for (let k = 0; k < 33; k++) {
        ctx.fillStyle = tones[(rnd() * tones.length) | 0]
        ctx.fillRect(k * C + 1, r * 2 * C + 1, C - 2, 2 * C - 2)
      }
    }
  }
  pave(g, ['#b6a993', '#b1a48e', '#bbae98', '#b3a690'], '#8d826f')
  const d = document.createElement('canvas')
  d.width = c.width
  d.height = c.height
  const dg = d.getContext('2d')
  pave(dg, ['#77726a', '#736e66', '#7c776f', '#706b63'], '#5c5850')
  dg.globalCompositeOperation = 'destination-in'
  dg.drawImage(mk, 0, 0)
  g.drawImage(d, 0, 0)
  // eleven summers: stains, a little green in the joints
  for (let i = 0; i < 320; i++) {
    g.fillStyle = rnd() < 0.5 ? `rgba(226,218,200,${rnd() * 0.08})` : `rgba(70,62,48,${rnd() * 0.08})`
    g.fillRect(rnd() * c.width, rnd() * c.height, 20 + rnd() * 140, 10 + rnd() * 90)
  }
  for (let i = 0; i < 420; i++) {
    g.fillStyle = `rgba(${80 + rnd() * 30},${100 + rnd() * 30},${56 + rnd() * 20},${0.3 + rnd() * 0.4})`
    if (rnd() < 0.5) g.fillRect(rnd() * c.width, ((rnd() * 21) | 0) * 2 * C - 2, 8 + rnd() * 40, 3)
    else g.fillRect(((rnd() * 33) | 0) * C - 1, rnd() * c.height, 3, 8 + rnd() * 40)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 16
  return t
}

export function PlazaScreen() {
  const on = useGame((s) => !!s.flags.screenOn)
  const plugged = useGame((s) => !!(s.flags.screenPlugged || s.flags.screenOn))
  const lines = useGame((s) => s.credits)
  const panel = useGame((s) => !!s.flags.screenPanel)
  const breaker = useGame((s) => !!s.flags.screenBreaker)
  const loose = useMemo(looseGeo, [])
  const label = useMemo(labelTexture, [])
  const time = useGame((s) => s.time)
  const structure = useMemo(structureGeo, [])
  const ivy = useMemo(ivyGeo, [])
  const band = useMemo(bandTexture, [])
  const apron = useMemo(apronTexture, [])
  const tex = useScroll(on, lines)
  const dark = time !== 'day' && time !== 'morning'
  const [hx, hy] = cell(...HANG)
  return (
    <group position={[PLAZA_SCREEN.x, 0, PLAZA_SCREEN.z]}>
      <mesh geometry={structure} material={steelMat} castShadow receiveShadow />
      {/* GEEK SQUARE in dark slabs; canvas top is north, so it reads walking up from the fountain */}
      <mesh position={[0, 0.137, APRON.z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[APRON.w, APRON.d]} />
        <meshStandardMaterial map={apron} roughness={0.95} polygonOffset polygonOffsetFactor={-6} polygonOffsetUnits={-12} />
      </mesh>
      <mesh geometry={ivy} material={leafMat} castShadow />
      {/* the picture */}
      <mesh position={[0, YC, 0.005]} material={on ? undefined : darkGlass}>
        <planeGeometry args={[W, H]} />
        {on && <meshBasicMaterial map={tex} toneMapped={false} />}
      </mesh>
      {/* cabinet seams, the dead cabinet, the lifted-out one, the one hanging by a corner */}
      {Array.from({ length: COLS - 1 }, (_, i) => (
        <mesh key={'v' + i} position={[-W / 2 + (i + 1) * MW, YC, 0.012]} material={seamMat}>
          <planeGeometry args={[0.014, H]} />
        </mesh>
      ))}
      {Array.from({ length: ROWS - 1 }, (_, i) => (
        <mesh key={'h' + i} position={[0, Y0 + (i + 1) * MH, 0.012]} material={seamMat}>
          <planeGeometry args={[W, 0.014]} />
        </mesh>
      ))}
      {/* the dead cabinet comes back with the rest once the wall boots (playtest: a grey block sat over the names) */}
      {!on && DEAD.map(([c, r]) => (
        <mesh key={c + '-' + r} position={[...cell(c, r), 0.014]} material={darkGlass}>
          <planeGeometry args={[MW - 0.014, MH - 0.014]} />
        </mesh>
      ))}
      {/* the slot of the lifted-out cabinet: an open hole until flags.screenPanel, then part of the picture */}
      {!panel && (
        <>
          <mesh position={[...cell(...GONE), 0.016]}>
            <planeGeometry args={[MW, MH]} />
            <meshBasicMaterial color="#060708" />
          </mesh>
          <mesh geometry={loose} material={steelMat} castShadow />
        </>
      )}
      <Decal art="gig502" p={[LEG - 0.166, 1.5, -0.46]} s={[0.27, 0.386]} rot={[0.05, -Math.PI / 2, 0]} glow={0.15} />
      {/* breaker handle: down until flags.screenBreaker; the label over the box */}
      <mesh position={[LEG - 0.09, breaker ? 1.56 : 1.26, -0.06]} rotation={[breaker ? -0.5 : 0.5, 0, 0]}>
        <boxGeometry args={[0.1, 0.2, 0.05]} />
        <meshStandardMaterial color="#b8432f" roughness={0.6} />
      </mesh>
      <mesh position={[LEG, 1.84, -0.098]}>
        <planeGeometry args={[0.56, 0.105]} />
        <meshStandardMaterial map={label} roughness={0.8} emissive="#fff" emissiveMap={label} emissiveIntensity={0.15} />
      </mesh>
      <group position={[hx - MW / 2, hy + MH / 2, 0.02]} rotation={[0.1, 0, -0.16]}>
        <mesh position={[MW / 2, -MH / 2, 0.06]} material={darkGlass} castShadow>
          <boxGeometry args={[MW, MH, 0.12]} />
        </mesh>
      </group>
      {/* name band under the picture */}
      <mesh position={[0, Y0 - 0.48, 0.076]}>
        <planeGeometry args={[W + 0.34, 0.46]} />
        <meshStandardMaterial map={band} roughness={0.9} emissive="#fff" emissiveMap={band} emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[0, Y0 - 0.48, -0.06]}>
        <boxGeometry args={[W + 0.34, 0.46, 0.14]} />
        <meshStandardMaterial color="#1c1f22" roughness={0.9} />
      </mesh>
      <FeederCable plugged={plugged} />
      {/* standby LED on the switch box; the wall lights the stage and the paving once it is on */}
      <mesh position={[LEG + 0.12, 1.6, -0.085]}>
        <boxGeometry args={[0.04, 0.04, 0.01]} />
        <meshStandardMaterial color={plugged ? '#3f6' : '#311'} emissive={plugged ? '#3f6' : '#000'} emissiveIntensity={plugged ? 2.5 : 0} toneMapped={!plugged} />
      </mesh>
      {on && <pointLight position={[0, YC - 0.5, 3.2]} color="#cfd8ea" intensity={dark ? 26 : 8} distance={22} decay={1.6} />}
    </group>
  )
}
