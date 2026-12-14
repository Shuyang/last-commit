import { useMemo } from 'react'
import * as THREE from 'three'
import { useGame } from '../game/store.js'
import { Decal } from './PosterArt.jsx'
import { PIT } from './terrain.js'
import { box, fuse, rod, V, xform } from './fableGeo.js'

// B23 east stairs: an open concrete stairwell against the building, eight
// steps down from the lawn to a small landing and the metal door of level B1.
// The hole in the lawn, the walking height and the footprint all come from PIT
// in terrain.js; colliders for the walls and rails are in layout.js.
// The door, card reader and on-call sheet keep their x/z (things.js) and sit
// PIT.depth lower than they used to.

const at = (g, x, y, z, rot) => xform(g, { rot, pos: [x, y, z] })
const C = {
  conc: '#9a968b',
  concDark: '#7d796f',
  concPale: '#b3aea2',
  steel: '#3f6f73',
  steelDark: '#2f5356',
  door: '#7f8784',
  doorDark: '#5d6462',
  yellow: '#e8b030',
}
const { x0, x1, z0, zl, z1, depth } = PIT
const tint = (g, c) => { const col = new THREE.Color(c); const n = g.attributes.position.count; const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
const F = -depth // landing level
const STEPS = 8
const RISE = depth / STEPS
const RUN = (z1 - zl) / STEPS
export const B1_DOOR = { z: -46, w: 1.0, h: 2.0 }
// The custodial closet (script 5, 12-14): a narrow, low steel door in the end wall of the well, facing
// you as you come down the steps, beside the basement door. Locked with a key until chapter 5
// (flags.closetOpen); then it stands open, hinged on its east edge, and the rota taped to its back
// faces the landing. xa..xb = the doorway, h its height, d the closet's depth behind the wall.
export const CLOSET = { xa: PIT.x0 + 0.3, xb: PIT.x0 + 1.0, h: 1.64, d: 0.75 }

function wellGeo() {
  const p = []
  const add = (g) => p.push(g)
  const span = (xa, xb, ya, yb, za, zb, c) => add(at(box(xb - xa, yb - ya, zb - za, c), (xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2))
  // landing and steps
  span(x0, x1, F - 0.2, F, z0, zl, C.concDark)
  for (let i = 0; i < STEPS; i++) {
    const top = F + (i + 1) * RISE
    span(x0, x1, F - 0.2, top, zl + i * RUN, zl + (i + 1) * RUN, i % 2 ? C.conc : C.concPale)
    // worn yellow nosing
    span(x0 + 0.02, x1 - 0.02, top - 0.012, top + 0.004, zl + i * RUN, zl + i * RUN + 0.045, C.yellow)
  }
  // retaining walls with a kerb that stands a hand above the lawn
  span(x0 - 0.5, x0, F - 0.2, 0.14, z0 - 0.2, z1, C.conc) // against the building
  span(x1, x1 + 0.2, F - 0.2, 0.14, z0 - 0.2, z1, C.conc)
  // the end wall, with the custodial closet's doorway in it (CLOSET)
  span(x0 - 0.5, CLOSET.xa, F - 0.2, 0.14, z0 - 0.2, z0, C.conc)
  span(CLOSET.xb, x1 + 0.2, F - 0.2, 0.14, z0 - 0.2, z0, C.conc)
  span(CLOSET.xa, CLOSET.xb, F + CLOSET.h, 0.14, z0 - 0.2, z0, C.conc)
  span(CLOSET.xa, CLOSET.xb, F - 0.2, F, z0 - 0.2, z0, C.concDark)
  {
    const { xa, xb, h, d } = CLOSET
    // steel frame; the ledge on top of it is where Julian kept the key
    span(xa - 0.05, xa, F, F + h + 0.05, z0 - 0.02, z0 + 0.03, C.doorDark)
    span(xb, xb + 0.05, F, F + h + 0.05, z0 - 0.02, z0 + 0.03, C.doorDark)
    span(xa - 0.05, xb + 0.05, F + h, F + h + 0.05, z0 - 0.02, z0 + 0.05, C.doorDark)
    // the closet itself: a slot dug in behind the wall, block walls painted dark, a shelf
    span(xa - 0.12, xb + 0.12, F - 0.1, F, z0 - 0.2 - d, z0 - 0.2, '#4a4d4c')
    span(xa - 0.12, xb + 0.12, F + h + 0.04, F + h + 0.12, z0 - 0.2 - d, z0 - 0.2, '#3d403f')
    span(xa - 0.12, xb + 0.12, F, F + h + 0.04, z0 - 0.28 - d, z0 - 0.2 - d, '#565a58')
    span(xa - 0.12, xa - 0.04, F, F + h + 0.04, z0 - 0.2 - d, z0 - 0.2, '#4f5351')
    span(xb + 0.04, xb + 0.12, F, F + h + 0.04, z0 - 0.2 - d, z0 - 0.2, '#4f5351')
    span(xa - 0.04, xb + 0.04, F + 1.22, F + 1.25, z0 - 0.2 - d, z0 - d + 0.08, '#8a8f8a')
    const zc = z0 - 0.2 - d / 2
    // two mops leaning in the corner, heads up, grey with old water
    for (const [dx, lean, c] of [[0.1, 0.1, '#b9b3a2'], [0.22, -0.06, '#a8a393']]) {
      const foot = V(xa + dx, F, zc - 0.12)
      const head = V(xa + dx + lean, F + 1.38, z0 - 0.26 - d + 0.08)
      add(rod(foot, head, 0.014, 0.014, '#a07a4e', 5))
      for (let i = 0; i < 7; i++) add(rod(head, V(head.x - 0.07 + i * 0.023, head.y - 0.2 - (i % 3) * 0.03, head.z + 0.04 + (i % 2) * 0.03), 0.014, 0.01, c, 4))
    }
    // the bucket on wheels with its wringer
    const bx0 = xb - 0.24
    add(at(new THREE.CylinderGeometry(0.17, 0.14, 0.3, 10).toNonIndexed(), bx0, F + 0.2, zc)); p[p.length - 1] = tint(p[p.length - 1], C.yellow)
    add(at(box(0.2, 0.16, 0.14, '#c9962a'), bx0, F + 0.4, zc - 0.08))
    add(rod(V(bx0 + 0.08, F + 0.44, zc - 0.08), V(bx0 + 0.14, F + 0.78, zc - 0.02), 0.012, 0.012, '#3a3c3e', 5))
    for (const [ax, az] of [[-0.11, -0.1], [0.11, -0.1], [-0.11, 0.1], [0.11, 0.1]]) add(at(box(0.04, 0.05, 0.04, '#2c2e2f'), bx0 + ax, F + 0.025, zc + az))
    // the unopened carton of bin liners on the shelf, a spray bottle, a stack of folded cloths
    add(at(box(0.3, 0.2, 0.22, '#b89a6c'), xa + 0.2, F + 1.35, zc - 0.05, [0, 0.12, 0]))
    add(at(box(0.31, 0.03, 0.05, '#d8c9a3'), xa + 0.2, F + 1.452, zc - 0.05, [0, 0.12, 0]))
    add(rod(V(xb - 0.12, F + 1.25, zc), V(xb - 0.12, F + 1.42, zc), 0.035, 0.03, '#3d6f9e', 7))
    add(at(box(0.04, 0.05, 0.07, '#f1ede2'), xb - 0.12, F + 1.45, zc + 0.02))
    add(at(box(0.18, 0.06, 0.14, '#8fb3ad'), xb - 0.34, F + 1.28, zc))
  }
  // board marks on the long wall, a rain stain under the kerb
  for (let k = 1; k < 4; k++) span(x1 - 0.004, x1, F + k * 0.42, F + k * 0.42 + 0.015, z0, zl + 0.3, C.concDark)
  span(x1 - 0.006, x1, F, F + 0.5, z0 + 0.5, z0 + 0.9, C.concDark)
  // door surround: a concrete portal that rises out of the well against the wall
  const dz = B1_DOOR.z
  span(x0 - 0.5, x0 + 0.06, F, F + B1_DOOR.h + 0.36, dz - 0.72, dz - 0.5, C.concPale)
  span(x0 - 0.5, x0 + 0.06, F, F + B1_DOOR.h + 0.36, dz + 0.5, dz + 0.72, C.concPale)
  span(x0 - 0.5, x0 + 0.1, F + B1_DOOR.h, F + B1_DOOR.h + 0.36, dz - 0.78, dz + 0.78, C.concPale)
  span(x0 - 0.5, x0, 0.14, F + B1_DOOR.h + 0.1, dz - 0.5, dz + 0.5, C.concDark)
  // a little steel canopy over the door
  add(at(box(0.7, 0.04, 1.7, C.steelDark), x0 + 0.3, F + B1_DOOR.h + 0.42, dz, [0, 0, -0.1]))
  for (const s of [-1, 1]) add(rod(V(x0, F + B1_DOOR.h + 0.75, dz + s * 0.7), V(x0 + 0.6, F + B1_DOOR.h + 0.42, dz + s * 0.7), 0.012, 0.012, C.steelDark, 5))
  // guard rail on the kerb: long side and the far end
  const post = (x, z) => add(rod(V(x, 0.14, z), V(x, 1.14, z), 0.022, 0.022, C.steel, 6))
  const xr = x1 + 0.1
  const zs = z0 - 0.1
  const n = 6
  for (let i = 0; i <= n; i++) post(xr, zs + ((z1 - 0.05 - zs) * i) / n)
  for (const h of [1.14, 0.66]) add(rod(V(xr, h, zs), V(xr, h, z1 - 0.05), h > 1 ? 0.028 : 0.016, h > 1 ? 0.028 : 0.016, C.steel, 6))
  for (const x of [x0 + 0.1, (x0 + xr) / 2]) post(x, zs)
  for (const h of [1.14, 0.66]) add(rod(V(x0 - 0.1, h, zs), V(xr, h, zs), h > 1 ? 0.028 : 0.016, h > 1 ? 0.028 : 0.016, C.steel, 6))
  // handrail down the stairs on the building side, on brackets
  const hr = (z) => F + 0.92 + Math.max(0, Math.min(1, (z - zl) / (z1 - zl))) * depth
  const hp = [V(x0 + 0.07, hr(zl - 0.5), zl - 0.5), V(x0 + 0.07, hr(zl), zl), V(x0 + 0.07, hr(z1), z1), V(x0 + 0.07, hr(z1), z1 + 0.25)]
  for (let i = 0; i < 3; i++) add(rod(hp[i], hp[i + 1], 0.022, 0.022, C.steel, 6))
  for (const z of [zl - 0.3, zl + 0.8, z1 - 0.5]) add(rod(V(x0, hr(z) - 0.05, z), V(x0 + 0.07, hr(z) - 0.02, z), 0.01, 0.01, C.steelDark, 4))
  // card reader housing by the door, a bulkhead lamp over it
  add(at(box(0.05, 0.2, 0.12, '#26262a'), x0 + 0.03, F + 1.3, dz - 0.9))
  add(at(box(0.08, 0.1, 0.24, C.concDark), x0 + 0.04, F + B1_DOOR.h + 0.2, dz))
  // floor drain, and what the wind dropped in here over eleven autumns
  add(at(box(0.3, 0.012, 0.3, '#3a3c3e'), x1 - 0.4, F + 0.004, z0 + 0.4))
  for (let k = 0; k < 4; k++) add(at(box(0.26, 0.014, 0.02, C.concDark), x1 - 0.4, F + 0.012, z0 + 0.3 + k * 0.07))
  let s = 9
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 46; i++) {
    const corner = rnd() < 0.6
    const x = corner ? x1 - 0.1 - rnd() * rnd() * 1.2 : x0 + 0.1 + rnd() * (x1 - x0 - 0.2)
    const z = corner ? z0 + 0.08 + rnd() * rnd() * 1.4 : z0 + rnd() * (z1 - z0)
    const stepI = Math.floor((z - zl) / RUN)
    const y = z < zl ? F : F + (Math.min(STEPS - 1, stepI) + 1) * RISE
    add(at(box(0.09 + rnd() * 0.07, 0.006, 0.05 + rnd() * 0.04, ['#b0822e', '#8a5a26', '#c79a3c', '#7d6a3c'][i % 4]), x, y + 0.006 + rnd() * 0.02 * (corner ? 3 : 1), z, [rnd() * 0.5, rnd() * 6.3, rnd() * 0.5]))
  }
  // a blade sign on a post where the steps start
  add(rod(V(xr, 0.14, z1 + 0.25), V(xr, 2.25, z1 + 0.25), 0.03, 0.03, C.steelDark, 6))
  add(at(box(0.04, 0.42, 0.72, '#f4efe2'), xr, 2.0, z1 + 0.25))
  return fuse(p, { jitter: 0.04, seed: 51 })
}

function signTexture() {
  const c = document.createElement('canvas')
  c.width = 432
  c.height = 252
  const g = c.getContext('2d')
  g.fillStyle = '#f4efe2'
  g.fillRect(0, 0, 432, 252)
  g.fillStyle = '#3f6f73'
  g.fillRect(0, 0, 432, 16)
  g.fillStyle = '#2f2c27'
  g.textAlign = 'center'
  g.font = '800 120px "Helvetica Neue", Arial, sans-serif'
  g.fillText('B1', 150, 150)
  g.font = '800 110px "Helvetica Neue", Arial, sans-serif'
  g.fillText('↓', 330, 146)
  g.font = '700 30px "Helvetica Neue", Arial, sans-serif'
  g.fillStyle = '#6a665c'
  g.fillText('SERVER ROOM · STAIRS', 216, 214)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

const concMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })

