import { useMemo } from 'react'
import * as THREE from 'three'
import { RV } from './layout.js'
import { RVTrailer as RVTrailerOld } from './RV.jsx'
import { ball, box, fuse, paint, rod, V, xform } from './fableGeo.js'

// Yao Xu's trailer, rebuilt as one merged vertex-colour model: a cream
// travel trailer with a faded orange band, a striped awning over the door,
// framed windows with curtains, propane on the tongue, cinder blocks under the
// jacks and the small mess of somebody actually living here.
// Door (+x, z = 0), rear ladder (-z, x = 0.5), roof height and the solar panel
// spot are the same as the old model, because the story hooks onto them.

const OLD_MODELS = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('oldmodels')

const L = 8 // length along local z
const W = 2.45
const H = 2.7
const FLOOR = 0.75 // underside of the body above the ground (on jacks)
const TOP = FLOOR + H
const SX = W / 2

const C = {
  body: '#ece6d8',
  bodyShade: '#d9d2c0',
  band: '#d8874a',
  bandPale: '#e3a877',
  teal: '#3f6f73',
  alu: '#b4b1a8',
  aluDark: '#7d7a74',
  rubber: '#2b2a28',
  chassis: '#3a3835',
  glassLo: '#1f3136',
  glassHi: '#7fa3aa',
  cream: '#efe6d0',
  curtain: '#b85a44',
  block: '#9a968c',
  door: '#e4decf',
  rust: '#8a5a3a',
  wood: '#8a6a48',
  leaf: '#5d7f45',
  pot: '#b5583a',
  jug: '#4f7fa6',
}

// Colour a part by height: bottom colour to top colour.
function grad(geo, lo, hi) {
  const g = geo.index ? geo.toNonIndexed() : geo
  g.deleteAttribute('uv')
  g.computeBoundingBox()
  const { min, max } = g.boundingBox
  const a = new THREE.Color(lo)
  const b = new THREE.Color(hi)
  const c = new THREE.Color()
  const pos = g.attributes.position
  const arr = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) - min.y) / Math.max(1e-6, max.y - min.y)
    c.copy(a).lerp(b, t * t)
    arr[i * 3] = c.r
    arr[i * 3 + 1] = c.g
    arr[i * 3 + 2] = c.b
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3))
  return g
}

const at = (geo, x, y, z, rot) => xform(geo, { rot, pos: [x, y, z] })
const cyl = (r, h, color, seg = 10, r2 = r) => paint(new THREE.CylinderGeometry(r2, r, h, seg), color)

// The shell: side profile with soft corners, extruded across the width.
function shellGeo() {
  const z0 = -L / 2
  const z1 = L / 2
  const s = new THREE.Shape()
  s.moveTo(z0 + 0.22, FLOOR)
  s.lineTo(z1 - 0.3, FLOOR)
  s.quadraticCurveTo(z1, FLOOR, z1, FLOOR + 0.3)
  s.lineTo(z1, TOP - 0.75)
  s.quadraticCurveTo(z1, TOP, z1 - 0.8, TOP)
  s.lineTo(z0 + 0.5, TOP)
  s.quadraticCurveTo(z0, TOP, z0, TOP - 0.5)
  s.lineTo(z0, FLOOR + 0.22)
  s.quadraticCurveTo(z0, FLOOR, z0 + 0.22, FLOOR)
  const g = new THREE.ExtrudeGeometry(s, {
    depth: W - 0.12, curveSegments: 7, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelOffset: -0.06, bevelSegments: 2,
  })
  g.rotateY(-Math.PI / 2) // shape x -> world z, extrusion -> world -x
  g.translate(SX - 0.06, 0, 0)
  return fuse([paint(g, C.body)], { jitter: 0 })
}

