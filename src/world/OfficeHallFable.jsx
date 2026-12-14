import * as THREE from 'three'
import { useGame } from '../game/store.js'
import { OFFICE_HALL, ROOMS } from './layout.js'
import { fuse, paint, pipe, rod, V, xform } from './fableGeo.js'
import { bx, cy, Decor, leaves, plant, quad, ROOM_P as P } from './RoomsFable.jsx'
import { Decal } from './PosterArt.jsx'
import { useMemo } from 'react'

// The rest of the B23 2F floor (12-14, Shuyang: the floor was built for many more people and in the end
// only the six were left). South of the team's back wall, through an opening, a hall of desks that were
// cleared years before the campus shut: no monitors, no chairs (the movers took them), cable stubs at
// the grommets, clean prints in the dust where things stood. Office-local coordinates, z from the
// back wall (ROOMS.office.d / 2) to OFFICE_HALL.depth beyond it.

// desk centres: two back-to-back blocks of twelve
export const HALL_DESKS = []
for (const [z, flip] of [[8.3, 1], [9.3, 0], [12.3, 1], [13.3, 0]]) for (let i = 0; i < 6; i++) HALL_DESKS.push([-6.6 + i * 2.3, z, flip])

const FADED = ['#b9ad8c', '#a9b3a6', '#b7a79a', '#a3adb3', '#b3ab9d', '#aeb0a0']

function emptyDesk(k) {
  const p = []
  p.push(bx(2.2, 0.05, 1, '#dccba6', 0, 0.74, 0))
  p.push(bx(2.21, 0.052, 0.02, P.wood, 0, 0.74, 0.5))
  for (const x of [-1.1, 1.1]) p.push(bx(0.02, 0.052, 1, P.wood, x, 0.74, 0))
  for (const x of [-1.04, 1.04]) {
    p.push(bx(0.05, 0.72, 0.06, P.greyDark, x, 0.36, -0.42))
    p.push(bx(0.05, 0.72, 0.06, P.greyDark, x, 0.36, 0.42))
    p.push(bx(0.05, 0.05, 0.9, P.greyDark, x, 0.05, 0))
  }
  // pedestal: the drawers were emptied, on some desks one was left pulled out
  p.push(bx(0.42, 0.56, 0.6, P.greyPale, 0.76, 0.3, 0.12))
  for (const [i, y] of [0.16, 0.34, 0.5].entries()) p.push(bx(0.36, 0.14, 0.02, P.sand, 0.76, y, k % 5 === i ? 0.62 : 0.43))
  if (k % 5 < 3) p.push(bx(0.36, 0.02, 0.2, P.greyDark, 0.76, [0.1, 0.28, 0.44][k % 5], 0.52))
  // the low screen at the back, its colour gone to the same tired grey as its neighbours
  p.push(bx(2.3, 0.55, 0.06, FADED[k % 6], 0, 1.05, -0.47))
  p.push(bx(2.3, 0.72, 0.04, P.greyPale, 0, 0.42, -0.47))
  p.push(bx(2.34, 0.03, 0.075, P.greyPale, 0, 1.335, -0.47))
  for (const x of [-1.16, 1.16]) p.push(bx(0.03, 0.6, 0.075, P.greyPale, x, 1.05, -0.47))
  // dust over the top, with the clean prints of a monitor foot and a keyboard
  p.push(quad(2.16, 0.96, '#cdbd98', 0, 0.7665, 0))
  p.push(quad(0.27, 0.19, '#e6d7b2', -0.05 + (k % 3) * 0.12, 0.767, -0.3))
  p.push(quad(0.46, 0.16, '#e2d3ae', (k % 4) * 0.08 - 0.1, 0.767, 0.14, ((k % 3) - 1) * 0.06))
  // cable grommet with the stubs of what was unplugged
  p.push(cy(0.035, 0.004, P.charcoal, -0.7, 0.768, -0.3, 8))
  p.push(pipe([V(-0.7, 0.75, -0.3), V(-0.69, 0.81, -0.29), V(-0.62, 0.79, -0.24 + (k % 3) * 0.04), V(-0.52, 0.772, -0.2)], 0.006, P.charcoal, 8, 4))
  if (k % 2) p.push(pipe([V(-0.71, 0.75, -0.31), V(-0.74, 0.8, -0.3), V(-0.82, 0.775, -0.22)], 0.005, P.greyPale, 6, 4))
  // the movers' tag: a strip of blue tape on the corner
  if (k % 3 !== 1) p.push(quad(0.14, 0.045, '#4f78a6', 0.9, 0.7675, 0.4, 0.2))
  return p
}

