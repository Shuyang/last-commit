import { useMemo } from 'react'
import * as THREE from 'three'
import { ROOMS } from './layout.js'
import { box, fuse, pipe, rod, V, xform } from './fableGeo.js'
import { Decal } from './PosterArt.jsx'

// The door from the B23 2F office out onto the red footbridge to B22 (user 12-11: "where the office
// meets the sky bridge it isn't a door from inside"). Room-local, drawn inside the office <Shell>
// by OfficeLightFable, which also owns the glass: its panes show the real campus, so through this
// door you look along the bridge deck. A fire-exit pair of glass leaves in dark stiles, a crash bar
// on each, a transom light over them, a dead badge reader on the jamb and a dark EXIT box over the
// head. The crash bars are chained and padlocked together and a notice is taped to the glass: the
// bridge is shut, like its stair down to Geek Square outside (SkyBridgesFable). Nothing here is
// interactable and the wall's collider is unchanged.

export const BRIDGE_DOOR = { x: -5, w: 1.9, head: 2.15 } // the bay between the mullions at x -6 and -4

const C = {
  stile: '#2f3436', stileHi: '#40474a', kick: '#8f8a7c', bar: '#9c988c', barDark: '#4a4d4f', jamb: '#55595a',
  chain: '#5d5a52', chainDark: '#3b3934', brass: '#b08a3a', rust: '#8a4a26', reader: '#1f2325', led: '#5a2a24',
  sign: '#e9e2d0', closer: '#6a6d6c', sweep: '#1a1c1d',
}
const at = (g, x, y, z, rot) => xform(g, { rot, pos: [x, y, z] })