// A framed window on a side wall (sx = +1 door side, -1 far side).
function sideWindow(parts, sx, z, w, h, y, { curtain = 'both', hood = true } = {}) {
  const x = sx * (SX + 0.012)
  parts.push(at(box(0.05, h + 0.16, w + 0.16, C.alu), x, y, z))
  parts.push(at(grad(box(0.03, h, w, '#fff'), C.glassLo, C.glassHi), x + sx * 0.02, y, z))
  // mullion
  parts.push(at(box(0.04, h, 0.04, C.alu), x + sx * 0.03, y, z))
  // curtains drawn to the sides, a narrow strip of the room showing between
  if (curtain === 'both' || curtain === 'left') parts.push(at(box(0.02, h - 0.04, w * 0.3, C.curtain), x + sx * 0.037, y, z - w * 0.33))
  if (curtain === 'both') parts.push(at(box(0.02, h - 0.04, w * 0.24, C.curtain), x + sx * 0.037, y, z + w * 0.36))
  if (curtain === 'shut') parts.push(at(box(0.02, h - 0.04, w - 0.06, C.cream), x + sx * 0.037, y, z))
  if (curtain === 'left') parts.push(at(box(0.02, h * 0.5, w * 0.2, C.curtain), x + sx * 0.037, y - h * 0.2, z + w * 0.2, [0.35, 0, 0]))
  // drip hood over the window
  if (hood) parts.push(at(box(0.16, 0.03, w + 0.24, C.alu), x + sx * 0.07, y + h / 2 + 0.11, z, [0, 0, -sx * 0.35]))
}