function buildHall(s, g) {
  const { w, d, h } = ROOMS.office
  const X = w / 2
  const Z0 = d / 2 + 0.1 // the hall side of the partition
  const Z1 = d / 2 + OFFICE_HALL.depth
  const zm = (Z0 + Z1) / 2
  // carpet: the same tiles, never walked pale; the paler squares are where chair mats lay
  for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) if ((i * 5 + j * 3) % 4 === 0) s.push(quad(2, 2, '#5e5a4e', -X + 1 + i * 2, 0.005, Z0 + 0.9 + j * 2))
  for (const [x, z, flip] of HALL_DESKS) s.push(quad(1.2, 0.95, '#8a8474', x, 0.006, z + (flip ? -1 : 1) * 0.95))
  // ceiling grid, every panel dead but one at the far end
  for (let x = -8; x <= 8; x += 2) s.push(bx(0.05, 0.03, Z1 - Z0, P.greyPale, x, h - 0.015, zm))
  for (let z = Z0 + 1.9; z < Z1; z += 2) s.push(bx(w, 0.03, 0.05, P.greyPale, 0, h - 0.015, z))
  for (const [x, z, on] of [[-5, 8.9, 0], [-1, 8.9, 0], [3, 8.9, 0], [-5, 12.9, 0], [-1, 12.9, 0], [3, 12.9, 1], [7, 10.9, 0]]) {
    s.push(bx(1.2, 0.04, 0.6, P.greyPale, x, h - 0.03, z))
    ;(on ? g : s).push(bx(1.1, 0.01, 0.5, on ? '#d9dccb' : P.grey, x, h - 0.055, z))
  }
  // the opening in the team's back wall: jambs, head, base boards either side
  const { x0, x1, h: oh } = OFFICE_HALL
  for (const x of [x0, x1]) s.push(bx(0.08, oh, 0.22, P.greyDark, x, oh / 2, d / 2 + 0.05))
  s.push(bx(x1 - x0 + 0.08, 0.08, 0.22, P.greyDark, (x0 + x1) / 2, oh + 0.04, d / 2 + 0.05))
  for (const [xa, xb] of [[-X, x0], [x1, X]]) s.push(bx(xb - xa, 0.12, 0.04, P.greyDark, (xa + xb) / 2, 0.06, Z0 + 0.02))
  s.push(bx(w, 0.12, 0.05, P.greyDark, 0, 0.06, Z1 - 0.03))
  for (const sx of [-1, 1]) s.push(bx(0.05, 0.12, Z1 - Z0, P.greyDark, sx * (X - 0.03), 0.06, zm))
  // far wall: a faded stripe, three pin boards stripped to the cork (a few pins, one torn corner)
  s.push(bx(w - 2, 0.5, 0.03, '#8fa6a0', 0, 2.2, Z1 - 0.02))
  for (const x of [-5.4, 0, 5.4]) {
    s.push(bx(2.6, 1.1, 0.04, P.greyPale, x, 1.35, Z1 - 0.03))
    s.push(bx(2.5, 1.0, 0.04, P.tan, x, 1.35, Z1 - 0.04))
    for (const [dx, dy, c] of [[-0.9, 0.3, P.rust], [0.4, -0.2, P.blue], [0.95, 0.35, P.ochre]]) s.push(bx(0.025, 0.025, 0.02, c, x + dx, 1.35 + dy, Z1 - 0.07))
  }
  s.push(bx(0.16, 0.12, 0.005, P.paper, -5.4 + 0.4, 1.35 - 0.26, Z1 - 0.065, [0, 0, 0.5]))

  // the desks
  HALL_DESKS.forEach(([x, z, flip], k) => {
    for (const p of emptyDesk(k)) s.push(xform(p, { rot: [0, flip ? Math.PI : 0, 0], pos: [x, 0, z] }))
  })

  // what the movers left: a flat dolly, a stack of empty totes, a coil of network cable, the water cooler
  s.push(bx(0.9, 0.04, 0.6, P.wood, 6.9, 0.15, 7.4, [0, 0.3, 0]))
  for (const [dx, dz] of [[-0.35, -0.22], [0.35, -0.22], [-0.35, 0.22], [0.35, 0.22]]) s.push(cy(0.05, 0.05, P.charcoal, 6.9 + dx, 0.06, 7.4 + dz, 6, 0.05, [0, 0, Math.PI / 2]))
  for (let i = 0; i < 3; i++) {
    s.push(bx(0.62, 0.3, 0.44, P.blue, 7.6, 0.16 + i * 0.33, 9.6, [0, 0.1 * i, 0]))
    s.push(bx(0.66, 0.035, 0.48, P.ochre, 7.6, 0.325 + i * 0.33, 9.6, [0, 0.1 * i, 0]))
  }
  s.push(xform(paint(new THREE.TorusGeometry(0.2, 0.035, 5, 14), P.blue), { rot: [Math.PI / 2, 0, 0], pos: [7.3, 0.04, 12.2] }))
  s.push(bx(0.34, 1.0, 0.34, P.paper, 4.2, 0.5, Z0 + 0.25))
  s.push(cy(0.14, 0.4, P.tealPale, 4.2, 1.2, Z0 + 0.25, 10))
  plant(s, -8.3, 6.8, { h: 1.3, r: 0.3, pot: P.rust, dry: true })
  plant(s, -8.3, 15.3, { h: 1.1, r: 0.3, pot: P.rust, dry: true })
  // two ceiling tiles down in the far aisle
  s.push(bx(1.9, 0.04, 1.9, P.charcoal, -3, h + 0.01, 11))
  s.push(bx(1.1, 0.04, 0.9, P.paper, -3.2, 0.03, 10.9, [0, 0.5, 0]))
  s.push(bx(0.8, 0.04, 0.7, P.paper, -2.4, 0.05, 11.2, [0.05, -0.4, 0]))
  leaves(s, 1.7, 7.0, 6, 2, 9)
}

