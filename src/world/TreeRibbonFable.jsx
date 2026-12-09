import { useMemo } from 'react'
import * as THREE from 'three'
import { useArt } from './PosterArt.jsx'
import { pineSurfaceMesh } from './TreesFable.jsx'
import { TREES } from './vegetation.js'

// The memorial ribbon on a pine by the south walk (name egg 34, "for Nomvula Dlamini…").
// 12-09: it was a hoop of a guessed radius round a guessed upright trunk, with the words on a stiff
// board beside it; the real trunk leans and is thinner, so both floated. Now the cloth is laid on
// the actual trunk: rays find the bark all the way round at the ribbon's height, the band hugs
// those points, the words are on the stretch facing the walk (+x), and it is tied off in a knot
// with two short tails.
const CLOTH = '#dcc85a'
const CLOTH_DARK = '#c4ae48'
const H = 0.075 // width of the cloth
const TEXT_ARC = 0.62 // metres of the band that carry the words (the art is 0.62 x 0.075)

function ringAt(mesh, cx, cz, y, n) {
  const ray = new THREE.Raycaster()
  ray.far = 3
  const hit = (ox, oz) => {
    const o = new THREE.Vector3(ox, y, oz)
    const d = new THREE.Vector3(cx - ox, 0, cz - oz).normalize()
    ray.set(o, d)
    return ray.intersectObject(mesh)[0]?.point || null
  }
  const pts = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    pts.push(hit(cx + Math.sin(a) * 2, cz + Math.cos(a) * 2))
  }
  return pts
}

