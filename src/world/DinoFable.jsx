import { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { DINO } from './layout.js'
import { mulberry32 } from './random.js'
import { plaqueTexture, signaturesTexture, stripesTexture } from './textures.js'
import { posterTexture } from './posterTextures.js'
import { Flamingo } from './GardenFable.jsx'
import { useGame } from '../game/store.js'
import { V, ball, box, cone, fuse, longBone, paint, pipe, place, rod, taperPipe, xform } from './fableGeo.js'

// 老丹, second take: a resin-cast T. rex skeleton in a modern walking pose,
// neck stretched forward, jaws open, on a steel armature. Vines climb from the
// plinth into the rib cage and flower there. The party hat is wired on.
//
// The whole skeleton is three merged meshes (body, skull, greenery), so it is
// far cheaper to draw than the first version even though it has more detail.
// The old model is still in Dino.jsx; add ?oldmodels to the URL to see it.

const BONE = ['#dccfb2', '#d1c3a3', '#c4b592']
const BONE_DARK = '#a8987a'
const TOOTH = '#e9dfc6'
const STEEL = '#4b4039'
const LEAF = ['#5f7a3c', '#6f8a40', '#4b6a36', '#7d9440']
const FLOWER = ['#f0c93a', '#e8b82e', '#f6dc6a']
const UPV = V(0, 1, 0)

const boneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, flatShading: true })
const greenMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, side: THREE.DoubleSide })
const concrete = new THREE.MeshStandardMaterial({ color: '#a7a397', roughness: 0.95 })
const concreteDark = new THREE.MeshStandardMaterial({ color: '#928e82', roughness: 1 })
const wire = new THREE.MeshStandardMaterial({ color: '#3a3430', roughness: 0.7, metalness: 0.5 })
const pink = new THREE.MeshStandardMaterial({ color: '#e7a9b3', roughness: 0.55 })
const pinkFaded = new THREE.MeshStandardMaterial({ color: '#efc9c6', roughness: 0.6 })
const black = new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: 0.6 })

// Moss and grime: heavy near the feet, a few flecks everywhere else.
const mossStain = {
  color: '#7c8450',
  mask: (x, y, z, r) => Math.min(0.75, Math.max(0, (1.1 - y) / 1.1) * (0.35 + r * 0.6) + (r > 0.94 ? 0.3 : 0)),
}

// ---------------------------------------------------------------- spine

// Tail tip (+x) to the back of the skull (-x). Metres above the plinth top.
const SPINE = new THREE.CatmullRomCurve3([
  V(6.7, 2.95, 0.75),
  V(5.6, 2.72, 0.5),
  V(4.2, 2.72, 0.2),
  V(2.6, 2.98, 0.03),
  V(1.2, 3.22, 0),
  V(0.2, 3.34, 0),
  V(-1.0, 3.36, 0),
  V(-2.0, 3.22, 0),
  V(-2.65, 3.42, 0),
  V(-3.0, 3.95, 0),
  V(-3.2, 4.42, 0),
  V(-3.5, 4.66, 0),
])
const SKULL_AT = [-3.5, 4.66, 0]
const HIP_X = 0.6
const SHOULDER_X = -2.05

function spineFrames(n) {
  const out = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const p = SPINE.getPointAt(u)
    const t = SPINE.getTangentAt(u).normalize()
    const b = t.clone().cross(UPV).normalize()
    const up = b.clone().cross(t).normalize()
    out.push({ p, t, up, b })
  }
  return out
}

