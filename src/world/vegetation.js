import { atriumOf, BUILDINGS, insideAnyBuilding, inVista, onPath, onRoad, PLAZA_SCREEN_BOX, WORLD_HALF } from './layout.js'
import { mulberry32 } from './random.js'
import { groundAt as heightAt, PIT } from './terrain.js'

// Canary Island pine with a growth stage and a lean, so the forest varies:
// young = dense cone, mature = clear trunk + tiers, old = tall, umbrella crown,
// dead = grey snag with a few bare branches.
function pine(rnd, x, z, edge) {
  const r = rnd()
  const age = r < 0.22 ? 'young' : r < 0.7 ? 'mature' : r < 0.94 ? 'old' : 'dead'
  const leaning = rnd() < 0.25
  const la = rnd() * Math.PI * 2
  const lean = leaning ? 0.05 + rnd() * 0.12 : rnd() * 0.03
  return {
    x, z, kind: 'pine', age, hue: rnd(),
    s: 0.85 + rnd() * 0.35 + edge * 0.15,
    lx: Math.cos(la) * lean, lz: Math.sin(la) * lean,
  }
}

// Trees typical of a Bay Area tech campus, plus a handful of Canary Island pines.
// Groves of coast redwoods, coast live oaks in the open meadow, London planes
// lining the walks, Chinese pistache near the plaza, olives by the buildings.
function tree(rnd, kind, x, z, s = 1) {
  const la = rnd() * Math.PI * 2
  const lean = rnd() < 0.2 ? 0.04 + rnd() * 0.08 : rnd() * 0.025
  return { x, z, kind, hue: rnd(), s: s * (0.85 + rnd() * 0.35), lx: Math.cos(la) * lean, lz: Math.sin(la) * lean }
}

const GROVES = [[-48, -40], [52, -46], [-50, 30], [46, 50], [10, -62], [-14, 58]]

export const TREES = (() => {
  const rnd = mulberry32(2024)
  const out = []
  const free = (x, z, pad = 2.5) =>
    Math.abs(x) < WORLD_HALF - 2 && Math.abs(z) < WORLD_HALF - 2 &&
    !insideAnyBuilding(x, z, pad) && !onPath(x, z) && !onRoad(x, z, 3.5) &&
    Math.hypot(x - 22, z + 29.5) > 6 && Math.hypot(x + 45, z - 26) > 7 && Math.hypot(x, z - 34) > 6 && Math.hypot(x, z - 50) > 8 &&
    out.every((t) => Math.hypot(t.x - x, t.z - z) > 2.2)

  // the crape myrtle growing in the fountain ("don't cut it down")
  out.push({ x: 0, z: 0, s: 1.05, kind: 'myrtle', hue: 0.05, lx: 0, lz: 0 })
  // saplings that seeded themselves through cracks in the paving
  for (const [x, z, k] of [[7, 3, 'oak'], [-8, -3, 'pistache'], [2.0, 25, 'olive'], [-1.2, -27, 'oak'], [6.5, -8, 'pistache']]) {
    out.push(tree(rnd, k, x, z, 0.5))
  }
  // redwood groves
  for (const [gx, gz] of GROVES) {
    for (let i = 0; i < 14; i++) {
      const a = rnd() * Math.PI * 2
      const r = Math.sqrt(rnd()) * 9
      const x = gx + Math.cos(a) * r
      const z = gz + Math.sin(a) * r
      if (free(x, z)) out.push(tree(rnd, 'redwood', x, z))
    }
  }
  // London planes lining the south walk and the north walk
  for (const z of [18, 30]) {
    for (const x of [-6, 6]) if (free(x, z, 1)) out.push(tree(rnd, 'plane', x + (rnd() - 0.5) * 0.4, z))
  }
  for (const z of [-20, -29]) {
    for (const x of [-6, 6]) if (free(x, z, 1)) out.push(tree(rnd, 'plane', x, z))
  }
  // Chinese pistache ringing the plaza
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3
    const x = Math.cos(a) * 14.5
    const z = Math.sin(a) * 14.5
    if (free(x, z, 1.5)) out.push(tree(rnd, 'pistache', x, z))
  }
  // olives tucked against the buildings
  for (let i = 0; i < 40 && out.filter((t) => t.kind === 'olive').length < 14; i++) {
    const x = (rnd() * 2 - 1) * 40
    const z = (rnd() * 2 - 1) * 40
    if (free(x, z, 2) && insideAnyBuilding(x, z, 6)) out.push(tree(rnd, 'olive', x, z))
  }
  // a dozen Canary Island pines line the south walk, survivors of an older planting.
  // PINE_CARVED is the one with "KENJI + JULIAN / THE 502s · 2019" on it (chapter 5).
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1
    const z = 17 + Math.floor(i / 2) * 5.6 + rnd() * 1.2
    const x = side * (4.6 + rnd() * 1.4)
    out.push({ ...pine(rnd, x, z, 0.5), age: i === 7 ? 'old' : rnd() < 0.8 ? 'mature' : 'old' })
  }
  // coast live oaks scattered across the meadow, denser towards the edges
  let tries = 0
  while (out.length < 200 && tries < 8000) {
    tries++
    const x = (rnd() * 2 - 1) * (WORLD_HALF - 3)
    const z = (rnd() * 2 - 1) * (WORLD_HALF - 3)
    const edge = Math.max(Math.abs(x), Math.abs(z)) / WORLD_HALF
    if (rnd() > 0.12 + edge * edge) continue
    if (free(x, z, 3.5)) out.push(tree(rnd, 'oak', x, z))
  }
  // keep the approach to every entrance clear, so the doors and signs read from the plaza
  const aprons = BUILDINGS.map(atriumOf).filter(Boolean).map((a) => ({
    x: a.x + a.nx * (a.w / 2 + 4.5), z: a.z + a.nz * (a.d / 2 + 4.5), hw: a.nx ? 4.5 : 4.2, hd: a.nx ? 4.2 : 4.5,
  }))
  const S = PLAZA_SCREEN_BOX
  const kept = out.filter((t) => t.kind === 'myrtle' || !inVista(t.x, t.z) && !(t.x > S.minX - 2.5 && t.x < S.maxX + 2.5 && t.z > S.minZ - 2.5 && t.z < S.maxZ + 2.5) && !aprons.some((a) => Math.abs(t.x - a.x) < a.hw && Math.abs(t.z - a.z) < a.hd))
  for (const t of kept) t.y = heightAt(t.x, t.z)
  return kept
})()

