import { useMemo } from 'react'
import * as THREE from 'three'
import { RV } from './layout.js'
import { useGame } from '../game/store.js'
import { ball, box, fuse, paint, pipe, rod, V, xform } from './fableGeo.js'

// The solar rig on the RV roof, as the first chapter needs it: two framed
// modules on a tilted rail mount, under a season of dust and leaves until the
// player wipes them (flags.panelClean); a twin cable clipped along the roof to
// an entry gland, snapped a little short of it with the copper showing, until
// the player tapes it (flags.cableFixed).
// Everything is in RV-local coordinates. The story hooks sit at the panel
// centre (0, 3.65, -0.8) and at the break (0.75, 3.55, 2.1).

const TOP = 3.45
const TILT = 0.05
const PZ = -0.8 // panel centre
const PY = TOP + 0.15

const C = {
  alu: '#b9b6ad',
  aluDark: '#7f7c75',
  cell: '#1e3350',
  black: '#26262a',
  red: '#a8402f',
  copper: '#e0933c',
  housing: '#e6e0d2',
  seal: '#c9c2b0',
  tape: '#2c57a6',
  tapeDeep: '#234583',
  leafA: '#b0822e',
  leafB: '#8a5a26',
  leafC: '#7d8a3c',
}

const at = (g, x, y, z, rot) => xform(g, { rot, pos: [x, y, z] })
// a point on the tilted panel plane, from panel-local (x, z)
const onPanel = (x, z, lift = 0) => V(x, PY + lift * Math.cos(TILT) - z * Math.sin(TILT), PZ + z * Math.cos(TILT) + lift * Math.sin(TILT))

function tex(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// One module seen from above: 6 x 5 mono cells with clipped corners, two
// busbars each, on a pale backsheet. Flat colours, one soft sky band across.
function cellTexture() {
  return tex(512, 432, (g, w, h) => {
    g.fillStyle = '#d5dbd8'
    g.fillRect(0, 0, w, h)
    const cols = 6
    const rows = 5
    const cw = (w - 20) / cols
    const ch = (h - 20) / rows
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const x = 10 + i * cw + 3
        const y = 10 + j * ch + 3
        const a = cw - 6
        const b = ch - 6
        const k = 11
        g.fillStyle = (i + j) % 2 ? '#1e3350' : '#223a5b'
        g.beginPath()
        g.moveTo(x + k, y); g.lineTo(x + a - k, y); g.lineTo(x + a, y + k); g.lineTo(x + a, y + b - k)
        g.lineTo(x + a - k, y + b); g.lineTo(x + k, y + b); g.lineTo(x, y + b - k); g.lineTo(x, y + k)
        g.closePath()
        g.fill()
        g.fillStyle = '#8ea3b8'
        g.fillRect(x + a * 0.3, y, 2.5, b)
        g.fillRect(x + a * 0.7, y, 2.5, b)
      }
    }
    // the sky lying on the glass
    g.globalAlpha = 0.16
    g.fillStyle = '#bfe0ea'
    g.beginPath(); g.moveTo(w * 0.1, 0); g.lineTo(w * 0.42, 0); g.lineTo(w * 0.12, h); g.lineTo(-w * 0.2, h); g.closePath(); g.fill()
    g.globalAlpha = 0.09
    g.beginPath(); g.moveTo(w * 0.55, 0); g.lineTo(w * 0.66, 0); g.lineTo(w * 0.36, h); g.lineTo(w * 0.25, h); g.closePath(); g.fill()
    g.globalAlpha = 1
  })
}

