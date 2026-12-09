import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE } from '../palette.js'
import { mulberry32 } from './random.js'
import { FAR_TREES, TREES } from './vegetation.js'
import { Trees as TreesOld } from './Nature.jsx'
import { V, fuse, rod, taperPipe } from './fableGeo.js'

// Trees, second take. Every species has a few hand-shaped variants: a real
// trunk that forks into crooked limbs, lumpy leaf masses that are sunlit on top
// and dark underneath, and its own silhouette. Each variant is one merged mesh
// drawn with instancing, so the whole forest is about twenty draw calls.
// Positions, sizes and leans still come from vegetation.js.
// The old trees are still in Nature.jsx; add ?oldmodels to the URL to see them.

const OLD_MODELS = typeof location !== 'undefined' && new URLSearchParams(location.search).has('oldmodels')

// ---------------------------------------------------------------- wind

const wind = { value: 0 }

// Whole tree leans with the gusts (more toward the top), leaves flutter on top of that.
function treeMaterial(height, amount, flutter = 0.03) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide })
  mat.customProgramCacheKey = () => `fable-tree-${height}-${amount}-${flutter}`
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = wind
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nattribute float sway;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        #else
          vec4 wp = vec4(0.0);
        #endif
        float ph = wp.x * 0.3 + wp.z * 0.2;
        float gust = sin(uTime * 1.6 + ph) * 0.6 + sin(uTime * 3.7 + wp.x * 1.3) * 0.2;
        float hh = clamp(position.y / ${height.toFixed(2)}, 0.0, 1.2);
        transformed.x += gust * hh * hh * ${amount.toFixed(3)};
        transformed.z += gust * hh * hh * ${(amount * 0.5).toFixed(3)};
        float fl = sin(uTime * 2.3 + position.x * 1.7 + position.y * 2.1 + position.z * 1.3 + ph * 3.0);
        transformed.x += sway * fl * ${flutter.toFixed(3)};
        transformed.y += sway * cos(uTime * 1.9 + position.z * 2.3 + ph) * ${(flutter * 0.6).toFixed(3)};`,
      )
  }
  return mat
}

// ---------------------------------------------------------------- building blocks

const ICO = [new THREE.IcosahedronGeometry(1, 0), new THREE.IcosahedronGeometry(1, 1)]
const fract = (v) => v - Math.floor(v)
const _a = new THREE.Color()
const _b = new THREE.Color()

function tag(g, sway) {
  g.setAttribute('sway', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(sway), 1))
  return g
}

const limb = (pts, r0, r1, color, tubular = 4, radial = 5) => tag(taperPipe(pts, r0, r1, color, tubular, radial), 0)

// A lumpy leaf mass: flat-bottomed, light on top, dark underneath, and tinted
// by where it sits in the crown (y0 = shaded bottom, y1 = sunlit top).
function clump(c, r, { squash = 0.75, detail = 1, rnd, top, bottom, y0, y1, rough = 0.24, sway = 1 }) {
  const g = ICO[detail].clone()
  g.deleteAttribute('uv')
  const p = g.attributes.position
  const col = new Float32Array(p.count * 3)
  const seed = rnd() * 100
  const yaw = rnd() * Math.PI * 2
  const cs = Math.cos(yaw)
  const sn = Math.sin(yaw)
  _a.set(bottom)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const k = 1 + (fract(Math.sin(x * 12.99 + y * 78.23 + z * 37.72 + seed) * 43758.5) - 0.5) * 2 * rough
    const Y = (y < 0 ? y * 0.7 : y) * k * r * squash + c.y
    const X = (x * cs - z * sn) * k * r + c.x
    const Z = (x * sn + z * cs) * k * r + c.z
    p.setXYZ(i, X, Y, Z)
    const t = THREE.MathUtils.clamp((Y - y0) / (y1 - y0), 0, 1)
    _b.copy(_a).lerp(_c(top), t).multiplyScalar(0.84 + 0.16 * (y * 0.5 + 0.5))
    col[i * 3] = _b.r
    col[i * 3 + 1] = _b.g
    col[i * 3 + 2] = _b.b
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return tag(g, sway)
}
const _cc = new THREE.Color()
const _c = (hex) => _cc.set(hex)

function finish(woodParts, leafParts, seed, barkStain) {
  const out = []
  if (woodParts.length) out.push(fuse(woodParts, { jitter: 0.1, seed, stain: barkStain }))
  if (leafParts.length) out.push(fuse(leafParts, { jitter: 0.05, seed: seed + 1 }))
  const g = out.length > 1 ? mergeGeometries(out, false) : out[0]
  g.computeBoundingSphere()
  return g
}

// ---------------------------------------------------------------- broadleaf species

const BROAD = {
  // coast live oak: short thick crooked trunk, great low dome, dark leaves
  oak: {
    H: 7.5, fork: 0.28, r: 0.42, crook: 0.9, crown: [5.0, 2.5], cy: 0.66, under: 0.3, clumps: 13, clump: [1.6, 2.3], squash: 0.68, limbs: 4,
    bark: PALETTE.species.oak.bark, leaf: [['#70823f', '#3a4a2e'], ['#667a3c', '#37472d'], ['#7a8642', '#3f4c30']],
    stain: { color: '#6f7a4a', mask: (x, y, z, r) => (r > 0.8 ? 0.4 : 0) }, variants: 3, wind: 0.05,
  },
  // London plane: tall pale trunk with peeling patches, big rounded bright crown
  plane: {
    H: 14, fork: 0.45, r: 0.34, crook: 0.35, crown: [3.9, 3.9], cy: 0.7, under: 0.55, clumps: 14, clump: [1.5, 2.0], squash: 0.8, limbs: 4,
    bark: '#beb39a', leaf: [['#a3b550', '#5a7636'], ['#96ab4a', '#557034']],
    stain: { color: '#7f8468', mask: (x, y, z, r) => (r > 0.62 ? 0.75 : 0) }, variants: 2, wind: 0.09,
  },
  // Chinese pistache: medium, round, on fire in late summer
  pistache: {
    H: 8, fork: 0.38, r: 0.22, crook: 0.4, crown: [3.1, 2.6], cy: 0.7, under: 0.5, clumps: 11, clump: [1.1, 1.6], squash: 0.8, limbs: 3,
    bark: PALETTE.species.pistache.bark, leaf: [['#f2a43a', '#b04a28'], ['#e36a2e', '#8c2f22'], ['#ecc24c', '#b5702e']],
    variants: 3, wind: 0.07,
  },
  // olive: small, gnarled, silvery and open
  olive: {
    H: 4.2, fork: 0.2, r: 0.3, crook: 0.6, crown: [2.4, 1.4], cy: 0.72, under: 0.3, clumps: 9, clump: [0.7, 1.0], squash: 0.6, limbs: 4,
    bark: PALETTE.species.olive.bark, leaf: [['#b0bb98', '#6a7a5e'], ['#a4b08a', '#64745a']],
    variants: 2, wind: 0.05,
  },
}

function buildBroad(sp, variant, detail) {
  const rnd = mulberry32(100 + variant * 37 + sp.H * 11)
  const [top, bottom] = sp.leaf[variant % sp.leaf.length]
  const wood = []
  const leaves = []
  const H = sp.H
  const F = H * sp.fork
  const r = sp.r
  const fork = V((rnd() - 0.5) * sp.crook, F, (rnd() - 0.5) * sp.crook)
  wood.push(limb([V(0, -0.15, 0), V(fork.x * 0.2 + (rnd() - 0.5) * sp.crook * 0.4, F * 0.5, fork.z * 0.7), fork], r, r * 0.74, sp.bark, 4, detail ? 7 : 5))
  if (detail) wood.push(tag(rod(V(0, -0.1, 0), V(fork.x * 0.1, r * 2.2, fork.z * 0.1), r * 1.75, r * 0.95, sp.bark, 7), 0))
  const [rx, ry] = sp.crown
  const cy = H * sp.cy
  const y0 = cy - ry * 0.7
  const y1 = cy + ry
  const n = detail ? sp.clumps : Math.ceil(sp.clumps / 2.6)
  const centres = []
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996 + rnd() * 0.6
    const yy = 1 - ((k + 0.5) / n) * (1 + sp.under)
    const q = Math.sqrt(Math.max(0, 1 - yy * yy))
    const shell = 0.72 + rnd() * 0.28
    centres.push({
      p: V(fork.x + Math.cos(a) * q * rx * shell, cy + yy * ry * shell, fork.z + Math.sin(a) * q * rx * shell),
      s: (sp.clump[0] + rnd() * (sp.clump[1] - sp.clump[0])) * (detail ? 1 : 1.55),
    })
  }
  if (detail) {
    // limbs reach for clumps spread round the crown; each throws a branch to a neighbour
    for (let j = 0; j < sp.limbs; j++) {
      const i = Math.min(n - 1, Math.floor(((j + 0.5) / sp.limbs) * n * 0.9) + 1)
      const tgt = centres[i].p
      const mid = fork.clone().lerp(tgt, 0.5).add(V((rnd() - 0.5) * 0.9, (rnd() - 0.7) * 0.7, (rnd() - 0.5) * 0.9))
      wood.push(limb([fork, mid, tgt], r * 0.55, r * 0.16, sp.bark, 5, 5))
      const t2 = centres[(i + 3) % n].p
      const m2 = mid.clone().lerp(t2, 0.55).add(V((rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.6))
      wood.push(limb([mid, m2, t2], r * 0.3, r * 0.09, sp.bark, 4, 4))
    }
    // the leader carries on up into the top of the crown
    wood.push(limb([fork, V(fork.x + (rnd() - 0.5) * 0.6, (F + cy) / 2, fork.z + (rnd() - 0.5) * 0.6), centres[0].p], r * 0.6, r * 0.15, sp.bark, 4, 5))
  }
  else {
    // far trees (user 12-09: the forest edge read as rows of sawn-off stumps): the trunk stopped at the
    // fork with nothing between it and the crown. A leader and three cheap limbs carry it up into the leaves.
    wood.push(limb([fork, centres[0].p], r * 0.6, r * 0.2, sp.bark, 1, 4))
    for (let j = 0; j < 3; j++) wood.push(limb([fork, centres[Math.min(n - 1, 1 + j)].p], r * 0.45, r * 0.12, sp.bark, 1, 4))
  }
  for (const c of centres) leaves.push(clump(c.p, c.s, { squash: sp.squash, detail, rnd, top, bottom, y0, y1 }))
  return finish(wood, leaves, 5 + variant, detail ? sp.stain : null)
}

// ---------------------------------------------------------------- redwood

const REDWOOD_H = 25

// One whorl of drooping branches: an uneven skirt, dark near the trunk, lighter at the tips.
function skirt(y, R, h, rnd, deep, tipCol, segs) {
  const pos = []
  const col = []
  _a.set(deep)
  _b.set(tipCol)
  const top = [0, y + h * 0.55, 0]
  const ring = []
  const rot = rnd() * 6
  for (let i = 0; i < segs; i++) {
    const a = rot + (i / segs) * Math.PI * 2
    const k = 0.78 + rnd() * 0.36
    ring.push({
      mid: [Math.cos(a) * R * 0.5, y + h * 0.1, Math.sin(a) * R * 0.5],
      tip: [Math.cos(a + 0.2) * R * k, y - R * 0.28 * k, Math.sin(a + 0.2) * R * k],
    })
  }
  const push = (v, c) => {
    pos.push(...v)
    col.push(c.r, c.g, c.b)
  }
  const midCol = _a.clone().lerp(_b, 0.45)
  for (let i = 0; i < segs; i++) {
    const p = ring[i]
    const q = ring[(i + 1) % segs]
    push(top, _a); push(q.mid, midCol); push(p.mid, midCol)
    push(p.mid, midCol); push(q.mid, midCol); push(p.tip, _b)
    // the notch between two boughs
    push(q.mid, midCol); push([(p.tip[0] + q.tip[0]) * 0.36, (p.tip[1] + q.tip[1]) / 2 + h * 0.12, (p.tip[2] + q.tip[2]) * 0.36], midCol); push(p.tip, _b)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  return tag(g, 1)
}

function buildRedwood(variant, detail) {
  const rnd = mulberry32(500 + variant * 13)
  const H = REDWOOD_H
  const bark = PALETTE.species.redwood.bark
  const wood = []
  const leaves = []
  const lean = V((rnd() - 0.5) * 0.5, H, (rnd() - 0.5) * 0.5)
  wood.push(limb([V(0, -0.2, 0), V(lean.x * 0.3, H * 0.4, lean.z * 0.3), lean], 0.7, 0.08, bark, detail ? 5 : 2, detail ? 8 : 5))
  if (detail) {
    wood.push(tag(rod(V(0, -0.2, 0), V(0, 2.2, 0), 1.15, 0.62, bark, 8), 0))
    // snapped-off stubs below the crown
    for (let i = 0; i < 5; i++) {
      const a = rnd() * 6.28
      const y = H * (0.1 + rnd() * 0.2)
      const len = 0.6 + rnd() * 1.2
      wood.push(tag(rod(V(Math.cos(a) * 0.4, y, Math.sin(a) * 0.4), V(Math.cos(a) * (0.5 + len), y - len * 0.25, Math.sin(a) * (0.5 + len)), 0.07, 0.02, '#6d5546', 4), 0))
    }
  }
  const base = H * (0.28 + rnd() * 0.06)
  const n = detail ? 11 : 5
  const [deep, tip] = [['#294132', '#4d6b48'], ['#2c4636', '#557048'], ['#263e30', '#46664a']][variant % 3]
  for (let k = 0; k < n; k++) {
    const f = k / (n - 1)
    const y = base + f * (H - base) * 0.96
    const R = (3.3 - f * 2.75) * (0.82 + rnd() * 0.36)
    const off = V(lean.x * (y / H), 0, lean.z * (y / H))
    const g = skirt(y, R, ((H - base) / n) * 1.5, rnd, deep, tip, detail ? 9 : 5)
    g.translate(off.x, 0, off.z)
    leaves.push(g)
  }
  return finish(wood, leaves, 9 + variant, detail ? { color: '#5a2f22', mask: (x, y, z, r) => (r > 0.6 ? 0.5 : 0) } : null)
}

// ---------------------------------------------------------------- Canary Island pine

const PINE = {
  young: { H: 4.75, from: 0.1, tiers: 8, reach: [1.9, 0.5], tuft: [0.8, 0.45], tip: 0.6, flat: 0.8, girth: 0.45, rise: 0.4 },
  mature: { H: 12, from: 0.45, tiers: 9, reach: [2.6, 0.6], tuft: [1.5, 0.9], tip: 0.9, flat: 0.58, girth: 1, rise: 0.4 },
  old: { H: 17.5, from: 0.68, tiers: 8, reach: [4.2, 2.2], tuft: [1.9, 1.5], tip: 0.6, flat: 0.45, girth: 1.5, rise: 0.25 },
  dead: { H: 11, from: 0.5, tiers: 5, reach: [2.0, 0.8], tuft: [0, 0], tip: 0, flat: 0, girth: 1, rise: 0.4 },
}

function buildPine(age, variant) {
  const sh = PINE[age]
  const rnd = mulberry32(700 + variant * 19 + sh.H)
  const dead = age === 'dead'
  const bark = dead ? PALETTE.deadBark : PALETTE.pineBark
  const [top, bottom] = [['#6a8552', '#36543f'], ['#5f7d4f', '#33503d']][variant % 2]
  const H = sh.H
  const wood = []
  const leaves = []
  const r = 0.3 * sh.girth
  wood.push(limb([V(0, -0.15, 0), V((rnd() - 0.5) * 0.3, H * 0.5, (rnd() - 0.5) * 0.3), V(0, H, 0)], r, r * 0.3, bark, 4, 7))
  wood.push(tag(rod(V(0, -0.1, 0), V(0, r * 2.5, 0), r * 1.6, r * 0.95, bark, 7), 0))
  const y0 = H * sh.from - 0.5
  for (let k = 0; k < sh.tiers; k++) {
    const f = k / (sh.tiers - 1)
    const y = H * (sh.from + f * (1 - sh.from) * 0.92)
    const len = (sh.reach[0] + (sh.reach[1] - sh.reach[0]) * f) * (0.7 + rnd() * 0.5)
    const a = k * 2.4 + rnd()
    const end = V(Math.cos(a) * len, y + len * sh.rise, Math.sin(a) * len)
    const from = V(0, y - len * 0.1, 0)
    wood.push(limb([from, from.clone().lerp(end, 0.55).add(V(0, -len * 0.08, 0)), end], dead ? 0.07 : 0.085, 0.03, bark, 3, 4))
    if (dead) continue
    const s = sh.tuft[0] + (sh.tuft[1] - sh.tuft[0]) * f + rnd() * 0.35
    const opts = { squash: sh.flat, detail: 1, rnd, top, bottom, y0, y1: H, rough: 0.34 }
    leaves.push(clump(end, s * 1.18, opts))
    // a second, smaller tuft back along the branch so the bough reads as a mass
    if (age !== 'young') leaves.push(clump(from.clone().lerp(end, 0.55).add(V(0, len * sh.rise * 0.6, 0)), s * 0.8, { ...opts, detail: 0 }))
  }
  if (sh.tip) leaves.push(clump(V(0, H + 0.3, 0), sh.tip, { squash: 1.1, detail: 0, rnd, top, bottom, y0, y1: H }))
  return finish(wood, leaves, 3 + variant, dead ? { color: '#5e584f', mask: (x, y, z, r) => (r > 0.6 ? 0.5 : 0) } : null)
}

// ---------------------------------------------------------------- the crape myrtle in the fountain

function buildMyrtle() {
  const rnd = mulberry32(77)
  const wood = []
  const leaves = []
  const [leafTop, leafBottom] = ['#8fae52', '#4f7040']
  const y0 = 2.6
  const y1 = 5.6
  const n = 5
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + rnd() * 0.7
    const tilt = 0.2 + rnd() * 0.22
    const len = 3.3 + rnd() * 1.0
    const dx = Math.cos(a)
    const dz = Math.sin(a)
    const base = V(dx * 0.16, 0.1, dz * 0.16)
    const knee = V(dx * (0.3 + Math.sin(tilt) * len * 0.3), len * 0.4, dz * (0.3 + Math.sin(tilt) * len * 0.3)).add(V((rnd() - 0.5) * 0.3, 0, (rnd() - 0.5) * 0.3))
    const head = V(dx * Math.sin(tilt) * len, Math.cos(tilt) * len, dz * Math.sin(tilt) * len)
    wood.push(limb([base, knee, head], 0.12, 0.05, PALETTE.myrtleBark, 7, 6))
    // each stem breaks into a spray of twigs, a leaf mass on each
    const twigs = 3
    for (let j = 0; j < twigs; j++) {
      const ta = a + (j - 1) * 0.9 + (rnd() - 0.5) * 0.4
      const end = head.clone().add(V(Math.cos(ta) * (0.7 + rnd() * 0.5), 0.5 + rnd() * 0.7, Math.sin(ta) * (0.7 + rnd() * 0.5)))
      wood.push(limb([head, head.clone().lerp(end, 0.5).add(V(0, 0.12, 0)), end], 0.045, 0.015, PALETTE.myrtleBark, 3, 4))
      const s = 0.85 + rnd() * 0.35
      leaves.push(clump(end, s, { squash: 0.7, detail: 1, rnd, top: leafTop, bottom: leafBottom, y0, y1 }))
      // flower panicles: upright pink cones crowding the top and outside of the mass
      for (let f = 0; f < 6; f++) {
        const fa = ta + (rnd() - 0.5) * 2.4
        const fr = (0.25 + rnd() * 0.6) * s
        const fp = end.clone().add(V(Math.cos(fa) * fr, s * (0.55 - fr * 0.25) + rnd() * 0.15, Math.sin(fa) * fr))
        const pal = [['#ffb0d4', '#e0609a'], ['#ffc6e0', '#ea7fa9'], ['#ff9cc8', '#d0508c']][Math.floor(rnd() * 3)]
        leaves.push(clump(fp, 0.24 + rnd() * 0.14, { squash: 1.45, detail: 1, rnd, top: pal[0], bottom: pal[1], y0: fp.y - 0.3, y1: fp.y + 0.4, rough: 0.2 }))
      }
    }
  }
  // fill the heart of the crown
  leaves.push(clump(V(0, 3.9, 0), 1.5, { squash: 0.7, detail: 1, rnd, top: leafTop, bottom: leafBottom, y0, y1 }))
  // smooth bark that peels in patches: tan, pinkish and pale
  return finish(wood, leaves, 77, { color: '#8a6452', mask: (x, y, z, r) => (r > 0.7 ? 0.7 : r < 0.18 ? -0 : 0) })
}

// ---------------------------------------------------------------- instancing

function Stand({ geo, mat, items, shadows = true }) {
  const ref = useRef()
  useLayoutEffect(() => {
    if (!ref.current) return
    const m = new THREE.Object3D()
    const c = new THREE.Color()
    items.forEach((it, i) => {
      m.position.set(it.x, it.y || 0, it.z)
      m.rotation.set(it.tiltX, it.yaw, it.tiltZ)
      m.scale.set(it.sw, it.sh, it.sw)
      m.updateMatrix()
      ref.current.setMatrixAt(i, m.matrix)
      ref.current.setColorAt(i, c.setRGB(it.tint * (1 + it.warm), it.tint, it.tint * (1 - it.warm)))
    })
    ref.current.instanceMatrix.needsUpdate = true
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [items])
  if (!items.length) return null
  return <instancedMesh ref={ref} args={[geo, mat, items.length]} castShadow={shadows} receiveShadow={shadows} />
}

const hash = (t, k) => fract(Math.sin(t.x * 12.9898 + t.z * 78.233 + k * 37.719) * 43758.5453)

// Turn a tree record from vegetation.js into an instance of a variant built at nominalH.
function inst(t, H, nominalH, spin = true) {
  const sh = H / nominalH
  return {
    x: t.x, y: t.y || 0, z: t.z,
    yaw: spin ? hash(t, 1) * Math.PI * 2 : 0,
    tiltX: Math.atan(t.lz), tiltZ: -Math.atan(t.lx),
    sh, sw: sh * (0.9 + hash(t, 2) * 0.2),
    tint: 0.9 + hash(t, 3) * 0.2, warm: (hash(t, 4) - 0.5) * 0.08,
  }
}

// Match the actual pine instance so surface marks conform to its lean, scale and bark facets.
export function pineSurfaceMesh(t) {
  // same pick and height as plan() below (the carved pine is an old tree; the ribbon pine may not be)
  const age = t.age || 'old'
  const variant = age === 'dead' ? 0 : Math.floor(hash(t, 5) * 2) % 2
  const [h0, h1] = { young: [3.5, 6], mature: [10, 14], old: [15, 20], dead: [9, 13] }[age]
  const height = (h0 + t.hue * (h1 - h0)) * t.s
  const it = inst(t, height, PINE[age].H)
  const mesh = new THREE.Mesh(buildPine(age, variant))
  mesh.position.set(it.x, it.y, it.z)
  mesh.rotation.set(it.tiltX, it.yaw, it.tiltZ)
  mesh.scale.set(it.sw, it.sh, it.sw)
  mesh.updateMatrixWorld(true)
  return mesh
}

function plan() {
  const stands = []
  const add = (key, build, material, shadows = true) => {
    const s = { key, items: [], build, material, shadows }
    stands.push(s)
    return s
  }
  const pick = (list, t) => list[Math.floor(hash(t, 5) * list.length) % list.length]

  const broad = {}
  const broadFar = {}
  for (const [kind, sp] of Object.entries(BROAD)) {
    const mat = () => treeMaterial(sp.H, sp.wind)
    broad[kind] = Array.from({ length: sp.variants }, (_, v) => add(`${kind}${v}`, () => buildBroad(sp, v, 1), mat))
  }
  broadFar.oak = [0, 1].map((v) => add(`oakFar${v}`, () => buildBroad(BROAD.oak, v, 0), () => treeMaterial(BROAD.oak.H, 0.05, 0), false))
  const redwood = [0, 1, 2].map((v) => add(`redwood${v}`, () => buildRedwood(v, 1), () => treeMaterial(REDWOOD_H, 0.1, 0.02)))
  const redwoodFar = [add('redwoodFar', () => buildRedwood(0, 0), () => treeMaterial(REDWOOD_H, 0.1, 0), false)]
  const pine = {}
  for (const age of Object.keys(PINE)) {
    pine[age] = (age === 'dead' ? [0] : [0, 1]).map((v) => add(`pine-${age}${v}`, () => buildPine(age, v), () => treeMaterial(PINE[age].H, 0.1, 0.02)))
  }
  const myrtle = add('myrtle', buildMyrtle, () => treeMaterial(5.6, 0.07, 0.035))

  const broadH = (t) => {
    const old = { oak: [6, 9], plane: [12, 16], pistache: [7, 9], olive: [3.5, 5] }[t.kind]
    return (old[0] + t.hue * (old[1] - old[0])) * t.s
  }
  const pineH = (t) => {
    const old = { young: [3.5, 6], mature: [10, 14], old: [15, 20], dead: [9, 13] }[t.age]
    return (old[0] + t.hue * (old[1] - old[0])) * t.s
  }
  for (const t of TREES) {
    if (t.kind === 'myrtle') myrtle.items.push({ ...inst(t, 5.6 * t.s, 5.6, false), tiltX: 0, tiltZ: 0, sw: t.s, tint: 1, warm: 0 })
    else if (t.kind === 'pine') pick(pine[t.age], t).items.push(inst(t, pineH(t), PINE[t.age].H))
    else if (t.kind === 'redwood') pick(redwood, t).items.push(inst(t, (20 + t.hue * 10) * t.s, REDWOOD_H))
    else if (broad[t.kind]) pick(broad[t.kind], t).items.push(inst(t, broadH(t), BROAD[t.kind].H))
  }
  for (const t of FAR_TREES) {
    if (t.kind === 'redwood') redwoodFar[0].items.push(inst(t, (20 + t.hue * 10) * t.s, REDWOOD_H))
    else pick(broadFar.oak, t).items.push(inst({ ...t, kind: 'oak' }, (6 + t.hue * 3) * t.s, BROAD.oak.H))
  }
  return stands.filter((s) => s.items.length).map((s) => ({ ...s, geo: s.build(), mat: s.material() }))
}

function TreesFable() {
  const stands = useMemo(plan, [])
  // window.__windAt = seconds freezes the wind (same hook the grass uses)
  useFrame(({ clock }) => (wind.value = (typeof window !== 'undefined' && window.__windAt) ?? clock.elapsedTime))
  if (typeof window !== 'undefined') {
    window.__treeStats = stands.map((s) => [s.key, s.items.length, s.geo.attributes.position.count / 3])
  }
  return (
    <group>
      {stands.map((s) => (
        <Stand key={s.key} geo={s.geo} mat={s.mat} items={s.items} shadows={s.shadows} />
      ))}
    </group>
  )
}

export function Trees() {
  return OLD_MODELS ? <TreesOld /> : <TreesFable />
}