function buildBody() {
  const rnd = mulberry32(7)
  const tone = () => BONE[Math.floor(rnd() * BONE.length)]
  const parts = []
  const N = 60
  const fr = spineFrames(N)
  const step = SPINE.getLength() / N
  let iHip = 0
  let iSh = 0
  fr.forEach((f, i) => {
    if (Math.abs(f.p.x - HIP_X) < Math.abs(fr[iHip].p.x - HIP_X)) iHip = i
    if (Math.abs(f.p.x - SHOULDER_X) < Math.abs(fr[iSh].p.x - SHOULDER_X)) iSh = i
  })

  // vertebrae
  fr.forEach((f, i) => {
    let r, h, wing, chev = 0
    if (i < iHip) {
      const k = i / iHip
      r = 0.028 + 0.14 * Math.pow(k, 0.8)
      h = 0.03 + 0.34 * k * k
      wing = k > 0.45 ? 0.5 * (k - 0.3) : 0
      chev = k < 0.9 ? 0.04 + 0.36 * k : 0
    } else if (i <= iSh) {
      const k = (i - iHip) / (iSh - iHip)
      r = 0.17
      h = 0.44 - 0.1 * k
      wing = 0.34
    } else {
      const k = (i - iSh) / (N - iSh)
      r = 0.16 - 0.05 * k
      h = 0.3 - 0.18 * k
      wing = 0.26 - 0.06 * k
    }
    const c = tone()
    const local = []
    const centrum = new THREE.CylinderGeometry(r, r * 0.92, step * 0.7, 6)
    centrum.rotateZ(Math.PI / 2)
    local.push(paint(centrum, c))
    // neural spine, raked back toward the tail
    local.push(xform(box(step * 0.5, h, 0.05, c), { rot: [0, 0, 0.18], pos: [-0.03 * h, r * 0.8 + h / 2, 0] }))
    if (wing > 0.02) local.push(xform(box(step * 0.36, 0.045, wing * 2, c), { pos: [0, r * 0.65, 0] }))
    if (chev > 0.02) local.push(xform(box(step * 0.3, chev, 0.04, BONE_DARK), { rot: [0, 0, 0.5], pos: [-chev * 0.22, -(r * 0.75 + chev / 2), 0] }))
    for (const g of local) parts.push(place(g, f.p, f.t, f.up, f.b))
  })

  // ribs: eleven pairs between hips and shoulders
  const ribIdx = []
  for (let i = iHip + 2; i <= iSh; i++) ribIdx.push(i)
  ribIdx.forEach((idx, n) => {
    const f = fr[idx]
    const k = n / (ribIdx.length - 1) // 0 at the hips, 1 at the shoulders
    const bell = Math.sin(Math.pow(k, 0.8) * Math.PI)
    const w = 0.42 + 0.4 * bell + 0.1 * k
    const h = 0.55 + 0.85 * Math.pow(bell, 0.7) + 0.3 * k
    const sweep = -0.28 * h // ribs rake back toward the tail
    for (const s of [1, -1]) {
      const pts = [
        [0, 0.1, s * 0.12], [sweep * 0.05, 0.08, s * w * 0.7], [sweep * 0.4, -h * 0.4, s * w],
        [sweep * 0.8, -h * 0.82, s * w * 0.78], [sweep, -h, s * w * 0.5],
      ].map(([x, y, z]) => f.p.clone().addScaledVector(f.t, x).addScaledVector(f.up, y).addScaledVector(f.b, z))
      parts.push(taperPipe(pts, 0.048, 0.022, tone(), 9, 5))
    }
  })
  // short neck ribs
  for (let i = iSh + 2; i < N - 1; i += 2) {
    const f = fr[i]
    for (const s of [1, -1]) {
      const a = f.p.clone().addScaledVector(f.b, s * 0.16).addScaledVector(f.up, -0.05)
      const b = a.clone().addScaledVector(f.t, -0.3).addScaledVector(f.up, -0.2).addScaledVector(f.b, s * 0.05)
      parts.push(rod(a, b, 0.03, 0.012, tone(), 5))
    }
  }

  // pelvis: two ilium blades, pubis with its boot, ischium
  const ilium = new THREE.Shape()
  ilium.moveTo(-0.45, 3.28)
  ilium.quadraticCurveTo(-0.3, 3.78, 0.5, 3.86)
  ilium.quadraticCurveTo(1.3, 3.8, 1.62, 3.42)
  ilium.lineTo(1.4, 3.16)
  ilium.lineTo(0.9, 3.02)
  ilium.quadraticCurveTo(0.6, 3.2, 0.3, 3.0)
  ilium.lineTo(-0.2, 3.04)
  ilium.closePath()
  for (const s of [1, -1]) {
    const g = new THREE.ExtrudeGeometry(ilium, { depth: 0.07, bevelEnabled: false, curveSegments: 5 })
    g.translate(0, 0, s * 0.3 - 0.035)
    parts.push(paint(g, BONE[1]))
    parts.push(longBone(V(0.42, 3.0, s * 0.24), V(-0.3, 1.74, s * 0.07), 0.075, BONE[2], 6, 1.3, 1.2))
    parts.push(longBone(V(0.85, 3.0, s * 0.24), V(1.72, 2.12, s * 0.06), 0.06, BONE[2], 6, 1.3, 1.5))
  }
  parts.push(longBone(V(-0.62, 1.72, 0), V(0.22, 1.62, 0), 0.085, BONE[1], 6, 1.2, 1.0))

  // legs, mid-stride: right leg forward, left leg pushing off
  const leg = (s, knee, ankle, ball3, toeLen, lift) => {
    const hip = V(HIP_X, 3.08, s * 0.46)
    parts.push(longBone(hip, knee, 0.175, BONE[0], 8, 1.5, 1.55))
    parts.push(longBone(knee, ankle, 0.135, BONE[1], 8, 1.65, 1.3))
    // fibula, the thin splint alongside
    parts.push(rod(knee.clone().add(V(0.06, -0.08, s * 0.13)), ankle.clone().add(V(0.03, 0.1, s * 0.1)), 0.04, 0.025, BONE[2], 5))
    for (const dz of [-0.07, 0, 0.07]) {
      parts.push(longBone(ankle.clone().add(V(0, 0, dz)), ball3.clone().add(V(0, 0, dz * 1.6)), 0.05, BONE[dz ? 2 : 0], 5, 1.3, 1.5))
    }
    // three toes and the little dew claw
    for (const a of [-0.42, 0, 0.42]) {
      const base = ball3.clone().add(V(0, 0, a * 0.28))
      const len = toeLen * (a ? 0.82 : 1)
      const mid = base.clone().add(V(-Math.cos(a) * len * 0.55, lift * 0.5 - 0.03, Math.sin(a) * len * 0.55))
      const tip = base.clone().add(V(-Math.cos(a) * len, lift - 0.06, Math.sin(a) * len))
      parts.push(longBone(base, mid, 0.05, BONE[1], 5, 1.4, 1.3))
      parts.push(longBone(mid, tip, 0.042, BONE[0], 5, 1.3, 1.2))
      parts.push(rod(tip, tip.clone().add(V(-Math.cos(a) * 0.2, -0.05, Math.sin(a) * 0.2)), 0.04, 0.006, BONE_DARK, 5))
    }
    const dew = ankle.clone().lerp(ball3, 0.7).add(V(0.05, 0, -s * 0.1))
    parts.push(rod(dew, dew.clone().add(V(-0.1, -0.16, -s * 0.1)), 0.03, 0.006, BONE_DARK, 5))
  }
  leg(1, V(-0.5, 2.02, 0.62), V(0.1, 0.82, 0.62), V(-0.42, 0.13, 0.62), 0.62, 0)
  leg(-1, V(0.05, 1.9, -0.62), V(1.32, 1.2, -0.62), V(1.42, 0.32, -0.62), 0.6, -0.2)

  // shoulder girdle and the famously tiny arms
  for (const s of [1, -1]) {
    const glenoid = V(-2.62, 2.5, s * 0.5)
    parts.push(xform(rod(V(0, 0, 0), V(1.15, 0.52, 0), 0.085, 0.05, BONE[1], 5), { scale: [1, 1, 0.4], pos: [glenoid.x, glenoid.y, s * 0.56] }))
    parts.push(xform(ball(0.16, BONE[2]), { scale: [1, 1, 0.35], pos: [glenoid.x - 0.08, glenoid.y - 0.1, s * 0.46] }))
    const elbow = V(-2.5, 2.08, s * 0.56)
    const wrist = V(-2.84, 1.95, s * 0.5)
    parts.push(longBone(glenoid, elbow, 0.048, BONE[0], 6))
    parts.push(longBone(elbow, wrist, 0.036, BONE[1], 6))
    for (const dz of [0.035, -0.035]) {
      const k = wrist.clone().add(V(-0.12, -0.03, dz))
      parts.push(rod(wrist, k, 0.022, 0.018, BONE[0], 4))
      parts.push(rod(k, k.clone().add(V(-0.07, -0.1, 0)), 0.02, 0.004, BONE_DARK, 4))
    }
  }

  const bones = fuse(parts, { jitter: 0.07, seed: 11, stain: mossStain })

  // steel armature: two posts, a tail prop and a neck rod, bolted to the plinth
  const steel = [
    rod(V(0.78, 0, 0), V(0.72, 3.02, 0), 0.07, 0.055, STEEL, 6),
    rod(V(-1.7, 0, 0), V(-1.75, 2.02, 0), 0.06, 0.05, STEEL, 6),
    rod(V(-2.3, 1.95, 0), V(-1.2, 2.05, 0), 0.035, 0.035, STEEL, 5),
    rod(V(1.5, 0, 0.1), V(3.5, 2.62, 0.12), 0.04, 0.03, STEEL, 5),
    rod(V(-1.9, 2.1, 0), V(-2.75, 3.3, 0), 0.03, 0.025, STEEL, 5),
    xform(box(0.5, 0.04, 0.4, STEEL), { pos: [0.78, 0.02, 0] }),
    xform(box(0.4, 0.04, 0.34, STEEL), { pos: [-1.7, 0.02, 0] }),
    xform(box(0.3, 0.04, 0.26, STEEL), { pos: [1.5, 0.02, 0.1] }),
  ]
  const steelGeo = fuse(steel, { jitter: 0.12, seed: 5, stain: { color: '#8a5234', mask: (x, y, z, r) => (r > 0.6 ? 0.5 : 0.1) } })
  const out = mergeGeometries([bones, steelGeo], false)
  bones.dispose()
  steelGeo.dispose()
  return out
}

