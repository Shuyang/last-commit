// Compass steering: when a building stands between the player and the target, point at
// the corner to walk around instead of straight through the wall (blind playtest 12-06).
import { BUILDINGS as B, DINO, RV } from '../world/layout.js'

// the RV counts too (EN blind run: the RV mark pointed through its body from the west side)
// and the dino pedestal (EN blind run ch2: the mark led up onto the pedestal)
const BUILDINGS = [...B, { id: 'RV', x: RV.x, z: RV.z, w: 2.6, d: 8.2, pad: 2 }, { id: 'DINO', x: DINO.x, z: DINO.z, w: 6.8, d: 2.8, pad: 1.6 }]

const PAD = 3 // metres of clearance around a footprint

function rect(b, pad = 0) {
  return { x0: b.x - b.w / 2 - pad, x1: b.x + b.w / 2 + pad, z0: b.z - b.d / 2 - pad, z1: b.z + b.d / 2 + pad }
}

// does the segment a→b cross rectangle r? (Liang–Barsky clip)
function hits(ax, az, bx, bz, r) {
  let t0 = 0
  let t1 = 1
  const dx = bx - ax
  const dz = bz - az
  for (const [p, q] of [[-dx, ax - r.x0], [dx, r.x1 - ax], [-dz, az - r.z0], [dz, r.z1 - az]]) {
    if (p === 0) {
      if (q < 0) return false
    } else {
      const t = q / p
      if (p < 0) t0 = Math.max(t0, t)
      else t1 = Math.min(t1, t)
      if (t0 > t1) return false
    }
  }
  return true
}

export function steer(px, pz, tx, tz) {
  // the first footprint (by distance) the straight line goes through
  let block = null
  let bd = Infinity
  for (const b of BUILDINGS) {
    const r = rect(b)
    const m = b.pad ? 0.1 : 0.5 // small props: the targets sit right at their sides
    const core = rect(b, m)
    if (px > core.x0 && px < core.x1 && pz > core.z0 && pz < core.z1) continue // inside it: no help
    const atIt = tx > r.x0 - 1 && tx < r.x1 + 1 && tz > r.z0 - 1 && tz < r.z1 + 1
    const insideT = tx > core.x0 && tx < core.x1 && tz > core.z0 && tz < core.z1
    // a target at this building's wall still needs the way round when the line cuts through
    // the building itself (playtest: "B23 北侧" pointed straight through B23 from the dino)
    if (atIt && (insideT || !hits(px, pz, tx, tz, rect(b, -m)))) continue
    if (!atIt && !hits(px, pz, tx, tz, r)) continue
    const d = Math.hypot(b.x - px, b.z - pz)
    if (d < bd) { bd = d; block = b }
  }
  if (!block) return { x: tx, z: tz }
  const r = rect(block, block.pad ?? PAD)
  const inner = rect(block, block.pad ? 0.1 : 0.5)
  let best = null
  let cost = Infinity
  for (const [cx, cz] of [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]]) {
    if (hits(px, pz, cx, cz, inner)) continue // that corner is behind the building too
    let c = Math.hypot(cx - px, cz - pz) + Math.hypot(tx - cx, tz - cz)
    if (hits(cx, cz, tx, tz, inner)) c += 40 // from there it's still through the building
    // stick with the corner chosen last time unless another is clearly shorter
    // (playtest: the marker flipped back and forth between two corners)
    const same = last && last.b === block.id && last.tx === tx && last.tz === tz && last.x === cx && last.z === cz
    if (same) c -= 8
    if (c < cost) { cost = c; best = { x: cx, z: cz } }
  }
  if (!best) return { x: tx, z: tz }
  last = { b: block.id, tx, tz, x: best.x, z: best.z }
  return best
}

let last = null

// Line of sight for E prompts: does a wall/collider box ({minX,maxX,minZ,maxZ}) stand between
// the eye and the thing? Boxes the thing itself sits in (its own furniture) don't count.
export function sightBlocked(ax, az, bx, bz, boxes) {
  const len = Math.hypot(bx - ax, bz - az)
  if (len < 0.4) return false
  const k = (len - 0.35) / len // stop just short of the thing
  const ex = ax + (bx - ax) * k
  const ez = az + (bz - az) * k
  for (const c of boxes) {
    if (bx > c.minX - 0.3 && bx < c.maxX + 0.3 && bz > c.minZ - 0.3 && bz < c.maxZ + 0.3) continue
    if (hits(ax, az, ex, ez, { x0: c.minX, x1: c.maxX, z0: c.minZ, z1: c.maxZ })) return true
  }
  return false
}