export function OfficeHall() {
  const { d } = ROOMS.office
  const dim = useGame((st) => (st.time === 'night' ? 0.5 : 1))
  return (
    <>
      <Decor build={buildHall} seed={24} />
      <pointLight position={[0, 2.7, d / 2 + OFFICE_HALL.depth / 2 + 0.5]} intensity={3.2 * dim} distance={16} decay={1.4} color="#c9d0d2" />
      <Decal art="sloganHarness" p={[6.6, 1.5, d / 2 + 0.105]} s={[0.95, 1.35]} rot={[0, 0, 0.012]} glow={0.18} />
    </>
  )
}

// ---- The Martian (ch3 3-1): a paperback beside the broken keyboard on Dimitri's desk, spine uncreased,
// bookmark near the front. Yao Xu takes it (flags.martianTaken); after that it lies open, face down, on
// the shelf over the RV bed.
const bookMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })
export const MARTIAN = { desk: [-0.55, 0.766, 2.5, 0.28], rv: [-0.97, 1.966, -1.28, 0.12] }
export function MartianBook({ where }) {
  const taken = useGame((st) => !!st.flags.martianTaken)
  const shut = useMemo(() => fuse([bx(0.108, 0.02, 0.174, '#efe6d0', 0, 0.011, 0), bx(0.112, 0.003, 0.178, '#c2552d', 0, 0.0225, 0), bx(0.112, 0.003, 0.178, '#c2552d', 0, 0.0015, 0), bx(0.004, 0.024, 0.178, '#c2552d', -0.056, 0.012, 0), bx(0.012, 0.001, 0.05, '#3f6f73', 0.02, 0.019, -0.1)], { jitter: 0.004, seed: 3 }), [])
  const open = useMemo(() => {
    const p = []
    for (const sx of [-1, 1]) {
      p.push(xform(bx(0.11, 0.009, 0.176, '#efe6d0', 0.055, 0, 0), { rot: [0, 0, -0.32], scale: [sx, 1, 1], pos: [0, 0.036, 0] }))
      p.push(xform(bx(0.112, 0.003, 0.18, '#c2552d', 0.056, 0.006, 0), { rot: [0, 0, -0.32], scale: [sx, 1, 1], pos: [0, 0.036, 0] }))
    }
    return fuse(p, { jitter: 0.004, seed: 4 })
  }, [])
  if (where === 'office') {
    if (taken) return null
    const [x, y, z, yaw] = MARTIAN.desk
    return (
      <group position={[x, y, z]} rotation={[0, yaw, 0]}>
        <mesh geometry={shut} material={bookMat} castShadow />
        <Decal art="martianCover" p={[0, 0.0245, 0]} s={[0.11, 0.176]} rot={[-Math.PI / 2, 0, 0]} glow={0.14} />
      </group>
    )
  }
  if (!taken) return null
  const [x, y, z, yaw] = MARTIAN.rv
  return (
    <group position={[x, y, z]} rotation={[0, yaw, 0]}>
      <mesh geometry={open} material={bookMat} castShadow />
      <Decal art="martianCover" p={[0.053, 0.0275, 0]} s={[0.108, 0.174]} rot={[-Math.PI / 2, -0.32, 0, 'ZXY']} glow={0.14} />
    </group>
  )
}