// ---------------------------------------------------------------- skull

// Local skull space: origin at the back of the head, snout toward -x.
const snoutTaper = (x) => {
  const k = THREE.MathUtils.clamp((x + 1.5) / 1.15, 0, 1)
  return 0.4 + 0.6 * k * k * (3 - 2 * k)
}
const SKULL_W = 0.74
const JAW_HINGE = [0.04, -0.4]
const JAW_OPEN = 0.36
const jawHalf = (x) => 0.07 + 0.25 * THREE.MathUtils.clamp((x + 1.4) / 1.4, 0, 1)

function ring(cx, cy, rx, ry, n = 10) {
  const p = new THREE.Path()
  for (let i = 0; i <= n; i++) {
    const a = (-i / n) * Math.PI * 2
    const x = cx + Math.cos(a) * rx
    const y = cy + Math.sin(a) * ry
    if (i === 0) p.moveTo(x, y)
    else p.lineTo(x, y)
  }
  return p
}
function poly(pts) {
  const p = new THREE.Path()
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)))
  p.closePath()
  return p
}

function buildSkull() {
  const parts = []
  // cranium and snout, side profile with the four big windows
  const s = new THREE.Shape()
  s.moveTo(0.06, -0.44)
  s.lineTo(0.16, -0.02)
  s.lineTo(0.1, 0.3)
  s.lineTo(-0.08, 0.37)
  s.lineTo(-0.36, 0.33)
  s.lineTo(-0.5, 0.4)
  s.lineTo(-0.66, 0.31)
  s.lineTo(-0.98, 0.2)
  s.lineTo(-1.3, 0.13)
  s.quadraticCurveTo(-1.5, 0.06, -1.52, -0.08)
  s.lineTo(-1.5, -0.24)
  s.lineTo(-1.2, -0.31)
  s.lineTo(-0.82, -0.35)
  s.lineTo(-0.52, -0.3)
  s.lineTo(-0.34, -0.36)
  s.lineTo(-0.14, -0.47)
  s.closePath()
  s.holes.push(ring(-1.33, 0, 0.085, 0.045, 8)) // nostril
  s.holes.push(poly([[-1.1, -0.12], [-0.92, 0.07], [-0.7, 0.13], [-0.66, -0.17], [-0.84, -0.2]])) // antorbital window
  s.holes.push(ring(-0.47, 0.07, 0.075, 0.14, 8)) // eye socket
  s.holes.push(poly([[-0.28, 0.2], [-0.04, 0.22], [0.02, -0.02], [-0.02, -0.3], [-0.2, -0.26], [-0.14, -0.04]])) // temporal window
  const g = new THREE.ExtrudeGeometry(s, { depth: SKULL_W, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 1, curveSegments: 6 })
  g.translate(0, 0, -SKULL_W / 2)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    // narrow toward the snout, and pinch the top a little so it is not a slab
    pos.setZ(i, pos.getZ(i) * snoutTaper(x) * (y > 0.1 ? 1 - (y - 0.1) * 0.9 : 1))
  }
  parts.push(paint(g, BONE[0]))
  // brow horns and cheek flanges give the sides some relief
  for (const z of [1, -1]) {
    parts.push(xform(ball(0.09, BONE[1]), { scale: [1.5, 0.8, 0.7], pos: [-0.5, 0.33, z * 0.25] }))
    parts.push(xform(ball(0.1, BONE[2]), { scale: [1.2, 0.9, 0.5], pos: [-0.3, -0.3, z * 0.37] }))
    parts.push(xform(box(0.5, 0.05, 0.05, BONE[1]), { rot: [0, 0, 0.3], pos: [-0.85, 0.2, z * 0.14] }))
  }
  // upper teeth
  const edge = [[-1.5, -0.24], [-1.2, -0.31], [-0.82, -0.35], [-0.52, -0.3]]
  const edgeY = (x) => {
    for (let i = 0; i < edge.length - 1; i++) {
      if (x <= edge[i + 1][0]) return THREE.MathUtils.mapLinear(x, edge[i][0], edge[i + 1][0], edge[i][1], edge[i + 1][1])
    }
    return edge[edge.length - 1][1]
  }
  const rnd = mulberry32(3)
  for (let i = 0; i < 13; i++) {
    const x = -1.47 + i * 0.072
    const h = 0.1 + 0.13 * Math.sin((i / 12) * Math.PI) * (0.7 + rnd() * 0.5)
    for (const z of [1, -1]) {
      parts.push(xform(cone(0.034, h, TOOTH, 5), { rot: [Math.PI, 0, -0.12], pos: [x, edgeY(x) - h / 2 + 0.03, z * (SKULL_W / 2 * snoutTaper(x) - 0.03)] }))
    }
  }
  for (const z of [-0.07, 0.07]) parts.push(xform(cone(0.028, 0.12, TOOTH, 5), { rot: [Math.PI, 0, 0], pos: [-1.52, -0.28, z] }))

  // lower jaw: two plates meeting at the chin, swung open on the hinge
  const jaw = []
  const m = new THREE.Shape()
  m.moveTo(0.1, 0.03)
  m.lineTo(-0.1, 0.12)
  m.lineTo(-0.3, 0.05)
  m.lineTo(-1.3, 0.0)
  m.lineTo(-1.4, -0.05)
  m.lineTo(-1.38, -0.16)
  m.lineTo(-1.0, -0.21)
  m.lineTo(-0.5, -0.27)
  m.lineTo(-0.12, -0.24)
  m.lineTo(0.14, -0.1)
  m.closePath()
  m.holes.push(ring(-0.36, -0.1, 0.12, 0.045, 8))
  for (const z of [1, -1]) {
    const pg = new THREE.ExtrudeGeometry(m, { depth: 0.07, bevelEnabled: false })
    pg.translate(0, 0, -0.035)
    const pp = pg.attributes.position
    for (let i = 0; i < pp.count; i++) pp.setZ(i, pp.getZ(i) + z * jawHalf(pp.getX(i)))
    jaw.push(paint(pg, BONE[1]))
    for (let i = 0; i < 11; i++) {
      const x = -1.34 + i * 0.075
      const h = 0.08 + 0.09 * Math.sin((i / 10) * Math.PI) * (0.7 + rnd() * 0.5)
      jaw.push(xform(cone(0.03, h, TOOTH, 5), { rot: [0, 0, 0.1], pos: [x, h / 2 - 0.01, z * jawHalf(x)] }))
    }
  }
  jaw.push(xform(box(0.1, 0.13, 0.16, BONE[2]), { pos: [-1.36, -0.1, 0] }))
  for (const j of jaw) parts.push(xform(j, { rot: [0, 0, JAW_OPEN], pos: [JAW_HINGE[0], JAW_HINGE[1], 0] }))
  return fuse(parts, { jitter: 0.06, seed: 23, stain: { color: '#7c8450', mask: (x, y, z, r) => (r > 0.93 ? 0.3 : 0) } })
}

