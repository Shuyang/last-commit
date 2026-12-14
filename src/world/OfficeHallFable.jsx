import * as THREE from 'three'
import { useGame } from '../game/store.js'
import { OFFICE_HALL, ROOMS } from './layout.js'
import { fuse, paint, pipe, rod, V, xform } from './fableGeo.js'
import { bx, chair, cy, Decor, leaves, plant, quad, ROOM_P as P } from './RoomsFable.jsx'
import { Decal } from './PosterArt.jsx'
import { useMemo } from 'react'

// The rest of the B23 2F floor (12-14, Shuyang: first a hall of cleared desks, "太挤了", then "或者另一边
// 改成会议室呢"). South of the team's back wall, through the opening: a corridor, and off it three
// glass-fronted meeting rooms nobody has booked since 2035. Office-local coordinates, z from the back
// wall (ROOMS.office.d / 2) to OFFICE_HALL.depth beyond it.
export const MEETING = {
  front: 8.4, // the glass fronts stand on this z line; the corridor is north of it
  rooms: [
    { x0: -9, x1: -3, door: -5, name: 'HALTING PROBLEM', no: 'B23-2-01', seats: 8 },
    { x0: -3, x1: 3, door: 1.7, name: 'REPLY ALL', no: 'B23-2-02', seats: 8 },
    { x0: 3, x1: 9, door: 6, name: '404 · ROOM NOT FOUND', no: 'B23-2-03', seats: 8 },
  ],
}
const DOOR_W = 1.0