// Woods outside the walkable area: silhouettes only, no colliders.
export const FAR_TREES = (() => {
  const rnd = mulberry32(808)
  const out = []
  for (let i = 0; i < 380; i++) {
    const a = rnd() * Math.PI * 2
    const r = WORLD_HALF + 2 + rnd() * 30
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    const t = tree(rnd, rnd() < 0.2 ? 'redwood' : 'oak', x, z, 1.1)
    if (!onRoad(x, z, 5) && !inVista(x, z)) out.push(t) // keep the shuttle road clear
  }
  for (const t of out) t.y = heightAt(t.x, t.z)
  return out
})()

// Scatter helper: fills the campus avoiding buildings, thinner on paths.
export const PINE_CARVED = TREES.find((t) => t.kind === 'pine' && t.age === 'old' && t.x > 0)

export function scatter(count, seed, { pathKeep = 0.12, radius = WORLD_HALF } = {}) {
  const rnd = mulberry32(seed)
  const out = []
  let tries = 0
  while (out.length < count && tries < count * 5) {
    tries++
    const x = (rnd() * 2 - 1) * radius
    const z = (rnd() * 2 - 1) * radius
    if (insideAnyBuilding(x, z, 0.15)) continue
    if (Math.abs(Math.abs(x) - 4.75) < 0.8 && z > PLAZA_SCREEN_BOX.minZ - 0.1 && z < PLAZA_SCREEN_BOX.maxZ + 0.1) continue // the Geek Square screen
    if (x > PIT.x0 - 0.6 && x < PIT.x1 + 0.3 && z > PIT.z0 - 0.3 && z < PIT.z1 + 0.1) continue // the B23 stairwell
    const path = onPath(x, z)
    if (path && rnd() > pathKeep) continue
    out.push({ x, z, s: rnd(), r: rnd() * Math.PI * 2, h: rnd(), k: rnd(), path })
  }
  for (const t of out) t.y = heightAt(t.x, t.z)
  return out
}