// ---------------------------------------------------------------- greenery

function buildGreenery() {
  const rnd = mulberry32(31)
  const parts = []
  const leaf = (p, s = 1) => {
    const g = paint(new THREE.OctahedronGeometry(0.1 * s, 0), LEAF[Math.floor(rnd() * LEAF.length)])
    parts.push(xform(g, { scale: [1, 0.22, 0.65], rot: [rnd() * 6, rnd() * 6, rnd() * 6], pos: [p.x, p.y, p.z] }))
  }
  const vine = (pts, r = 0.022, every = 0.12, spread = 0.1) => {
    const v = pts.map((p) => V(...p))
    parts.push(pipe(v, r, '#566b38', pts.length * 5, 4))
    const curve = new THREE.CatmullRomCurve3(v)
    const n = Math.floor(curve.getLength() / every)
    for (let i = 0; i <= n; i++) {
      const p = curve.getPointAt(i / n)
      p.x += (rnd() - 0.5) * spread * 2
      p.y += (rnd() - 0.5) * spread * 2
      p.z += (rnd() - 0.5) * spread * 2
      leaf(p, 0.8 + rnd() * 0.7)
    }
  }
  // main stem: out of the ground, up the plinth, round the forward leg, into the ribs
  vine([
    [-0.9, -1.16, 1.5], [-0.8, -0.6, 1.44], [-0.7, -0.05, 1.42], [-0.55, 0.06, 1.0], [-0.3, 0.2, 0.75],
    [0.0, 0.6, 0.74], [0.2, 0.95, 0.56], [0.0, 1.3, 0.5], [-0.3, 1.7, 0.72], [-0.55, 2.05, 0.74],
    [-0.3, 2.4, 0.66], [0.2, 2.8, 0.6], [0.3, 3.05, 0.5], [-0.3, 2.9, 0.62], [-0.9, 2.55, 0.8],
    [-1.4, 2.25, 0.72], [-1.9, 2.15, 0.55],
  ])
  // a second runner up the front post and along the belly
  vine([
    [-2.4, -1.16, -1.5], [-2.2, -0.5, -1.43], [-2.0, 0.02, -1.3], [-1.8, 0.06, -0.5], [-1.72, 0.5, -0.06],
    [-1.68, 1.2, 0.07], [-1.76, 1.9, -0.05], [-1.4, 2.1, -0.3], [-0.8, 2.2, -0.62], [-0.2, 2.5, -0.6],
  ], 0.018)
  // a third along the plinth lip
  vine([[-0.7, -0.03, 1.42], [0.4, -0.08, 1.45], [1.6, -0.3, 1.44], [2.5, -0.7, 1.45], [3.0, -1.16, 1.5]], 0.014, 0.16, 0.06)

  // the hanging garden inside the rib cage, with its small yellow flowers
  for (let i = 0; i < 70; i++) {
    const x = -2.0 + rnd() * 2.2
    const k = 1 - Math.abs((x + 0.9) / 1.2)
    const p = V(x, 2.05 + rnd() * 0.4 - k * 0.15 + (x > -0.4 ? 0.3 : 0), (rnd() - 0.5) * (0.7 + k * 0.5))
    leaf(p, 1 + rnd() * 0.8)
    if (rnd() < 0.7) {
      const f = xform(ball(0.06 + rnd() * 0.03, FLOWER[Math.floor(rnd() * FLOWER.length)]), { pos: [p.x + (rnd() - 0.5) * 0.15, p.y + 0.06 + rnd() * 0.08, p.z + (rnd() - 0.5) * 0.15] })
      parts.push(f)
    }
  }
  // trailers hanging below the ribs
  for (let i = 0; i < 6; i++) {
    const x = -1.9 + rnd() * 1.8
    const z = (rnd() - 0.5) * 0.9
    const len = 0.4 + rnd() * 0.7
    vine([[x, 2.1, z], [x + 0.05, 2.1 - len * 0.5, z + 0.04], [x - 0.03, 2.1 - len, z - 0.03]], 0.01, 0.14, 0.05)
  }
  // moss cushions on the plinth, round the feet and the post bases
  for (const [x, y, z, s] of [[-0.5, 0.05, 0.75, 0.3], [1.3, 0.04, -0.7, 0.26], [0.78, 0.04, 0.1, 0.2], [-1.7, 0.04, -0.1, 0.18], [2.6, 0.02, 0.9, 0.3], [-2.7, 0.02, -0.9, 0.24], [3.0, 0.02, -0.4, 0.2]]) {
    parts.push(xform(ball(1, '#6c7a3a', 1), { scale: [s * 1.5, s * 0.4, s], rot: [0, rnd() * 3, 0], pos: [x, y, z] }))
  }
  return fuse(parts, { jitter: 0.12, seed: 77 })
}