function buildHall(s, g) {
  const { w, d, h } = ROOMS.office
  const X = w / 2
  const Z0 = d / 2 + 0.1 // the corridor side of the team's back wall
  const Z1 = d / 2 + OFFICE_HALL.depth
  const F = MEETING.front
  const zm = (Z0 + Z1) / 2
  // carpet: the same tiles; a runner down the corridor worn pale
  for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) if ((i * 5 + j * 3) % 4 === 0) s.push(quad(2, 2, '#5e5a4e', -X + 1 + i * 2, 0.005, Z0 + 0.9 + j * 2))
  s.push(quad(w - 1.2, 1.2, '#8a8474', 0, 0.007, (Z0 + F) / 2))
  // ceiling grid, panels dead but one at the far end of the corridor
  for (let x = -8; x <= 8; x += 2) s.push(bx(0.05, 0.03, Z1 - Z0, P.greyPale, x, h - 0.015, zm))
  for (let z = Z0 + 1.9; z < Z1; z += 2) s.push(bx(w, 0.03, 0.05, P.greyPale, 0, h - 0.015, z))
  for (const [x, z, on] of [[-5, 7.2, 0], [-1, 7.2, 0], [3, 7.2, 0], [7, 7.2, 1], [-6, 12.2, 0], [0, 12.2, 0], [6, 12.2, 0]]) {
    s.push(bx(1.2, 0.04, 0.6, P.greyPale, x, h - 0.03, z))
    ;(on ? g : s).push(bx(1.1, 0.01, 0.5, on ? '#d9dccb' : P.grey, x, h - 0.055, z))
  }
  // the opening in the team's back wall: jambs, head, base boards either side
  const { x0, x1, h: oh } = OFFICE_HALL
  for (const x of [x0, x1]) s.push(bx(0.08, oh, 0.22, P.greyDark, x, oh / 2, d / 2 + 0.05))
  s.push(bx(x1 - x0 + 0.08, 0.08, 0.22, P.greyDark, (x0 + x1) / 2, oh + 0.04, d / 2 + 0.05))
  for (const [xa, xb] of [[-X, x0], [x1, X]]) s.push(bx(xb - xa, 0.12, 0.04, P.greyDark, (xa + xb) / 2, 0.06, Z0 + 0.02))
  s.push(bx(w, 0.12, 0.05, P.greyDark, 0, 0.06, Z1 - 0.03))

  for (const [i, r] of MEETING.rooms.entries()) {
    const cx = (r.x0 + r.x1) / 2
    const cz = (F + Z1) / 2 + 0.2
    // the wall between rooms, painted one of the company colours on the side you see from the door
    if (r.x1 < X) {
      s.push(bx(0.12, h, Z1 - F, P.paper, r.x1, h / 2, (F + Z1) / 2))
      s.push(bx(0.02, h, Z1 - F - 0.1, [P.blue, P.rust, P.ochre][i], r.x1 - 0.07, h / 2, (F + Z1) / 2))
    }
    // glass front: head and sill rails, mullions, a door frame; the leaf stands ajar (glass: OfficeHall)
    s.push(bx(r.x1 - r.x0, 0.1, 0.1, P.steel, cx, h - 0.05, F))
    s.push(bx(r.x1 - r.x0, 0.06, 0.1, P.steel, cx, 0.03, F))
    for (let x = r.x0 + 1.0; x < r.x1 - 0.5; x += 1.0) if (Math.abs(x - r.door) > DOOR_W / 2 + 0.2) s.push(bx(0.05, h, 0.08, P.steel, x, h / 2, F))
    for (const sx of [-1, 1]) s.push(bx(0.07, 2.2, 0.12, P.greyDark, r.door + sx * (DOOR_W / 2 + 0.035), 1.1, F))
    s.push(bx(DOOR_W + 0.14, 0.07, 0.12, P.greyDark, r.door, 2.2, F))
    // the plate beside the door (its text is a Decal) and the little booking panel under it, dead
    s.push(bx(0.34, 0.5, 0.02, P.charcoal, r.door + DOOR_W / 2 + 0.33, 1.45, F - 0.06))
    // table: a long top on two slab legs, cable hatch in the middle, a speakerphone, what was left
    s.push(bx(3.0, 0.05, 1.3, '#d9c7a0', cx, 0.74, cz))
    s.push(bx(3.02, 0.052, 0.02, P.wood, cx, 0.74, cz + 0.65), bx(3.02, 0.052, 0.02, P.wood, cx, 0.74, cz - 0.65))
    for (const sx of [-1, 1]) s.push(bx(0.08, 0.71, 0.9, P.greyDark, cx + sx * 1.1, 0.355, cz))
    s.push(bx(0.4, 0.006, 0.16, P.charcoal, cx, 0.769, cz))
    s.push(cy(0.11, 0.04, P.charcoal, cx + 0.5, 0.79, cz + 0.05, 3))
    s.push(pipe([V(cx + 0.4, 0.775, cz + 0.02), V(cx + 0.25, 0.778, cz + 0.1), V(cx + 0.1, 0.775, cz + 0.02)], 0.006, P.charcoal, 8, 4))
    s.push(quad(2.9, 1.2, '#cdbd98', cx, 0.767, cz))
    s.push(quad(0.3, 0.21, '#e6d7b2', cx - 0.8 + i * 0.3, 0.7675, cz - 0.2, 0.3))
    if (i !== 1) s.push(cy(0.04, 0.09, [P.rust, P.teal, P.ochre][i], cx - 1.0, 0.81, cz + 0.3, 8))
    // chairs: most pushed in, one or two left where somebody stood up
    const seats = [[-0.9, -1.0, 0], [0, -1.05, 0], [0.9, -1.0, 0.1], [-0.9, 1.0, Math.PI], [0, 1.0, Math.PI - 0.1], [0.9, 1.05, Math.PI], [-1.95, 0, -Math.PI / 2], [1.95, 0, Math.PI / 2]]
    seats.forEach(([dx, dz, ry], k) => {
      const out = (k + i * 3) % 5 === 0
      chair(s, cx + dx * (out && Math.abs(dx) > 1.5 ? 1.25 : 1), cz + dz * (out ? 1.5 : 1), ry + (out ? 0.7 : 0), P.greyDark, i === 2 && k === 4)
    })
    // far wall: the screen, dead, on a pale panel; camera bar on top
    s.push(bx(2.3, 1.35, 0.05, P.charcoal, cx, 1.75, Z1 - 0.06))
    s.push(bx(2.2, 1.25, 0.01, P.black, cx, 1.75, Z1 - 0.09))
    s.push(bx(0.5, 0.06, 0.07, P.greyDark, cx, 2.48, Z1 - 0.08))
    // side wall: a whiteboard wiped a hundred times, the ghosts of boxes and arrows still in it
    const wx = r.x0 + 0.08
    s.push(bx(0.03, 1.25, 2.6, P.greyPale, wx, 1.6, cz))
    s.push(bx(0.02, 1.15, 2.5, '#eeeee8', wx + 0.012, 1.6, cz))
    s.push(bx(0.08, 0.03, 2.2, P.greyPale, wx + 0.06, 0.97, cz))
    for (const [dz, dy, lw, lh, c] of [[-0.8, 0.25, 0.5, 0.3, '#d3d9e6'], [0.1, 0.25, 0.5, 0.3, '#d3d9e6'], [-0.35, 0.25, 0.3, 0.02, '#d3d9e6'], [0.7, -0.2, 0.6, 0.02, '#e6d3d3'], [0.7, -0.3, 0.45, 0.02, '#e6d3d3'], [-0.6, -0.25, 0.7, 0.02, '#d5e3d5']]) {
      if (lh > 0.1) for (const e of [-1, 1]) s.push(bx(0.004, 0.012, lw, c, wx + 0.024, 1.6 + dy + e * lh / 2, cz + dz), bx(0.004, lh, 0.012, c, wx + 0.024, 1.6 + dy, cz + dz + e * lw / 2))
      else s.push(bx(0.004, lh, lw, c, wx + 0.024, 1.6 + dy, cz + dz))
    }
    s.push(bx(0.02, 0.02, 0.1, P.blue, wx + 0.07, 0.995, cz - 0.4), bx(0.03, 0.03, 0.12, P.greyDark, wx + 0.07, 1.0, cz + 0.5))
    // base boards
    s.push(bx(r.x1 - r.x0, 0.12, 0.05, P.greyDark, cx, 0.06, Z1 - 0.03))
  }
  for (const sx of [-1, 1]) s.push(bx(0.05, 0.12, Z1 - Z0, P.greyDark, sx * (X - 0.03), 0.06, zm))

  // in the corridor: the water cooler, a stack of the movers' totes and their flat dolly, a dead plant
  s.push(bx(0.34, 1.0, 0.34, P.paper, 4.2, 0.5, Z0 + 0.25))
  s.push(cy(0.14, 0.4, P.tealPale, 4.2, 1.2, Z0 + 0.25, 10))
  for (let i = 0; i < 3; i++) {
    s.push(bx(0.62, 0.3, 0.44, P.blue, -7.9, 0.16 + i * 0.33, 6.5, [0, 0.1 * i, 0]))
    s.push(bx(0.66, 0.035, 0.48, P.ochre, -7.9, 0.325 + i * 0.33, 6.5, [0, 0.1 * i, 0]))
  }
  s.push(bx(0.9, 0.04, 0.6, P.wood, -6.6, 0.15, 6.6, [0, 0.3, 0]))
  for (const [dx, dz] of [[-0.35, -0.22], [0.35, -0.22], [-0.35, 0.22], [0.35, 0.22]]) s.push(cy(0.05, 0.05, P.charcoal, -6.6 + dx, 0.06, 6.6 + dz, 6, 0.05, [0, 0, Math.PI / 2]))
  plant(s, 8.4, 6.6, { h: 1.3, r: 0.3, pot: P.rust, dry: true })
  leaves(s, 1.7, 7.0, 6, 2, 9)
}