const doorMat = new THREE.MeshStandardMaterial({ color: '#6f7d78', roughness: 0.6, metalness: 0.35 })
const trimMat = new THREE.MeshStandardMaterial({ color: '#c9c5b8', roughness: 0.4, metalness: 0.6 })
function ClosetDoor() {
  const open = useGame((s) => !!s.flags.closetOpen)
  const { xa, xb, h } = CLOSET
  const w = xb - xa
  return (
    <group>
      {/* hinged on the east jamb; open, the leaf stands square to the wall with its back to the landing */}
      <group position={[xb, F, z0 + 0.012]} rotation={[0, open ? Math.PI / 2 - 0.12 : 0, 0]}>
        <mesh position={[-w / 2, h / 2, 0]} material={doorMat} castShadow>
          <boxGeometry args={[w - 0.01, h - 0.01, 0.04]} />
        </mesh>
        <mesh position={[-w + 0.1, 0.92, 0.035]} material={trimMat}>
          <boxGeometry args={[0.035, 0.14, 0.03]} />
        </mesh>
        <mesh position={[-w + 0.1, 0.78, 0.024]} rotation={[Math.PI / 2, 0, 0]} material={trimMat}>
          <cylinderGeometry args={[0.018, 0.018, 0.012, 10]} />
        </mesh>
        <mesh position={[-w / 2, 0.14, 0.022]}>
          <boxGeometry args={[w - 0.08, 0.22, 0.006]} />
          <meshStandardMaterial color="#5d6462" roughness={0.6} metalness={0.4} />
        </mesh>
        <Decal art="custodialSign" p={[-w / 2, 1.36, 0.022]} s={[0.4, 0.09]} glow={0.22} />
        <Decal art="custodial" p={[-w / 2, 0.98, -0.022]} s={[0.42, 0.56]} rot={[0, Math.PI, -0.03]} glow={0.2} />
      </group>
      {/* the key on the ledge of the frame, under eleven years of dust, until it is used */}
      {!open && (
        <mesh position={[xa + 0.2, F + h + 0.056, z0 + 0.03]} rotation={[0, 0.5, 0]}>
          <boxGeometry args={[0.06, 0.006, 0.022]} />
          <meshStandardMaterial color="#9a917a" roughness={0.9} />
        </mesh>
      )}
    </group>
  )
}

