import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Small geometry toolkit for the hand-built hero models (DinoFable, BikesFable).
// Everything returns non-indexed BufferGeometry with a `color` attribute, so a
// whole model can be merged into one mesh and drawn in a single call.

const UP = new THREE.Vector3(0, 1, 0)
const _c = new THREE.Color()
const _v = new THREE.Vector3()

export const V = (x, y, z) => new THREE.Vector3(x, y, z)

// Paint every vertex of a geometry one colour (and drop uvs so merges line up).
export function paint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo
  g.deleteAttribute('uv')
  _c.set(color)
  const n = g.attributes.position.count
  const arr = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    arr[i * 3] = _c.r
    arr[i * 3 + 1] = _c.g
    arr[i * 3 + 2] = _c.b
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3))
  return g
}

// Rotate a geometry built along +Y so it runs from a to b.
function aim(geo, a, b) {
  const d = _v.copy(b).sub(a)
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())
  geo.applyQuaternion(q)
  geo.translate(a.x, a.y, a.z)
  return geo
}

// Straight tapered rod from a to b.
export function rod(a, b, r0, r1 = r0, color = '#fff', seg = 6) {
  const len = a.distanceTo(b)
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1)
  g.translate(0, len / 2, 0)
  return paint(aim(g, a, b), color)
}

// A long bone: slim shaft, knuckled ends.
export function longBone(a, b, r, color = '#fff', seg = 7, k0 = 1.7, k1 = 1.5) {
  const L = a.distanceTo(b)
  const pts = [
    [0.001, -0.03 * L], [r * k0 * 0.8, 0], [r * k0, 0.06 * L], [r * 1.15, 0.2 * L], [r * 0.9, 0.5 * L],
    [r * 1.05, 0.8 * L], [r * k1, 0.94 * L], [r * k1 * 0.8, L], [0.001, 1.03 * L],
  ].map(([x, y]) => new THREE.Vector2(x, y))
  return paint(aim(new THREE.LatheGeometry(pts, seg), a, b), color)
}

// Tube along a smooth curve through points.
export function pipe(points, r, color = '#fff', tubular = 10, radial = 5, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points, closed)
  return paint(new THREE.TubeGeometry(curve, tubular, r, radial, closed), color)
}

// Tube that tapers from r0 to r1 along its length.
export function taperPipe(points, r0, r1, color = '#fff', tubular = 10, radial = 5) {
  const curve = new THREE.CatmullRomCurve3(points)
  const g = new THREE.TubeGeometry(curve, tubular, 1, radial, false)
  const pos = g.attributes.position
  const p = new THREE.Vector3()
  for (let i = 0; i <= tubular; i++) {
    const c = curve.getPointAt(i / tubular)
    const r = r0 + (r1 - r0) * (i / tubular)
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j
      p.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c)
      pos.setXYZ(k, p.x, p.y, p.z)
    }
  }
  return paint(g, color)
}

export function box(w, h, d, color = '#fff') {
  return paint(new THREE.BoxGeometry(w, h, d), color)
}

export function ball(r, color = '#fff', detail = 0) {
  return paint(new THREE.IcosahedronGeometry(r, detail), color)
}

export function cone(r, h, color = '#fff', seg = 5) {
  return paint(new THREE.ConeGeometry(r, h, seg), color)
}

// Place a geometry with a basis (x, y, z axes) and origin.
export function place(geo, origin, xAxis, yAxis, zAxis) {
  const m = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis).setPosition(origin)
  return geo.applyMatrix4(m)
}

export function xform(geo, { pos, rot, scale } = {}) {
  if (scale) geo.scale(...(Array.isArray(scale) ? scale : [scale, scale, scale]))
  if (rot) geo.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)))
  if (pos) geo.translate(...pos)
  return geo
}

// Merge painted parts, then roughen the colours a little: per-face tone jitter,
// plus an optional stain colour that creeps in by a noise mask.
export function fuse(parts, { jitter = 0.06, seed = 1, stain = null } = {}) {
  const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)), false)
  for (const p of parts) p.dispose()
  const col = g.attributes.color
  const pos = g.attributes.position
  let s = seed >>> 0
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
  const st = stain ? new THREE.Color(stain.color) : null
  for (let i = 0; i < col.count; i += 3) {
    const k = 1 + (rnd() - 0.5) * 2 * jitter
    let m = 0
    if (st) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
      m = stain.mask(x, y, z, rnd())
    }
    for (let j = 0; j < 3; j++) {
      _c.fromBufferAttribute(col, i + j).multiplyScalar(k)
      if (m > 0) _c.lerp(st, m)
      col.setXYZ(i + j, _c.r, _c.g, _c.b)
    }
  }
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}