const glassMat = new THREE.MeshStandardMaterial({ color: '#b9d2d0', transparent: true, opacity: 0.2, roughness: 0.15, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide })
const frostMat = new THREE.MeshStandardMaterial({ color: '#e9efec', transparent: true, opacity: 0.55, roughness: 0.9, depthWrite: false, side: THREE.DoubleSide })

export function OfficeHall() {
  const { d, h } = ROOMS.office
  const dim = useGame((st) => (st.time === 'night' ? 0.5 : 1))
  const F = MEETING.front
  return (
    <>
      <Decor build={buildHall} seed={24} />
      <pointLight position={[0, 2.7, d / 2 + OFFICE_HALL.depth / 2 + 0.5]} intensity={3.4 * dim} distance={16} decay={1.4} color="#c9d0d2" />
      <Decal art="sloganHarness" p={[6.6, 1.5, d / 2 + 0.105]} s={[0.95, 1.35]} rot={[0, 0, 0.012]} glow={0.18} />
      {MEETING.rooms.map((r, i) => {
        const a = r.door - DOOR_W / 2 - 0.07
        const b = r.door + DOOR_W / 2 + 0.07
        return (
          <group key={i}>
            {[[r.x0, a], [b, r.x1]].map(([xa, xb], k) => (
              <group key={k}>
                <mesh position={[(xa + xb) / 2, h / 2, F]} material={glassMat}>
                  <planeGeometry args={[xb - xa, h - 0.1]} />
                </mesh>
                <mesh position={[(xa + xb) / 2, 1.15, F + 0.004]} material={frostMat}>
                  <planeGeometry args={[xb - xa, 0.5]} />
                </mesh>
              </group>
            ))}
            {/* the glass leaf, left standing open into the room */}
            <group position={[a + 0.07, 0, F]} rotation={[0, -1.15 - i * 0.2, 0]}>
              <mesh position={[DOOR_W / 2, 1.1, 0]} material={glassMat}>
                <planeGeometry args={[DOOR_W, 2.15]} />
              </mesh>
              <mesh position={[DOOR_W - 0.08, 1.05, 0]}>
                <boxGeometry args={[0.03, 0.5, 0.05]} />
                <meshStandardMaterial color="#c9c5b8" roughness={0.4} metalness={0.6} />
              </mesh>
            </group>
            <Decal art={'roomPlate' + (i + 1)} p={[r.door + DOOR_W / 2 + 0.33, 1.45, F - 0.072]} s={[0.32, 0.48]} rot={[0, Math.PI, 0]} glow={0.2} />
          </group>
        )
      })}
    </>
  )
}