// A summer of dust: thick along the low edge and in the corners, rain streaks,
// a couple of bird marks. Transparent where the glass still shows.
function dustTexture(seed) {
  return tex(512, 432, (g, w, h) => {
    let s = seed
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    g.fillStyle = 'rgba(176,160,128,0.62)'
    g.fillRect(0, 0, w, h)
    const low = g.createLinearGradient(0, 0, 0, h)
    low.addColorStop(0, 'rgba(160,140,104,0)')
    low.addColorStop(1, 'rgba(160,140,104,0.5)')
    g.fillStyle = low
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(${150 + rnd() * 40},${132 + rnd() * 34},${96 + rnd() * 30},${0.12 + rnd() * 0.2})`
      g.beginPath()
      g.ellipse(rnd() * w, rnd() * h, 30 + rnd() * 80, 18 + rnd() * 40, rnd() * 3, 0, 6.3)
      g.fill()
    }
    // streaks where the rain ran down
    g.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 9; i++) {
      const x = rnd() * w
      g.fillStyle = `rgba(0,0,0,${0.18 + rnd() * 0.25})`
      g.fillRect(x, rnd() * h * 0.3, 5 + rnd() * 12, h * (0.4 + rnd() * 0.5))
    }
    g.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 3; i++) {
      const x = 40 + rnd() * (w - 80)
      const y = 40 + rnd() * (h - 80)
      g.fillStyle = 'rgba(238,236,226,0.95)'
      g.beginPath(); g.ellipse(x, y, 12 + rnd() * 8, 9 + rnd() * 6, rnd() * 3, 0, 6.3); g.fill()
      g.fillStyle = 'rgba(90,96,84,0.8)'
      g.beginPath(); g.ellipse(x + 3, y + 2, 4, 3, 0, 0, 6.3); g.fill()
    }
  })
}

// ---- geometry ---------------------------------------------------------------
const MODULES = [-0.66, 0.66] // panel-local z of each module centre
const MW = 1.46
const ML = 1.26

function mountGeo() {
  const parts = []
  const add = (g) => parts.push(g)
  // module frames (the glass is a textured plane on top)
  for (const mz of MODULES) {
    const c = onPanel(0, mz)
    add(at(box(MW, 0.04, ML, C.aluDark), c.x, c.y, c.z, [TILT, 0, 0]))
    for (const sx of [-1, 1]) {
      const p = onPanel(sx * (MW / 2 - 0.016), mz, 0.006)
      add(at(box(0.032, 0.05, ML, C.alu), p.x, p.y, p.z, [TILT, 0, 0]))
    }
    for (const sz of [-1, 1]) {
      const p = onPanel(0, mz + sz * (ML / 2 - 0.016), 0.006)
      add(at(box(MW, 0.05, 0.032, C.alu), p.x, p.y, p.z, [TILT, 0, 0]))
    }
  }
  // two rails under both modules, mid clamps between them, end clamps outside
  for (const rx of [-0.46, 0.46]) {
    const r = onPanel(rx, 0, -0.05)
    add(at(box(0.05, 0.05, 2.74, C.alu), r.x, r.y, r.z, [TILT, 0, 0]))
    for (const cz of [-1.31, 0, 1.31]) {
      const p = onPanel(rx, cz, 0.034)
      add(at(box(0.07, 0.016, 0.05, C.aluDark), p.x, p.y, p.z, [TILT, 0, 0]))
      add(at(paint(new THREE.CylinderGeometry(0.011, 0.011, 0.016, 6), C.alu), p.x, p.y + 0.014, p.z))
    }
    // legs: short at the low end, longer at the high end, each on a sealed foot
    for (const lz of [-1.15, 1.15]) {
      const top = onPanel(rx, lz, -0.075)
      add(rod(V(top.x, TOP + 0.012, top.z), top, 0.016, 0.016, C.aluDark, 5))
      add(at(box(0.15, 0.012, 0.11, C.seal), top.x, TOP + 0.006, top.z))
      add(at(box(0.11, 0.014, 0.075, C.alu), top.x, TOP + 0.018, top.z))
      for (const bx of [-0.035, 0.035]) add(at(paint(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 6), C.aluDark), top.x + bx, TOP + 0.03, top.z))
    }
  }
  // junction box hanging off the low edge, leads dropping to the roof
  const jb = onPanel(0.5, 1.31, -0.05)
  add(at(box(0.17, 0.05, 0.11, C.black), jb.x, jb.y, jb.z + 0.03, [TILT, 0, 0]))
  // entry gland near the nose: sealant skirt, sloped housing, two gland nuts
  add(at(box(0.3, 0.012, 0.34, C.seal), 0.62, TOP + 0.006, 2.5))
  add(at(box(0.22, 0.07, 0.2, C.housing), 0.62, TOP + 0.045, 2.54))
  add(at(box(0.22, 0.07, 0.12, C.housing), 0.62, TOP + 0.032, 2.41, [-0.5, 0, 0]))
  for (const dx of [-0.045, 0.045]) {
    add(rod(V(0.62 + dx, TOP + 0.03, 2.3), V(0.62 + dx, TOP + 0.036, 2.38), 0.021, 0.021, C.aluDark, 6))
  }
  // cable clips screwed to the roof
  for (const [x, z] of CLIPS) {
    add(at(box(0.13, 0.008, 0.035, C.alu), x, TOP + 0.036, z))
    for (const sx of [-1, 1]) {
      add(at(box(0.012, 0.036, 0.035, C.alu), x + sx * 0.056, TOP + 0.02, z))
      add(at(box(0.04, 0.006, 0.035, C.alu), x + sx * 0.078, TOP + 0.004, z))
    }
  }
  return fuse(parts, { jitter: 0.03, seed: 31 })
}

// The run of the twin cable over the roof (centre line; the two conductors sit
// either side of it). It snaps between z = BREAK[0] and BREAK[1].
const RUN = [[0.5, 0.56], [0.52, 0.72], [0.6, 0.98], [0.68, 1.22], [0.64, 1.48], [0.6, 1.68]]
const CLIPS = [[0.6, 0.98], [0.64, 1.48], [0.62, 2.16]]
const BREAK = [1.78, 2.02]
const CY = TOP + 0.02
const R = 0.013
const OFF = 0.02

function cableGeo() {
  const parts = []
  for (const [side, col] of [[-1, C.red], [1, C.black]]) {
    const jb = onPanel(0.5 + side * 0.04, 1.33, -0.06)
    const pts = [jb, V(jb.x, jb.y - 0.05, jb.z + 0.06), ...RUN.map(([x, z]) => V(x + side * OFF, CY, z))]
    parts.push(pipe(pts, R, col, 40, 5))
  }
  return fuse(parts, { jitter: 0.02, seed: 32 })
}

// a fan of bare strands at the end of a conductor
function strands(parts, p, dir, seed) {
  let s = seed
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  parts.push(rod(p, p.clone().addScaledVector(dir, 0.018), 0.008, 0.008, C.copper, 5))
  for (let i = 0; i < 7; i++) {
    const d = dir.clone().add(V((rnd() - 0.5) * 0.9, (rnd() - 0.2) * 0.8, (rnd() - 0.5) * 0.5)).normalize()
    const a = p.clone().addScaledVector(dir, 0.012)
    parts.push(rod(a, a.clone().addScaledVector(d, 0.035 + rnd() * 0.03), 0.0032, 0.0022, C.copper, 3))
  }
}

function brokenGeo() {
  const parts = []
  ;[[-1, C.red], [1, C.black]].forEach(([side, col], k) => {
    const x = 0.6 + side * OFF
    // panel side: lifts off the roof, kinked sideways where it was pulled
    const endA = V(x + side * 0.03 + 0.02, CY + 0.075 - k * 0.02, BREAK[0] + 0.02 + k * 0.03)
    parts.push(pipe([V(x, CY, 1.68), V(x + 0.005, CY + 0.012, 1.72), V(x + side * 0.02, CY + 0.05, BREAK[0] - 0.02), endA], R, col, 10, 5))
    strands(parts, endA, V(side * 0.3, 0.55, 0.75).normalize(), 5 + k)
    // gland side: a short stub lying where it fell
    const xg = 0.62 + side * 0.045
    const endB = V(xg - side * 0.05 + 0.03, CY + 0.03 + k * 0.025, BREAK[1] + k * 0.03)
    parts.push(pipe([V(xg, TOP + 0.032, 2.32), V(xg, CY + 0.004, 2.2), V(xg - side * 0.02, CY + 0.004, 2.1), endB], R, col, 10, 5))
    strands(parts, endB, V(-side * 0.2, 0.35, -0.9).normalize(), 11 + k)
  })
  return fuse(parts, { jitter: 0.03, seed: 33 })
}

function fixedGeo() {
  const parts = []
  for (const [side, col] of [[-1, C.red], [1, C.black]]) {
    const x = 0.6 + side * OFF
    const xg = 0.62 + side * 0.045
    const pts = [V(x, CY, 1.68), V(x, CY + 0.006, 1.8), V(x + side * 0.006, CY + 0.014, 1.9), V(xg - side * 0.012, CY + 0.008, 2.04), V(xg, CY + 0.004, 2.2), V(xg, TOP + 0.032, 2.32)]
    parts.push(pipe(pts, R, col, 20, 5))
    // the splice: a fat, slightly uneven wrap of blue tape with a loose tail
    const zc = 1.9 + side * 0.035
    const xc = x + side * 0.006
    parts.push(rod(V(xc, CY + 0.013, zc - 0.075), V(xc, CY + 0.015, zc + 0.075), 0.022, 0.024, C.tape, 7))
    parts.push(rod(V(xc, CY + 0.014, zc - 0.03), V(xc + 0.002, CY + 0.016, zc + 0.045), 0.027, 0.026, C.tapeDeep, 7))
    parts.push(rod(V(xc, CY + 0.013, zc - 0.1), V(xc, CY + 0.013, zc - 0.07), 0.018, 0.02, C.tapeDeep, 7))
    parts.push(at(box(0.03, 0.002, 0.022, C.tape), xc + side * 0.03, CY + 0.03, zc + 0.05, [0, 0.4, side * 0.7]))
  }
  // the rest of the roll, left where the job was done
  const roll = new THREE.TorusGeometry(0.035, 0.014, 5, 12)
  parts.push(at(paint(roll, C.tape), 0.84, TOP + 0.015, 1.86, [Math.PI / 2, 0, 0]))
  parts.push(at(paint(new THREE.CylinderGeometry(0.023, 0.023, 0.026, 10, 1, true), '#d8cfb8'), 0.84, TOP + 0.015, 1.86))
  return fuse(parts, { jitter: 0.03, seed: 34 })
}

// dry leaves, twigs and grit lying on the glass
function litterGeo() {
  const parts = []
  let s = 77
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const leaf = (x, z, c, size, ry, curl) => {
    const g = new THREE.BufferGeometry()
    const l = size
    const w = size * 0.42
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      -l / 2, 0, 0, 0, curl, w / 2, 0, 0.004, 0,
      -l / 2, 0, 0, 0, 0.004, 0, 0, curl, -w / 2,
      l / 2, curl * 1.4, 0, 0, 0.004, 0, 0, curl, w / 2,
      l / 2, curl * 1.4, 0, 0, curl, -w / 2, 0, 0.004, 0,
    ], 3))
    g.computeVertexNormals()
    const p = onPanel(x, z, 0.03)
    parts.push(at(paint(g, c), p.x, p.y, p.z, [TILT, ry, 0]))
    const q = onPanel(x + Math.cos(ry) * l * 0.62, z - Math.sin(ry) * l * 0.62, 0.034)
    parts.push(rod(V(p.x + Math.cos(ry) * l * 0.48, p.y + 0.004, p.z - Math.sin(ry) * l * 0.48), q, 0.003, 0.002, C.leafB, 3))
  }
  const cols = [C.leafA, C.leafB, C.leafC, C.leafA, '#c79a3c']
  for (let i = 0; i < 13; i++) {
    const low = rnd() < 0.5 // more of them slid down to the low edge
    leaf((rnd() - 0.5) * 1.25, low ? 0.7 + rnd() * 0.5 : (rnd() - 0.5) * 2.3, cols[i % cols.length], 0.11 + rnd() * 0.09, rnd() * 6.3, 0.012 + rnd() * 0.02)
  }
  // a twig and a few seed husks
  const t0 = onPanel(-0.45, -0.3, 0.034)
  const t1 = onPanel(-0.05, -0.52, 0.036)
  parts.push(rod(t0, t1, 0.006, 0.004, '#6b5238', 4))
  parts.push(rod(onPanel(-0.2, -0.44, 0.036), onPanel(-0.12, -0.3, 0.05), 0.004, 0.002, '#6b5238', 3))
  for (let i = 0; i < 10; i++) {
    const p = onPanel((rnd() - 0.5) * 1.3, 1.05 + rnd() * 0.18, 0.032)
    parts.push(at(ball(0.012 + rnd() * 0.01, rnd() < 0.5 ? '#8f7d5c' : '#a39068'), p.x, p.y, p.z))
  }
  return fuse(parts, { jitter: 0.06, seed: 35 })
}

const flatMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.15, flatShading: true })
const litterMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide })

export function RoofSolar() {
  const clean = useGame((s) => s.flags.panelClean)
  const fixed = useGame((s) => s.flags.cableFixed)
  const g = useMemo(() => ({ mount: mountGeo(), cable: cableGeo(), broken: brokenGeo(), fixed: fixedGeo(), litter: litterGeo() }), [])
  const glassMat = useMemo(() => {
    const map = cellTexture()
    return new THREE.MeshStandardMaterial({ map, roughness: 0.28, metalness: 0.2, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.05 })
  }, [])
  const dustMats = useMemo(() => [3, 19].map((seed) => new THREE.MeshStandardMaterial({ map: dustTexture(seed), transparent: true, roughness: 1, depthWrite: false })), [])
  return (
    <group position={[RV.x, 0, RV.z]} rotation={[0, RV.rot, 0]}>
      <mesh geometry={g.mount} material={flatMat} castShadow receiveShadow />
      <mesh geometry={g.cable} material={flatMat} castShadow />
      <mesh geometry={fixed ? g.fixed : g.broken} material={flatMat} castShadow />
      {MODULES.map((mz, i) => {
        const p = onPanel(0, mz, 0.0215)
        const d = onPanel(0, mz, 0.0245)
        return (
          <group key={mz}>
            <mesh position={[p.x, p.y, p.z]} rotation={[-Math.PI / 2 + TILT, 0, 0]} material={glassMat} receiveShadow>
              <planeGeometry args={[MW - 0.06, ML - 0.06]} />
            </mesh>
            {!clean && (
              <mesh position={[d.x, d.y, d.z]} rotation={[-Math.PI / 2 + TILT, 0, i ? Math.PI : 0]} material={dustMats[i]}>
                <planeGeometry args={[MW - 0.06, ML - 0.06]} />
              </mesh>
            )}
          </group>
        )
      })}
      {!clean && <mesh geometry={g.litter} material={litterMat} castShadow />}
    </group>
  )
}
