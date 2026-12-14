// B23's two floors (user 12-13): the ground-floor lobby (ROOMS.b23f1) and the 2F office share one
// footprint; the east-wall stair joins them as a ramp, the slide drops from 2F to the lobby.
// Office-local numbers come from layout.js B23_F1 / B23_SLIDE (visuals thread).
import { B23_F1, B23_SLIDE, ROOMS } from '../world/layout.js'

const R = ROOMS.office
const S = B23_F1.stair
export const B23_FLOORS = { office: true, b23f1: true }

// on the flight itself (world x/z)
export const inStair = (x, z) => {
  const lx = x - R.x
  const lz = z - R.z
  return lx > S.x0 - 0.02 && lx < S.x1 + 0.02 && lz > S.foot[2] && lz < S.top[2]
}
// floor height on the flight: 0 at the top (2F), B23_F1.y at the foot
export const stairY = (z) => {
  const t = (S.top[2] - (z - R.z)) / (S.top[2] - S.foot[2])
  return Math.max(0, Math.min(1, t)) * B23_F1.y
}
// inside the flight only its own width is walkable (the rails)
export const stairBlocked = (x) => {
  const lx = x - R.x
  return lx < S.x0 + 0.2 || lx > S.x1 - 0.2
}
// which floor a height on the flight belongs to (the 2F slab starts where the head room does)
export const floorAt = (y) => (y > B23_F1.y / 2 ? 'office' : 'b23f1')

// where to aim the compass between the two floors (world x/z)
export const STAIR_TOP = { x: R.x + S.top[0], z: R.z + S.top[2] + 0.5 }
export const STAIR_FOOT = { x: R.x + S.foot[0], z: R.z + S.foot[2] - 0.5 }

// the slide ride as a keyed camera path [[t, x, y, z, lx, ly, lz]] in world space: about 4 s, slow at
// the top, fastest in the turns, easing onto the mat. Sitting eye 0.8 m over the trough.
export function slidePath(T = 4.2) {
  const P = B23_SLIDE.path.map(([x, y, z]) => [R.x + x, y + 0.8, R.z + z])
  const d = [0]
  for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]))
  const L = d[d.length - 1]
  const look = (i) => {
    const j = Math.min(P.length - 1, i + 4)
    if (j > i) return [P[j][0], P[j][1] - 0.35, P[j][2]]
    return [P[i][0] + 2, P[i][1] - 0.3, P[i][2]] // the run-out looks on east, along the mat
  }
  return P.map((p, i) => {
    const u = d[i] / L
    const t = T * (0.55 * Math.sqrt(u) + 0.45 * u) + 0.25
    return [+t.toFixed(3), ...p, ...look(i)]
  })
}
export const SLIDE_LAND = { x: R.x + B23_SLIDE.land[0], z: R.z + B23_SLIDE.land[1], yaw: B23_SLIDE.yaw }