// ---------------------------------------------------------------- pieces kept from the first version

// The hat's print (script 2-3: HAPPY LAUNCH DAY): faded stripes, the words twice round the brim band.
function hatTexture() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 512
  const g = c.getContext('2d')
  const cols = ['#d9a640', '#4e8fa0', '#c9567a']
  for (let i = 0; i < 6; i++) { g.fillStyle = cols[i % 3]; g.fillRect(0, i * 64, 1024, 64) }
  for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(240,230,210,0.85)'; g.beginPath(); g.arc((i * 197) % 1024, (i * 89) % 380, 7, 0, 6.3); g.fill() }
  g.fillStyle = '#efe6d0'
  g.fillRect(0, 384, 1024, 128)
  g.fillStyle = '#7a3f4a'
  g.font = '800 64px Inter, Arial, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (const x of [256, 768]) g.fillText('HAPPY LAUNCH DAY', x, 450, 470)
  g.fillStyle = 'rgba(240,232,214,0.22)' // twenty years of sun
  g.fillRect(0, 0, 1024, 512)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function PartyHat() {
  const hat = useMemo(hatTexture, [])
  return (
    <group>
      <group position={[-0.2, 0.74, 0.03]} rotation={[0.22, 0, 0.28]}>
        <mesh castShadow>
          {/* a size up and lit a little from within (12-14 playtest: from the ground it could not be told from the skull) */}
          <coneGeometry args={[0.36, 0.92, 14, 1, true]} />
          <meshStandardMaterial map={hat} emissiveMap={hat} emissive="#ffffff" emissiveIntensity={0.28} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.49, 0]} castShadow>
          <icosahedronGeometry args={[0.1, 0]} />
          <meshStandardMaterial color="#e6d9b8" roughness={1} flatShading />
        </mesh>
      </group>
      {/* the wire that has held it on all these years */}
      <mesh position={[-0.2, -0.02, 0]} rotation={[0, Math.PI / 2, 0]} scale={[0.86, 1, 1]} material={wire}>
        <torusGeometry args={[0.4, 0.009, 4, 20]} />
      </mesh>
    </group>
  )
}