function detailGeo() {
  const p = []
  const add = (g) => p.push(g)

  // --- paint: orange band low on both sides, teal pinstripe, panel seams
  for (const sx of [1, -1]) {
    const x = sx * (SX + 0.004)
    add(at(box(0.02, 0.62, L - 0.9, C.band), x, FLOOR + 0.52, -0.05))
    add(at(box(0.02, 0.07, L - 0.9, C.teal), x, FLOOR + 0.93, -0.05))
    add(at(box(0.024, 0.035, L - 0.5, C.alu), x, FLOOR + 0.2, 0)) // lower trim rail
    for (const y of [FLOOR + 1.22, FLOOR + 2.28]) add(at(box(0.012, 0.018, L - 0.7, C.bodyShade), x, y, -0.05))
    // sun-bleached patches in the band
    for (const [z, w] of [[-2.9, 0.9], [0.9, 1.3], [2.8, 0.7]]) add(at(box(0.024, 0.2, w, C.bandPale), x, FLOOR + 0.62 + (z % 0.2), z))
  }
  // band wraps the front and the rear
  add(at(box(W - 0.3, 0.5, 0.02, C.band), 0, FLOOR + 0.58, L / 2 + 0.004))
  add(at(box(W - 0.3, 0.07, 0.02, C.teal), 0, FLOOR + 0.93, L / 2 + 0.004))
  add(at(box(W - 0.3, 0.5, 0.02, C.band), 0, FLOOR + 0.58, -L / 2 - 0.004))
  add(at(box(W - 0.3, 0.07, 0.02, C.teal), 0, FLOOR + 0.93, -L / 2 - 0.004))

  // --- chassis and running gear
  add(at(box(W - 0.5, 0.16, L - 0.6, C.chassis), 0, FLOOR - 0.07, 0))
  for (const sx of [1, -1]) {
    for (const z of [-1.95, -1.1]) {
      // flat tyre, squashed onto the asphalt
      add(at(xform(paint(new THREE.TorusGeometry(0.25, 0.115, 6, 14), C.rubber), { scale: [1, 0.86, 1] }), sx * (SX - 0.16), 0.31, z, [0, Math.PI / 2, 0]))
      add(at(cyl(0.15, 0.2, C.alu, 8), sx * (SX - 0.16), 0.33, z, [0, 0, Math.PI / 2]))
      add(at(cyl(0.06, 0.24, C.rust, 6), sx * (SX - 0.16), 0.33, z, [0, 0, Math.PI / 2]))
    }
    // wheel arch: dark cut-out and a flared lip
    add(at(box(0.03, 0.42, 1.75, C.chassis), sx * (SX + 0.006), FLOOR + 0.16, -1.52))
    add(at(box(0.1, 0.05, 1.9, C.alu), sx * (SX + 0.04), FLOOR + 0.39, -1.52))
    for (const dz of [-0.95, 0.95]) add(at(box(0.1, 0.42, 0.05, C.alu), sx * (SX + 0.04), FLOOR + 0.17, -1.52 + dz))
  }
  // four jacks standing on cinder blocks
  for (const [sx, z] of [[1, 3.35], [-1, 3.35], [1, -3.45], [-1, -3.45]]) {
    const x = sx * (SX - 0.32)
    add(at(box(0.42, 0.2, 0.22, C.block), x, 0.25, z, [0, sx * z * 0.1, 0]))
    add(at(box(0.07, FLOOR - 0.36, 0.07, C.aluDark), x, 0.35 + (FLOOR - 0.36) / 2, z))
    add(at(box(0.2, 0.03, 0.2, C.aluDark), x, 0.365, z))
    add(rod(V(x, 0.42, z), V(x - sx * 0.3, FLOOR - 0.05, z), 0.018, 0.018, C.aluDark, 4))
  }

  // --- tongue (front, +z): A-frame, coupler, jack, two propane bottles, battery box
  for (const sx of [1, -1]) add(rod(V(sx * 0.85, FLOOR - 0.04, L / 2 - 0.2), V(sx * 0.06, FLOOR - 0.04, L / 2 + 1.45), 0.05, 0.05, C.chassis, 4))
  add(at(box(0.16, 0.12, 0.3, C.aluDark), 0, FLOOR - 0.02, L / 2 + 1.55))
  add(at(cyl(0.045, FLOOR + 0.35, C.aluDark, 6), 0, (FLOOR + 0.35) / 2 + 0.03, L / 2 + 1.18))
  add(at(box(0.24, 0.05, 0.24, C.block), 0, 0.18, L / 2 + 1.18))
  add(rod(V(0, FLOOR + 0.42, L / 2 + 1.18), V(0.16, FLOOR + 0.42, L / 2 + 1.18), 0.015, 0.015, C.aluDark, 4))
  for (const sx of [1, -1]) {
    add(at(cyl(0.16, 0.42, C.cream, 10), sx * 0.2, FLOOR + 0.26, L / 2 + 0.45))
    add(at(xform(ball(0.16, C.cream, 1), { scale: [1, 0.55, 1] }), sx * 0.2, FLOOR + 0.47, L / 2 + 0.45))
    add(at(cyl(0.07, 0.1, C.aluDark, 6), sx * 0.2, FLOOR + 0.6, L / 2 + 0.45))
  }
  add(at(box(0.62, 0.05, 0.36, C.chassis), 0, FLOOR + 0.03, L / 2 + 0.45))
  add(at(box(0.36, 0.24, 0.24, C.rubber), 0, FLOOR + 0.12, L / 2 + 0.82))

  // --- front: wide window with a stone guard propped half open, marker lights
  add(at(box(1.86, 0.86, 0.05, C.alu), 0, FLOOR + 1.55, L / 2 + 0.012))
  add(at(grad(box(1.7, 0.7, 0.03, '#fff'), C.glassLo, C.glassHi), 0, FLOOR + 1.55, L / 2 + 0.035))
  for (const dx of [-0.29, 0.29]) add(at(box(0.04, 0.7, 0.04, C.alu), dx, FLOOR + 1.55, L / 2 + 0.045))
  add(at(box(1.6, 0.66, 0.02, C.cream), 0, FLOOR + 1.57, L / 2 + 0.028)) // blind pulled most of the way
  add(at(grad(box(1.7, 0.14, 0.035, '#fff'), C.glassLo, C.glassHi), 0, FLOOR + 1.27, L / 2 + 0.036))
  add(at(box(1.9, 0.03, 0.5, C.alu), 0, FLOOR + 2.1, L / 2 + 0.2, [0.5, 0, 0]))
  for (const dx of [-0.9, 0.9]) add(rod(V(dx, FLOOR + 1.6, L / 2 + 0.04), V(dx, FLOOR + 1.99, L / 2 + 0.4), 0.012, 0.012, C.aluDark, 4))
  for (const dx of [-0.55, 0, 0.55]) add(at(box(0.1, 0.05, 0.04, '#e0903a'), dx, TOP - 0.42, L / 2 - 0.1, [-0.75, 0, 0]))

  // --- rear (-z): small window, tail lights, bumper, plate, ladder up to the roof
  add(at(box(1.06, 0.66, 0.05, C.alu), -0.5, FLOOR + 1.7, -L / 2 - 0.012))
  add(at(grad(box(0.92, 0.52, 0.03, '#fff'), C.glassLo, C.glassHi), -0.5, FLOOR + 1.7, -L / 2 - 0.035))
  add(at(box(0.5, 0.48, 0.02, C.curtain), -0.72, FLOOR + 1.7, -L / 2 - 0.045))
  for (const sx of [1, -1]) {
    add(at(box(0.16, 0.26, 0.05, '#a83a2c'), sx * (SX - 0.22), FLOOR + 0.45, -L / 2 - 0.02))
    add(at(box(0.16, 0.09, 0.055, '#e0903a'), sx * (SX - 0.22), FLOOR + 0.66, -L / 2 - 0.02))
  }
  add(at(box(W - 0.1, 0.12, 0.12, C.alu), 0, FLOOR - 0.02, -L / 2 - 0.1))
  add(at(box(0.36, 0.18, 0.02, C.cream), -0.45, FLOOR + 0.2, -L / 2 - 0.02, [0, 0, 0.08]))
  for (const dx of [0.2, 0.8]) {
    add(rod(V(dx, FLOOR + 0.05, -L / 2 - 0.09), V(dx, TOP + 0.02, -L / 2 - 0.09), 0.022, 0.022, C.alu, 5))
    add(rod(V(dx, TOP + 0.02, -L / 2 - 0.09), V(dx, TOP + 0.14, -L / 2 + 0.1), 0.022, 0.022, C.alu, 5))
    add(rod(V(dx, TOP + 0.14, -L / 2 + 0.1), V(dx, TOP + 0.02, -L / 2 + 0.45), 0.022, 0.022, C.alu, 5))
    for (const y of [FLOOR + 0.5, FLOOR + 2.1]) add(rod(V(dx, y, -L / 2 - 0.09), V(dx, y, -L / 2 + 0.02), 0.014, 0.014, C.alu, 4))
  }
  for (let i = 0; i < 7; i++) add(rod(V(0.2, FLOOR + 0.24 + i * 0.38, -L / 2 - 0.09), V(0.8, FLOOR + 0.24 + i * 0.38, -L / 2 - 0.09), 0.016, 0.016, C.alu, 4))

  // --- windows on the sides
  sideWindow(p, 1, -2.4, 1.3, 0.78, FLOOR + 1.72, { curtain: 'left' })
  sideWindow(p, 1, 2.35, 1.1, 0.78, FLOOR + 1.72, { curtain: 'both' })
  sideWindow(p, -1, 0.5, 1.7, 0.78, FLOOR + 1.72, { curtain: 'both' })
  sideWindow(p, -1, -2.6, 0.8, 0.5, FLOOR + 1.86, { curtain: 'shut' })
  // far side: fridge vent, water fill, shore-power hatch
  add(at(box(0.03, 0.5, 0.6, C.bodyShade), -SX - 0.01, FLOOR + 1.45, 2.8))
  for (let i = 0; i < 5; i++) add(at(box(0.04, 0.025, 0.54, C.alu), -SX - 0.02, FLOOR + 1.27 + i * 0.09, 2.8))
  add(at(box(0.03, 0.2, 0.2, C.alu), -SX - 0.01, FLOOR + 1.25, -1.2))

  // --- door (+x, z = 0): alu frame, slab a little ajar, window, handle, steps
  add(at(box(0.05, 1.98, 0.86, C.alu), SX + 0.01, FLOOR + 1.0, 0))
  add(at(box(0.03, 1.86, 0.74, C.chassis), SX + 0.022, FLOOR + 1.0, 0))
  {
    // hinge on the -z edge; the slab swings out by a few degrees
    const slab = [
      at(box(0.045, 1.86, 0.74, C.door), 0, 0, 0.37),
      at(box(0.05, 0.6, 0.62, C.band), 0.004, -0.55, 0.37),
      at(box(0.05, 0.56, 0.44, C.alu), 0.006, 0.5, 0.37),
      at(grad(box(0.05, 0.46, 0.34, '#fff'), C.glassLo, C.glassHi), 0.014, 0.5, 0.37),
      at(box(0.07, 0.14, 0.05, C.aluDark), 0.03, -0.08, 0.66),
    ]
    for (const g of slab) add(at(g, SX + 0.04, FLOOR + 1.0, -0.37, [0, 0.16, 0]))
  }
  for (const [i, y] of [[0, 0.24], [1, 0.5]]) {
    add(at(box(0.36, 0.035, 0.66, C.aluDark), SX + 0.34 - i * 0.17, y, 0))
    for (const dz of [-0.33, 0.33]) add(rod(V(SX + 0.5 - i * 0.17, y, dz), V(SX + 0.02, y + 0.26, dz), 0.012, 0.012, C.aluDark, 4))
  }
  add(at(box(0.9, 0.02, 0.6, C.rust), SX + 0.95, 0.165, 0, [0, 0.06, 0])) // doormat
  // grab handle by the door
  add(rod(V(SX + 0.07, FLOOR + 0.8, 0.52), V(SX + 0.07, FLOOR + 1.3, 0.52), 0.016, 0.016, C.alu, 5))

  // bracket for the porch lamp (the lamp itself is a story prop)
  add(at(box(0.36, 0.035, 0.05, C.alu), SX + 0.16, 2.5, -0.92))

  // --- awning over the door: roller, faded stripes, two poles, a sagging corner
  {
    const zA = -1.75
    const n = 8
    const sw = 3.5 / n
    const drop = 0.46
    const reach = 1.95
    const len = Math.hypot(reach, drop)
    const ang = -Math.atan2(drop, reach)
    const y0 = TOP - 0.22
    add(at(cyl(0.06, 3.6, C.alu, 8), SX + 0.07, y0 + 0.02, 0, [Math.PI / 2, 0, 0]))
    for (let i = 0; i < n; i++) {
      const col = i % 2 ? C.cream : i === 5 ? C.bandPale : C.band
      const z = zA + sw * (i + 0.5)
      add(at(box(len, 0.02, sw, col), SX + 0.07 + reach / 2, y0 - drop / 2, z, [0, 0, ang]))
      add(at(box(0.02, 0.16, sw, col), SX + 0.07 + reach, y0 - drop - 0.07, z)) // valance
    }
    add(at(cyl(0.025, 3.56, C.alu, 6), SX + 0.07 + reach, y0 - drop, 0, [Math.PI / 2, 0, 0]))
    for (const z of [-1.72, 1.72]) {
      add(rod(V(SX + 0.07 + reach, y0 - drop, z), V(SX + 0.22 + reach, 0.16, z), 0.02, 0.02, C.alu, 5))
      add(rod(V(SX + 0.07 + reach, y0 - drop, z), V(SX + 0.03, y0 - 1.25, z), 0.014, 0.014, C.alu, 4))
    }
  }

  // --- roof: solar panel (same spot as before), air conditioner, vent lid, aerial
  // (the solar rig itself is RVSolarFable.jsx: it changes with the story)
  add(at(box(0.78, 0.26, 1.0, C.bodyShade), -0.25, TOP + 0.13, 2.25))
  add(at(box(0.82, 0.05, 1.04, C.body), -0.25, TOP + 0.27, 2.25))
  for (let i = 0; i < 4; i++) add(at(box(0.6, 0.03, 0.03, C.aluDark), -0.25, TOP + 0.1 + i * 0.04, 1.74))
  add(at(box(0.42, 0.08, 0.42, C.body), -0.55, TOP + 0.06, -2.95, [0.25, 0, 0]))
  add(rod(V(-0.85, TOP, -3.45), V(-0.85, TOP + 0.75, -3.45), 0.014, 0.01, C.aluDark, 4))
  add(rod(V(-1.1, TOP + 0.72, -3.45), V(-0.6, TOP + 0.72, -3.45), 0.01, 0.01, C.aluDark, 4))
  add(rod(V(-1.02, TOP + 0.6, -3.45), V(-0.68, TOP + 0.6, -3.45), 0.01, 0.01, C.aluDark, 4))
  // rain gutter along both roof edges
  for (const sx of [1, -1]) add(at(box(0.04, 0.04, L - 1.4, C.alu), sx * (SX - 0.0), TOP - 0.2, -0.1))

  // --- living outside: chair, crate table with a kettle, plants, water jug, broom
  {
    const chair = []
    chair.push(at(box(0.5, 0.035, 0.45, C.teal), 0, 0.44, 0))
    chair.push(at(box(0.5, 0.5, 0.03, C.teal), 0, 0.76, -0.24, [-0.2, 0, 0]))
    for (const dx of [-0.24, 0.24]) {
      chair.push(rod(V(dx, 0, 0.26), V(dx, 1.0, -0.3), 0.014, 0.014, C.alu, 4))
      chair.push(rod(V(dx, 0, -0.26), V(dx, 0.62, 0.24), 0.014, 0.014, C.alu, 4))
      chair.push(rod(V(dx, 0.62, 0.24), V(dx, 0.62, -0.22), 0.014, 0.014, C.alu, 4))
    }
    for (const g of chair) add(at(g, SX + 1.3, 0.15, 1.4, [0, -0.6, 0]))
  }
  // upturned crate as a table
  add(at(box(0.5, 0.36, 0.38, C.wood), SX + 0.75, 0.33, 2.15, [0, 0.25, 0]))
  for (const y of [0.25, 0.41]) add(at(box(0.52, 0.02, 0.4, C.rubber), SX + 0.75, y, 2.15, [0, 0.25, 0]))
  add(at(cyl(0.085, 0.13, C.aluDark, 8, 0.065), SX + 0.68, 0.58, 2.12))
  add(rod(V(SX + 0.74, 0.6, 2.12), V(SX + 0.86, 0.66, 2.1), 0.012, 0.008, C.aluDark, 4))
  add(at(cyl(0.04, 0.08, C.cream, 7), SX + 0.9, 0.55, 2.26))
  // tomato plant in a bucket, herbs in a trough
  add(at(cyl(0.15, 0.3, C.pot, 8, 0.19), SX + 0.42, 0.3, -1.75))
  add(rod(V(SX + 0.42, 0.42, -1.75), V(SX + 0.42, 1.25, -1.75), 0.01, 0.01, C.wood, 4))
  for (const [dx, y, dz, r] of [[0, 0.62, 0, 0.17], [0.07, 0.86, -0.05, 0.15], [-0.05, 1.06, 0.05, 0.12]]) add(at(ball(r, C.leaf, 0), SX + 0.42 + dx, y, -1.75 + dz))
  for (const [dx, y, dz] of [[0.14, 0.7, 0.06], [-0.1, 0.94, -0.08]]) add(at(ball(0.045, '#c8442e', 0), SX + 0.42 + dx, y, -1.75 + dz))
  add(at(box(0.26, 0.2, 0.7, C.wood), SX + 0.3, 0.25, -2.75))
  for (const [dz, r, c] of [[-0.2, 0.13, C.leaf], [0.02, 0.15, '#7a9a52'], [0.22, 0.12, C.leaf]]) add(at(ball(r, c, 0), SX + 0.3, 0.42, -2.75 + dz))
  // water jug and a broom leaning by the front corner
  add(at(cyl(0.15, 0.4, C.jug, 8), SX + 0.3, 0.35, 3.1))
  add(at(cyl(0.05, 0.08, C.jug, 6), SX + 0.3, 0.59, 3.1))
  add(rod(V(SX + 0.36, 0.2, 3.55), V(SX + 0.03, 1.55, 3.6), 0.016, 0.016, C.wood, 5))
  add(at(box(0.08, 0.14, 0.3, '#c9a24a'), SX + 0.37, 0.23, 3.55, [0, 0, 0.24]))

  return fuse(p, {
    jitter: 0.035,
    seed: 7,
    // road dust low down, a little everywhere else
    stain: { color: '#8f8672', mask: (x, y, z, r) => Math.max(0, 1.5 - y) * 0.16 * r + 0.05 * r },
  })
}

