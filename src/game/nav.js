// Compass steering: when a building stands between the player and the target, point at
// the corner to walk around instead of straight through the wall (blind playtest 12-06).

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