export function DinoFable() {
  const plaque = useMemo(() => posterTexture('plaque') || plaqueTexture(), [])
  const sigs = useMemo(() => posterTexture('signatures') || signaturesTexture(), [])
  const body = useMemo(buildBody, [])
  const skull = useMemo(buildSkull, [])
  const green = useMemo(buildGreenery, [])
  const up = useGame((st) => !!st.flags.flamingoUp)
  const flamingos = useMemo(() => {
    const rnd = mulberry32(99)
    const out = []
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rnd() * 0.3
      out.push({
        p: [Math.cos(a) * (4.4 + rnd() * 0.8), 0.12, Math.sin(a) * (2.4 + rnd() * 0.6)],
        r: rnd() * 6,
        tipped: i === 2 || i === 6,
        faded: rnd() < 0.5,
      })
    }
    return out
  }, [])
  return (
    <group position={[DINO.x, 0, DINO.z]}>
      {/* plinth: same footprint as before, with a footing course and a worn cap */}
      <mesh position={[0, 0.07, 0]} material={concreteDark} receiveShadow>
        <boxGeometry args={[6.7, 0.14, 2.9]} />
      </mesh>
      <mesh position={[0, 0.55, 0]} material={concrete} castShadow receiveShadow>
        <boxGeometry args={[6.4, 1.1, 2.6]} />
      </mesh>
      <mesh position={[0, 1.13, 0]} material={concrete} castShadow receiveShadow>
        <boxGeometry args={[6.6, 0.06, 2.8]} />
      </mesh>
      {/* signatures on the back */}
      <mesh position={[3.205, 0.55, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.55, 1.0]} />
        <meshStandardMaterial map={sigs} roughness={0.95} />
      </mesh>
      {/* plaque on a little stand in front */}
      <group position={[-3.75, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.4, 0]} material={concrete} castShadow>
          <boxGeometry args={[0.9, 0.8, 0.25]} />
        </mesh>
        <mesh position={[0, 0.86, 0.04]} rotation={[-0.6, 0, 0]} castShadow>
          <boxGeometry args={[0.85, 0.53, 0.04]} />
          <meshStandardMaterial color="#6d5a3a" metalness={0.6} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.875, 0.064]} rotation={[-0.6, 0, 0]}>
          <planeGeometry args={[0.8, 0.5]} />
          <meshStandardMaterial map={plaque} metalness={0.5} roughness={0.5} />
        </mesh>
      </group>
      <group position={[-0.2, 1.16, 0]}>
        <mesh geometry={body} material={boneMat} castShadow receiveShadow />
        <mesh geometry={green} material={greenMat} castShadow />
        <group position={SKULL_AT} rotation={[0, 0, 0.1]} scale={1.22}>
          <mesh geometry={skull} material={boneMat} castShadow receiveShadow />
          <PartyHat />
        </group>
      </group>
      {flamingos.map((f, i) => (
        <Flamingo key={i} position={f.p} rotation={f.r} tipped={f.tipped} faded={f.faded} />
      ))}
      {/* the two the story points at (things 'flamingo' and 'flamingoUp'): Kevin, and the one you can stand back up */}
      <Flamingo position={[1.5, 0.12, 2.8]} rotation={2.2} />
      <Flamingo position={[-1.5, 0.12, 2.6]} rotation={0.6} tipped={!up} faded />
    </group>
  )
}