function build(x, z, y) {
  const t = TREES.reduce((b, c) => (c.kind === 'pine' && Math.hypot(c.x - x, c.z - z) < Math.hypot(b.x - x, b.z - z) ? c : b), { x: 1e9, z: 1e9 })
  if (!t.kind) return null
  const mesh = pineSurfaceMesh(t)
  mesh.material.side = THREE.DoubleSide
  const N = 28
  // find the trunk's centre at this height first (it leans), then sample round that
  const rough = ringAt(mesh, t.x, t.z, y, 12).filter(Boolean)
  if (rough.length < 6) { mesh.geometry.dispose(); return null }
  const c = rough.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / rough.length)
  const lo = ringAt(mesh, c.x, c.z, y - H / 2, N)
  const hi = ringAt(mesh, c.x, c.z, y + H / 2, N)
  mesh.geometry.dispose()
  if (lo.some((p) => !p) || hi.some((p) => !p)) return null
  // push the cloth a hair off the bark; a ring = [bottom, top] points, i = 0 faces +z, n/4 faces +x
  const out = (p, d) => new THREE.Vector3(p.x - c.x, 0, p.z - c.z).normalize().multiplyScalar(d).add(p)
  const ring = lo.map((p, i) => [out(p, 0.006), out(hi[i], 0.006)])
  const pos = []
  const col = []
  const dark = new THREE.Color(CLOTH_DARK)
  const lite = new THREE.Color(CLOTH)
  const tri = (a, b, d, k) => { for (const v of [a, b, d]) { pos.push(v.x, v.y, v.z); col.push(k.r, k.g, k.b) } }
  for (let i = 0; i < N; i++) {
    const [a0, a1] = ring[i]
    const [b0, b1] = ring[(i + 1) % N]
    const k = i % 2 ? dark : lite // creases
    tri(a0, b0, b1, k)
    tri(a0, b1, a1, k)
  }
  // the words: a second skin over the arc that faces the walk, uv-mapped along the cloth
  const mid = N / 4
  const seg = []
  let len = 0
  // walk outwards from the middle until TEXT_ARC is covered
  let l = mid
  let r = mid
  while (len < TEXT_ARC && r - l < N - 2) {
    len += ring[(r + 1) % N][0].distanceTo(ring[r % N][0])
    r++
    if (len >= TEXT_ARC) break
    len += ring[(l - 1 + N) % N][0].distanceTo(ring[(l + N) % N][0])
    l--
  }
  for (let i = l; i <= r; i++) seg.push(ring[(i + N) % N])
  const tp = []
  const tuv = []
  let s = 0
  // seen from outside, +x face: walking i upwards goes from +z round to -z, i.e. left to right, so u runs 0 → 1
  for (let i = 0; i < seg.length - 1; i++) {
    const d = seg[i + 1][0].distanceTo(seg[i][0])
    const u0 = s / len
    const u1 = (s + d) / len
    const [a0, a1] = seg[i].map((p) => out(p, 0.004))
    const [b0, b1] = seg[i + 1].map((p) => out(p, 0.004))
    for (const [v, u, w] of [[a0, u0, 0], [b0, u1, 0], [b1, u1, 1], [a0, u0, 0], [b1, u1, 1], [a1, u0, 1]]) { tp.push(v.x, v.y, v.z); tuv.push(u, w) }
    s += d
  }
  // the knot, on the side away from the gate (i ≈ N/2 faces -z ... pick just past the words), and two tails
  const ki = (r + 2) % N
  const kp = out(ring[ki][0].clone().lerp(ring[ki][1], 0.5), 0.02)
  const nrm = new THREE.Vector3(kp.x - c.x, 0, kp.z - c.z).normalize()
  const tan = new THREE.Vector3(-nrm.z, 0, nrm.x)
  const P = (a, b, h) => kp.clone().addScaledVector(tan, a).addScaledVector(nrm, b).add(new THREE.Vector3(0, h, 0))
  // knot: a small faceted lump
  const kn = [P(-0.03, 0, 0.035), P(0.03, 0, 0.035), P(0.04, 0.03, 0), P(0.03, 0, -0.035), P(-0.03, 0, -0.035), P(-0.04, 0.03, 0)]
  const kc = P(0, 0.045, 0)
  for (let i = 0; i < 6; i++) tri(kn[i], kn[(i + 1) % 6], kc, i % 2 ? dark : lite)
  // tails: each a strip of three bends hanging down and a little out, ends cut on a slant
  for (const [sx, drop, sway] of [[-1, 0.26, 0.05], [1, 0.19, -0.03]]) {
    let a = P(sx * 0.01, 0.03, -0.02)
    let b = P(sx * 0.06, 0.03, -0.01)
    for (let j = 1; j <= 3; j++) {
      const f = j / 3
      const na = P(sx * (0.02 + f * 0.05) + sway * f, 0.03 + Math.sin(f * 2) * 0.03, -0.02 - drop * f)
      const nb = P(sx * (0.07 + f * 0.06) + sway * f, 0.03 + Math.sin(f * 2) * 0.035, -0.01 - drop * f - (j === 3 ? 0.035 : 0))
      tri(a, b, nb, j % 2 ? lite : dark)
      tri(a, nb, na, j % 2 ? lite : dark)
      a = na
      b = nb
    }
  }
  const cloth = new THREE.BufferGeometry()
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  cloth.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  cloth.computeVertexNormals()
  const words = new THREE.BufferGeometry()
  words.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3))
  words.setAttribute('uv', new THREE.Float32BufferAttribute(tuv, 2))
  words.computeVertexNormals()
  return { cloth, words }
}

const clothMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, flatShading: true })

// (x, z) = roughly where the pine stands; y = world height of the middle of the band
export function PineRibbon({ x, z, y }) {
  const geo = useMemo(() => build(x, z, y), [x, z, y])
  const tex = useArt('eggRibbon')
  if (!geo) return null
  return (
    <group>
      <mesh geometry={geo.cloth} material={clothMat} castShadow />
      {tex && (
        <mesh geometry={geo.words}>
          <meshStandardMaterial map={tex} roughness={1} emissive="#fff" emissiveMap={tex} emissiveIntensity={0.18} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  )
}