function stickerTexture() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 128
  const g = c.getContext('2d')
  g.fillStyle = '#efe9d8'
  g.fillRect(0, 0, 512, 128)
  g.strokeStyle = '#2f5e5a'
  g.lineWidth = 6
  g.strokeRect(6, 6, 500, 116)
  g.fillStyle = '#2f5e5a'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '700 42px "Helvetica Neue", Arial, sans-serif'
  g.fillText('HISTORIC SITE RANGER', 256, 46)
  g.font = '600 30px "Helvetica Neue", Arial, sans-serif'
  g.fillText('TEMPORARY QUARTERS', 256, 90)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

const shellMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.12, flatShading: true })
const detailMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.15, flatShading: true })
// While the RV's inside windows are being drawn (RVWindowsFable renders the campus from where the
// player's eye would be inside this trailer), the body and whatever sits flat on it are cut away
// so the view isn't blocked by its own walls; the awning, steps and things around it stay.
export const RV_CUTAWAY = { value: 0 }
for (const m of [shellMat, detailMat]) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLcCut = RV_CUTAWAY
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLcLocal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLcLocal = position;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLcLocal;\nuniform float uLcCut;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (uLcCut > 0.5 && abs(vLcLocal.x) < ${(SX + 0.14).toFixed(3)} && abs(vLcLocal.z) < ${(L / 2 + 0.14).toFixed(3)} && vLcLocal.y > ${(FLOOR - 0.02).toFixed(3)} && vLcLocal.y < ${(FLOOR + H + 0.25).toFixed(3)}) discard;`)
  }
}
const asphalt = new THREE.MeshStandardMaterial({ color: '#77706a', roughness: 1 })
const lotMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })

function RVFable() {
  const shell = useMemo(shellGeo, [])
  const detail = useMemo(detailGeo, [])
  const sticker = useMemo(stickerTexture, [])
  return (
    <group>
      <ParkingLot />
      <group position={[RV.x, 0, RV.z]} rotation={[0, RV.rot, 0]}>
        <mesh geometry={shell} material={shellMat} castShadow receiveShadow />
        <mesh geometry={detail} material={detailMat} castShadow receiveShadow />
        <mesh position={[SX + 0.02, FLOOR + 1.5, 0.98]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.84, 0.21]} />
          <meshStandardMaterial map={sticker} roughness={0.8} />
        </mesh>
      </group>
    </group>
  )
}

// Asphalt lot: faded stall lines, concrete wheel stops, a few oil stains.
function ParkingLot() {
  const marks = useMemo(() => {
    const p = []
    for (const x of [-47.5, -36.5]) {
      for (let i = 0; i <= 7; i++) {
        const z = 15 + i * 2.8
        // paint worn through in places
        const gap = (i * 7 + (x < -40 ? 3 : 0)) % 5
        p.push(xform(box(gap === 0 ? 2.6 : 4.6, 0.01, 0.12, '#cfc8b4'), { pos: [x + (gap === 0 ? -1 : 0), 0.158, z] }))
        if (gap === 0) p.push(xform(box(1.1, 0.01, 0.12, '#cfc8b4'), { pos: [x + 1.7, 0.158, z] }))
      }
      for (let i = 0; i < 7; i++) {
        const z = 16.4 + i * 2.8
        const ox = x < -40 ? -1.0 : 1.0
        const skew = ((i * 13) % 7 - 3) * 0.02
        p.push(xform(box(0.24, 0.13, 1.8, '#b9b3a4'), { rot: [0, skew, 0], pos: [x + ox, 0.215, z] }))
      }
    }
    for (const [x, z, r] of [[-38.2, 19.3, 0.5], [-37.6, 27.6, 0.38], [-39.4, 30.4, 0.3], [-46.4, 17.6, 0.42]]) {
      p.push(xform(paint(new THREE.CircleGeometry(r, 9), '#5c5650'), { rot: [-Math.PI / 2, 0, 0], scale: [1, 1, 1], pos: [x, 0.157, z] }))
    }
    return fuse(p, { jitter: 0.05, seed: 3 })
  }, [])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-42, 0.15, 24]} receiveShadow material={asphalt}>
        <planeGeometry args={[13.6, 21.6]} />
      </mesh>
      <mesh geometry={marks} material={lotMat} receiveShadow />
    </group>
  )
}

export function RVTrailer() {
  return OLD_MODELS ? <RVTrailerOld /> : <RVFable />
}