// ---- The Martian (ch3 3-1): a paperback beside the broken keyboard on Dimitri's desk, spine uncreased,
// bookmark near the front. It stays there the whole game (script 0af6c35: never taken to the RV).
const bookMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })
export const MARTIAN = { desk: [2.25, 0.766, 2.5, 0.28] }
export function MartianBook() {
  const shut = useMemo(() => fuse([bx(0.108, 0.02, 0.174, '#efe6d0', 0, 0.011, 0), bx(0.112, 0.003, 0.178, '#c2552d', 0, 0.0225, 0), bx(0.112, 0.003, 0.178, '#c2552d', 0, 0.0015, 0), bx(0.004, 0.024, 0.178, '#c2552d', -0.056, 0.012, 0), bx(0.012, 0.001, 0.05, '#3f6f73', 0.02, 0.019, -0.1)], { jitter: 0.004, seed: 3 }), [])
  const [x, y, z, yaw] = MARTIAN.desk
  return (
    <group position={[x, y, z]} rotation={[0, yaw, 0]}>
      <mesh geometry={shut} material={bookMat} castShadow />
      <Decal art="martianCover" p={[0, 0.0245, 0]} s={[0.11, 0.176]} rot={[-Math.PI / 2, 0, 0]} glow={0.14} />
    </group>
  )
}