export function B23Stairwell() {
  // the door stays shut until the Prismbook is held to the reader (flags.badged), and shuts again
  // behind you (things.js clears badged on the way in); basementOpen only means the reader takes it
  const armed = useGame((s) => !!s.flags.basementOpen)
  const open = useGame((s) => !!s.flags.basementOpen && !!s.flags.badged)
  const led = open ? '#3f6' : armed ? '#e8b030' : null
  const time = useGame((s) => s.time)
  const geo = useMemo(wellGeo, [])
  const sign = useMemo(signTexture, [])
  const dz = B1_DOOR.z
  const lit = time === 'night' || time === 'dusk'
  const xr = x1 + 0.1
  return (
    <group>
      <mesh geometry={geo} material={concMat} castShadow receiveShadow />
      {/* the door leaf: shut and scuffed, or standing ajar once the reader lets you in */}
      <group position={[x0 + 0.03, F, dz + B1_DOOR.w / 2]} rotation={[0, open ? -0.5 : 0, 0]}>
        <mesh position={[0, B1_DOOR.h / 2, -B1_DOOR.w / 2]} castShadow>
          <boxGeometry args={[0.05, B1_DOOR.h, B1_DOOR.w]} />
          <meshStandardMaterial color="#7f8784" roughness={0.6} metalness={0.4} />
        </mesh>
        <mesh position={[0.03, B1_DOOR.h * 0.3, -B1_DOOR.w / 2]}>
          <boxGeometry args={[0.012, 0.5, B1_DOOR.w - 0.16]} />
          <meshStandardMaterial color="#6d7573" roughness={0.6} metalness={0.4} />
        </mesh>
        <mesh position={[0.05, 1.0, -B1_DOOR.w + 0.12]}>
          <boxGeometry args={[0.05, 0.04, 0.16]} />
          <meshStandardMaterial color="#c9c5b8" roughness={0.4} metalness={0.6} />
        </mesh>
        <Decal art="basementSign" p={[0.03, 1.8, -B1_DOOR.w / 2]} s={[0.8, 0.2]} rot={[0, Math.PI / 2, 0]} glow={0.25} />
        <Decal art="tailgate" p={[0.03, 1.22, -B1_DOOR.w / 2 + 0.2]} s={[0.24, 0.24]} rot={[0, Math.PI / 2, 0.04]} glow={0.2} />
      </group>
      {open && (
        <mesh position={[x0 - 0.2, F + B1_DOOR.h / 2, dz]}>
          <boxGeometry args={[0.3, B1_DOOR.h, B1_DOOR.w]} />
          <meshBasicMaterial color="#07090a" />
        </mesh>
      )}
      {/* reader LED, lamp glass, the on-call sheet on the wall by the steps */}
      <mesh position={[x0 + 0.058, F + 1.36, dz - 0.9]}>
        <boxGeometry args={[0.01, 0.04, 0.06]} />
        <meshStandardMaterial color={led || '#111'} emissive={led || '#000'} emissiveIntensity={led ? 2 : 0} toneMapped={!led} />
      </mesh>
      <mesh position={[x0 + 0.09, F + B1_DOOR.h + 0.19, dz]}>
        <boxGeometry args={[0.03, 0.07, 0.2]} />
        <meshStandardMaterial color="#f6e9c8" emissive="#ffcf8a" emissiveIntensity={lit ? 2.2 : 0.15} toneMapped={!lit} />
      </mesh>
      {lit && <pointLight position={[x0 + 0.5, F + B1_DOOR.h, dz]} color="#ffcf8a" intensity={2.2} distance={5} decay={1.4} />}
      <Decal art="oncall" p={[x0 + 0.012, F + 1.55, dz + 0.98]} s={[0.42, 0.56]} rot={[0, Math.PI / 2, 0.02]} glow={0.2} />
      <ClosetDoor />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[xr + s * 0.022, 2.0, z1 + 0.25]} rotation={[0, (s * Math.PI) / 2, 0]}>
          <planeGeometry args={[0.72, 0.42]} />
          <meshStandardMaterial map={sign} roughness={0.9} emissive="#fff" emissiveMap={sign} emissiveIntensity={0.2} />
        </mesh>
      ))}
    </group>
  )
}