function doorGeo() {
  const { d } = ROOMS.office
  const Z = -d / 2 // the window wall
  const { x: cx, w, head } = BRIDGE_DOOR
  const p = []
  const add = (g) => p.push(g)
  const span = (xa, xb, ya, yb, za, zb, c) => add(at(box(xb - xa, yb - ya, zb - za, c), (xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2))
  const x0 = cx - w / 2, x1 = cx + w / 2
  const zf = Z + 0.07 // back face of the leaves, zr = their room face
  const zr = Z + 0.115

  // frame inside the mullions: jambs, the head under the transom, a threshold plate on the carpet
  span(x0, x0 + 0.06, 0, head + 0.08, Z + 0.03, Z + 0.13, C.jamb)
  span(x1 - 0.06, x1, 0, head + 0.08, Z + 0.03, Z + 0.13, C.jamb)
  span(x0, x1, head, head + 0.08, Z + 0.03, Z + 0.13, C.jamb)
  span(x0 - 0.02, x1 + 0.02, 0, 0.014, Z + 0.02, Z + 0.2, C.kick)
  for (let i = 0; i < 5; i++) span(x0, x1, 0.014, 0.018, Z + 0.05 + i * 0.03, Z + 0.06 + i * 0.03, C.barDark) // its grip ribs

  for (const s of [-1, 1]) {
    const a = s < 0 ? x0 + 0.065 : cx + 0.004
    const b = s < 0 ? cx - 0.004 : x1 - 0.065
    // the leaf: two stiles, top rail, a tall bottom rail with a kick plate, a rubber sweep under it
    span(a, a + 0.075, 0.02, head - 0.005, zf, zr, C.stile)
    span(b - 0.075, b, 0.02, head - 0.005, zf, zr, s < 0 ? C.stile : C.stileHi)
    span(a, b, head - 0.085, head - 0.005, zf, zr, C.stile)
    span(a, b, 0.02, 0.26, zf, zr, C.stile)
    span(a + 0.02, b - 0.02, 0.045, 0.235, zr, zr + 0.004, C.kick)
    span(a, b, 0.004, 0.02, zf + 0.01, zr - 0.01, C.sweep)
    // glazing beads round the glass
    for (const y of [0.26, head - 0.097]) span(a + 0.075, b - 0.075, y, y + 0.012, zr - 0.012, zr + 0.003, C.stileHi)
    // crash bar: a flat housing across the leaf, the push pad standing off it, dark end caps
    const y = 1.02
    span(a + 0.04, b - 0.04, y - 0.045, y + 0.045, zr, zr + 0.022, C.barDark)
    const pa = s < 0 ? a + 0.3 : a + 0.1, pb = s < 0 ? b - 0.1 : b - 0.3 // the push pad: the latch side two thirds
    span(pa, pb, y - 0.032, y + 0.032, zr + 0.022, zr + 0.07, C.bar)
    span(pa, pb, y + 0.02, y + 0.032, zr + 0.07, zr + 0.074, '#bdb8a8') // light along its top edge
    const lx = s < 0 ? b - 0.1 : a + 0.1 // latch head at the meeting stile
    span(lx - 0.06, lx + 0.06, y - 0.06, y + 0.06, zr + 0.022, zr + 0.06, C.barDark)
    // closer on the top rail, its arm up to the head
    const kx = s < 0 ? a + 0.3 : b - 0.3
    span(kx - 0.13, kx + 0.13, head - 0.08, head - 0.02, zr, zr + 0.055, C.closer)
    add(rod(V(kx + s * 0.1, head - 0.03, zr + 0.06), V(kx - s * 0.12, head + 0.03, zr + 0.11), 0.009, 0.009, C.closer, 4))
    add(rod(V(kx - s * 0.12, head + 0.03, zr + 0.11), V(kx - s * 0.2, head + 0.04, Z + 0.13), 0.009, 0.009, C.closer, 4))
    // three hinge knuckles on the jamb side
    const hx = s < 0 ? a - 0.002 : b + 0.002
    for (const hy of [0.3, 1.1, 1.9]) add(rod(V(hx, hy - 0.05, zr + 0.006), V(hx, hy + 0.05, zr + 0.006), 0.011, 0.011, C.bar, 5))
  }

  // the chain: three turns round both crash bars across the meeting stiles, pulled tight, with a
  // loose tail and a brass padlock hanging under them
  const yb = 1.02
  const zo = zr + 0.085
  const zi = zr + 0.012
  for (const [k, dx] of [[0, 0.2], [1, 0.245], [2, 0.29]]) {
    const c = k % 2 ? C.chainDark : C.chain
    const yo = (k - 1) * 0.022
    for (const sx of [-1, 1]) {
      // a turn round the push pad
      const x = cx + sx * dx
      const ring = [V(x, yb + 0.048, zi), V(x + sx * 0.006, yb + 0.05, zo), V(x + sx * 0.012, yb - 0.05, zo), V(x + sx * 0.016, yb - 0.048, zi)]
      for (let i = 0; i < 3; i++) add(rod(ring[i], ring[i + 1], 0.011, 0.011, c, 5))
    }
    // and the run across the meeting stiles, sagging a little
    add(pipe([V(cx - dx, yb + yo, zo + 0.004), V(cx, yb + yo - 0.014, zo + 0.012), V(cx + dx, yb + yo, zo + 0.004)], 0.011, c, 10, 4))
  }
  // links you can count on the front run, and the tail
  for (let i = 0; i < 9; i++) {
    const x = cx - 0.16 + i * 0.04
    add(at(box(0.03, 0.036, 0.012, i % 2 ? C.chain : C.chainDark), x, yb - 0.036 - Math.sin(i * 0.39) * 0.012, zo + 0.02, [0, 0, i % 2 ? 0.5 : -0.4]))
  }
  const tail = [V(cx + 0.03, yb - 0.06, zo + 0.01), V(cx + 0.04, yb - 0.13, zo + 0.014), V(cx + 0.02, yb - 0.2, zo + 0.01), V(cx + 0.035, yb - 0.27, zo + 0.012)]
  add(pipe(tail, 0.01, C.chainDark, 12, 4))
  for (let i = 0; i < 5; i++) add(at(box(0.03, 0.034, 0.012, i % 2 ? C.chain : C.chainDark), cx + 0.033 - (i % 2) * 0.008, yb - 0.09 - i * 0.042, zo + 0.018, [0, 0, i % 2 ? 0.3 : -0.3]))
  // padlock
  const px = cx - 0.045, py = yb - 0.15
  add(pipe([V(px - 0.02, py + 0.03, zo + 0.012), V(px - 0.02, py + 0.075, zo + 0.012), V(px + 0.02, py + 0.075, zo + 0.012), V(px + 0.02, py + 0.03, zo + 0.012)], 0.006, C.bar, 10, 4))
  add(at(box(0.062, 0.058, 0.024, C.brass), px, py, zo + 0.012, [0, 0, 0.08]))
  add(at(box(0.012, 0.016, 0.004, C.barDark), px, py - 0.008, zo + 0.026))
  // rust the chain has left on the stiles
  span(cx - 0.06, cx + 0.06, yb - 0.22, yb - 0.07, zr + 0.0005, zr + 0.002, '#4a3a30')

  // badge reader on the east mullion, its cable trunking up to the ceiling, the light out
  const rx = x1 + 0.05
  span(rx - 0.012, rx + 0.012, 1.3, 2.62, Z + 0.11, Z + 0.125, '#bdb5a2')
  span(rx - 0.042, rx + 0.042, 1.08, 1.3, Z + 0.11, Z + 0.14, C.reader)
  span(rx - 0.03, rx + 0.03, 1.1, 1.2, Z + 0.14, Z + 0.144, '#2b3033')
  span(rx - 0.012, rx + 0.012, 1.255, 1.268, Z + 0.14, Z + 0.145, C.led)
  // the EXIT box over the head, on the wall above the window band (dark: nothing feeds it)
  span(cx - 0.21, cx + 0.21, 2.76, 2.98, Z + 0.01, Z + 0.07, '#d8d2c2')
  span(cx - 0.03, cx + 0.03, 2.98, 3.2, Z + 0.02, Z + 0.05, '#bdb5a2')
  return fuse(p, { jitter: 0.035, seed: 77 })
}

const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.05, flatShading: true })

export function BridgeDoor() {
  const geo = useMemo(doorGeo, [])
  const Z = -ROOMS.office.d / 2
  const { x } = BRIDGE_DOOR
  return (
    <group>
      <mesh geometry={geo} material={mat} />
      <Decal art="exitSign" p={[x, 2.87, Z + 0.072]} s={[0.4, 0.2]} glow={0.1} />
      {/* facilities' notice, taped inside the glass of the east leaf at eye height, one corner let go */}
      <Decal art="bridgeClosed" p={[x + 0.47, 1.52, Z + 0.118]} s={[0.36, 0.27]} rot={[0, 0, -0.035]} glow={0.2} />
    </group>
  )
}
