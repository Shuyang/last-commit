// Campus layout: one place for building footprints, props and colliders.
// Units are metres. Player starts south of the plaza, looking north (-z).

export const FLOOR_H = 3.3

// Ch2 2-2b, the door of Fe's Kitchen (B22's entrance, on its west face at x = 7, looking -x).
// World positions for the scene (FeKitchenFable.jsx builds it) and for the game's interactables.
export const FE_KITCHEN = {
  table: [5.0, 1.2, -20.3], // the patio table: six meal boxes under a rock (lid text art 'feMealLid')
  crates: [], // the four upturned milk crates are gone (Shuyang 12-14: they read as odd boxes on the ground)
  door: [6.75, 1.3, -14.0], // the locked glass doors
  card: [8.45, 0.84, -14.75], // the RESERVED card on the window table, seen through the glass (art 'feReserved')
  photo: [8.17, 0.96, -14.43], // the print leaning on a glass beside the card, back to the window (art 'fePhotoBack': D sits here. no excuses. —Asha)
  board: [6.8, 1.5, -17.05], // the notice case with the pet board (art 'fePetBoard' = cards only, 'fePetBoardFull' = with photos; prints 'fePetAdobo' 'fePetLatency' 'fePetPanic' 'fePetEcho' 'fePetMop' 'fePetDimitri' lie in the case until flags.petPin_<key>; flags.petVote = d|adobo|latency|panic|echo|mop|dimitri)
  sign: [6.8, 1.75, -10.95], // the Fe's Kitchen sign by the door
  reader: [6.78, 1.15, -16.3], // the dark card reader
}

export const BUILDINGS = [
  { id: 'B21', x: -24, z: -8, w: 16, d: 28, floors: 3, label: 'B21' },
  { id: 'B22', x: 22, z: -14, w: 22, d: 16, floors: 4, label: 'B22' },
  { id: 'B23', x: 0, z: -42, w: 38, d: 14, floors: 3, label: 'B23', roof: 'shed' },
  { id: 'B24', x: 27, z: 18, w: 14, d: 12, floors: 2, label: 'B24', ruined: true },
  { id: 'B25', x: -26, z: 24, w: 12, d: 14, floors: 2, label: 'B25', roof: 'shed' },
]

// Concrete paths (flat slabs on the ground).
export const PATHS = [
  { x: 0, z: 0, w: 22, d: 22 }, // central plaza
  { x: 0, z: 31, w: 5, d: 42 }, // south walk from the gate (z 52) to the plaza
  { x: 0, z: -21.5, w: 16.5, d: 21 }, // the north half of Geek Square, up to B23 and the big screen (was a 5 m walk; Shuyang 12-09: one open square)
  { x: -14, z: -2, w: 8, d: 4 }, // to B21
  { x: 14, z: -6, w: 8, d: 4 }, // to B22
  { x: 16, z: 12, w: 4, d: 10 }, // to B24
  { x: 9, z: -28, w: 13, d: 3 }, // to the dinosaur courtyard
  { x: 22, z: -29.5, w: 14, d: 9 }, // courtyard between B22 and B23
  { x: -42, z: 24, w: 14, d: 22 }, // old parking lot west of B25
  { x: -35, z: 12, w: 4, d: 5 }, // lot entrance
]

// The dinosaur skeleton "老丹" stands in the courtyard between B22 and B23.
export const DINO = { x: 22, z: -29.5 }
// Yao Xu's home for the summer: an old RV trailer parked at the edge of the lot.
export const RV = { x: -45, z: 26, rot: 0.08 }

export const PLAZA_RADIUS = 11
export const WORLD_HALF = 70

// Ian's note, left on the service-window ledge of the guard booth at the south gate.
export const NOTE = {
  position: [3.12, 1.09, 50.85],
  rotationY: 0.25,
}

// Things the player can look at and press E on.
export const INTERACTABLES = [
  { id: 'note', position: NOTE.position, range: 2.2, prompt: '阅读便签' },
  { id: 'plaque', position: [DINO.x - 3.6, 0.9, DINO.z], range: 2.4, prompt: '看铭牌' },
  { id: 'signatures', position: [DINO.x + 3.3, 0.8, DINO.z], range: 2.6, prompt: '看底座背面' },
  { id: 'sign', position: [0, 1.1, 14.5], range: 3.2, prompt: '看立牌' },
  { id: 'o', position: [2.4, 0.2, 16.2], range: 2.2, prompt: '看地上的字母' },
  { id: 'rv', position: [RV.x + 1.4, 1.3, RV.z + 0.8], range: 2.6, prompt: '看 RV' },
]

export const BENCHES = [
  { x: -5.5, z: 5, r: 0.4 },
  { x: 5.5, z: 5, r: -0.4 },
  { x: -6, z: -6, r: Math.PI - 0.3 },
]

export const LAMPS = [
  { x: -3, z: 14, tilt: 0 },
  { x: 3, z: 22, tilt: 0.25 },
  { x: -3, z: 30, tilt: 0 },
  { x: 9, z: 9, tilt: 0 },
  { x: -9, z: -9, tilt: -0.5 },
  { x: 9, z: -9, tilt: 0 },
  { x: -3, z: -22, tilt: 0.12 },
  { x: 12, z: -3.6, tilt: 0 }, // B22 path, the first one
  { x: 17, z: -3.6, tilt: 0.05 }, // B22 path, the AP that chapter 2 fixes
  { x: -3, z: 40, tilt: 0.08 },
  { x: 3, z: 46, tilt: 0 },
]

// The south gate where the shuttle drops Yao Xu off (and where chapter 6 can end).
export const GATE = { x: 0, z: 50 }

// Wi-Fi access points live on lamp posts. state comes from the store (aps[id]).
export const APS = [
  { id: 'plaza1', x: -9, z: -9, range: 26 },
  { id: 'plaza2', x: 9, z: 9, range: 26 },
  { id: 'south', x: -3, z: 14, range: 22 },
  { id: 'lot', x: -34, z: 12, range: 21 }, // weak one at the lot entrance; the RV gets ~2 bars
  { id: 'b22', x: 17, z: -3.6, range: 30 }, // dead until chapter 2
  { id: 'north', x: -3, z: -22, range: 24 },
  { id: 'b23', x: 0, z: -34, range: 26 }, // B23 front, from chapter 4 (the ircd box powers it)
]
// The RV's only AP. It never goes yellow (a yellow AP reaches 55%, and 'lot' then misses the RV by 6 m):
// every RV scene, smoke included, needs signal (user 12-11). tools/playtest/rvsignal.mjs checks it.
export const RV_AP = 'lot'
export const DEFAULT_APS = { plaza1: 'on', plaza2: 'on', south: 'on', lot: 'on', b22: 'off', north: 'off', b23: 'off' }

// Interiors are separate little rooms placed far outside the campus.
// `outside` is where the room is on campus (for Wi-Fi), `exit` where you step out.
export const ROOMS = {
  rv: { x: 300, z: 0, w: 2.2, d: 7.4, h: 2.3, outside: [-45, 26], exit: [-42.9, 26.6, -90] },
  lobby: { x: 300, z: 60, w: 16, d: 12, h: 6, outside: [-24, -8], exit: [-10.8, -8, -90] },
  basement: { x: 300, z: 120, w: 14, d: 10, h: 3.2, outside: [0, -42], exit: [0, -29.6, 180] },
  // south: the floor runs on this far beyond the team's back wall (z = d / 2), the hall of cleared desks
  office: { x: 300, z: 180, w: 18, d: 12, h: 3.2, south: 10, outside: [0, -42], exit: [0, -29.6, 180] },
  // B23 ground floor: the lobby right under the 2F office, same footprint, its floor B23_F1.y below the
  // office floor (the stair and the slide join the two; Rooms.jsx B23Lobby, B23LobbyFable.jsx)
  b23f1: { x: 300, z: 180, w: 18, d: 12, h: 3.2, y: -3.4, outside: [0, -34], exit: [0, -29.6, 180] },
}

// How the two B23 floors join, in office-local x/z with y measured from the 2F floor (0 = 2F, -3.4 = lobby).
// stair: a straight flight along the east wall, walk it as a ramp between `top` and `foot`.
// slide: the centre line of the open steel slide, top to bottom (B23_SLIDE.path, built below).
export const B23_F1 = {
  y: -3.4,
  front: 3.6, // the glass front is on this z line: the lobby is the room north of it, not the whole footprint
  door: [0, 3.2], // just inside the front door, looking north (-z) as you come in
  stair: { x0: 8.05, x1: 8.95, top: [8.5, 0, 3.5], foot: [8.5, -3.4, -1.72], steps: 18 },
  well: { x0: -8.97, x1: -6.0, z0: -5.7, z1: -2.7 }, // the opening in the 2F floor the slide drops through
  // The lobby is built in its own frame (lobby-local: +z = the real south, the glass front at z = front),
  // the office above in a frame turned half round (office -z = the real south: OfficeLightFable). User 12-20
  // ("楼梯的方向是反的"): the lobby is drawn turned half round under the office, and moved so its glass
  // front stands right under the office's window wall. office = (-x, flip - z), the same both ways.
  // stair and well above are office-local; B23_F1L has them lobby-local.
  flip: -2.4,
}
export const f1Office = (x, z) => [-x, B23_F1.flip - z]
const flipBox = ({ x0, x1, z0, z1 }) => ({ x0: -x1, x1: -x0, z0: B23_F1.flip - z1, z1: B23_F1.flip - z0 })
export const B23_F1L = {
  well: flipBox(B23_F1.well),
  // the flight runs north from its foot near the glass to the top against the back wall
  stair: { x0: -B23_F1.stair.x1, x1: -B23_F1.stair.x0, top: B23_F1.flip - B23_F1.stair.top[2], foot: B23_F1.flip - B23_F1.stair.foot[2] },
  flipBox,
}
// B23 2F desks (12-14, Shuyang: the team's six desks stand butted together in one block, a second block of
// cleared desks beside it). The room was first built with the team at x -5 / 0 / 5; the block is now
// x 0.6 / 2.8 / 5 (rows z -2 and 2.2 as before). deskShift(x, z) = how far a thing that stood at an OLD
// spot on or by one of those desks moved in x. OFFICE_DESKS = desk centres now; OFFICE_EMPTY = the cleared block.
// 12-14 later (Shuyang): the team sits on the inner side by the slide, the cleared block east of it.
// From the ORIGINAL spots (desk columns at x -5 / 0 / 5): -0.6, -3.4, -6.2.
export const deskShift = (x, z) => (z < -2.75 || z > 3.75 ? 0 : x > -6.35 && x < -3.65 ? -0.6 : x > -1.35 && x < 1.35 ? -3.4 : x > 3.65 && x < 6.35 ? -6.2 : 0)
// what stood against the old back wall (z 5.2..6: bookcases, cartons, bin) now stands against the meeting rooms' glass
export const OFFICE_BACK = 2.25
export const OFFICE_DESKS = [[-5.6, -2], [-3.4, -2], [-1.2, -2], [-5.6, 2.2], [-3.4, 2.2], [-1.2, 2.2]]
export const OFFICE_EMPTY = [[2.0, -2], [4.2, -2], [2.0, 2.2], [4.2, 2.2]]
// the opening in the office's back wall into the hall of cleared desks (OfficeHallFable.jsx), office-local
export const OFFICE_HALL = { x0: 0.5, x1: 2.9, h: 2.25, depth: 10 }
export const B23_SLIDE = (() => {
  const C = [-7.5, -4.2]
  const R = 1.05
  const yTop = 0.12 // the seat of the trough where you sit down, a step above the 2F carpet
  const yEnd = -3.4 + 0.34 // the lip at the bottom, knee height over the lobby floor
  const path = []
  // a short level entry from the gate at the well's south edge, heading north along the west wall
  path.push([C[0] - R, yTop, -2.62], [C[0] - R, yTop - 0.02, -3.4])
  // one and a quarter turns clockwise seen from above (west → north → east → south → west → north)
  const N = 40
  const a0 = Math.PI
  const sweep = Math.PI * 2.5
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const a = a0 + t * sweep
    const k = t * t * (3 - 2 * t) * 0.25 + t * 0.75 // eases in at the top and out at the bottom
    path.push([C[0] + Math.cos(a) * R, yTop - 0.06 + (yEnd + 0.06 - yTop + 0.06) * k - 0.06 * k, C[1] + Math.sin(a) * R].map((v) => +v.toFixed(3)))
  }
  // run-out along the north wall, flattening onto the mat
  path.push([C[0] + 0.7, yEnd - 0.03, C[1] - R], [C[0] + 1.5, yEnd - 0.04, C[1] - R])
  return { centre: C, radius: R, path, mat: [C[0] + 2.55, C[1] - R], land: [C[0] + 2.4, C[1] - R + 0.1], yaw: 270 }
})()

// Axis-aligned boxes the player cannot walk into: { minX, maxX, minZ, maxZ }.
export function buildColliders(trees) {
  const c = []
  // a little off the walls: the vines and trims stand out from them (EN run 12-14: the camera went into
  // the leaves on B21 / B22)
  const WALL = 0.25
  for (const b of footprints()) {
    const W = WALL + (b.id === 'B25' ? 0.4 : 0) // B25's shed walls stand out past its footprint (EN re-check 12-15)
    c.push({ minX: b.x - b.w / 2 - W, maxX: b.x + b.w / 2 + W, minZ: b.z - b.d / 2 - W, maxZ: b.z + b.d / 2 + W })
  }
  for (const t of trees) {
    // trunks are thicker than they look from a distance (redwoods flare at the base)
    const r = (t.kind === 'redwood' ? 1.35 : t.kind === 'pine' ? 0.45 : 0.55) * t.s
    c.push({ minX: t.x - r, maxX: t.x + r, minZ: t.z - r, maxZ: t.z + r })
  }
  for (const b of BENCHES) {
    c.push({ minX: b.x - 1, maxX: b.x + 1, minZ: b.z - 0.5, maxZ: b.z + 0.5, hop: true })
  }
  for (const [x, z] of [[8, 22], [-9, 18], [9, 29]]) {
    c.push({ minX: x - 1, maxX: x + 1, minZ: z - 1, maxZ: z + 1, hop: true })
  }
  // Dinosaur plinth and the RV
  c.push({ minX: DINO.x - 3.4, maxX: DINO.x + 3.4, minZ: DINO.z - 1.4, maxZ: DINO.z + 1.4 })
  c.push({ minX: RV.x - 1.4, maxX: RV.x + 1.4, minZ: RV.z - 5.2, maxZ: RV.z + 4.4 })
  // Sign monolith
  c.push({ minX: -3.2, maxX: 3.2, minZ: 13.4, maxZ: 14.6 })
  // Broken fountain in the middle of the plaza
  c.push({ minX: -2.6, maxX: 2.6, minZ: -2.6, maxZ: 2.6 })
  // B23 basement stairwell (terrain.js PIT): wall on the building side, rail on the lawn side, closed south end
  c.push({ minX: 18.9, maxX: 19.45, minZ: -47.4, maxZ: -42.5 })
  c.push({ minX: 21.05, maxX: 21.25, minZ: -47.4, maxZ: -42.5 })
  c.push({ minX: 18.9, maxX: 21.25, minZ: -47.4, maxZ: -47.2 })
  // historic-site sign inside the south gate (HistoricSignFable.jsx)
  c.push({ minX: 3.1, maxX: 6.1, minZ: 45.7, maxZ: 46.9 })
  // The Geek Square screen (PlazaScreenFable.jsx): one block per leg, the walk runs between them
  for (const sx of [-1, 1]) c.push({ minX: sx * 4.75 - 0.66, maxX: sx * 4.75 + 0.66, minZ: PLAZA_SCREEN_BOX.minZ, maxZ: PLAZA_SCREEN_BOX.maxZ })
  // Smaller props (Shuyang 12-08: "栏杆这些直接穿过去"). These are thin: they block walking
  // but never hide an E prompt (Player leaves `thin` ones out of the line-of-sight test).
  // hop: low enough to jump over (Space; playtester 12-08 wanted fences jumpable). Posts, signs,
  // the booth and everything big stay solid.
  for (const p of propColliders()) c.push(p)
  return c
}

// A capsule on the ground: the segment a-b, r thick. Lines of fence, benches turned at an angle.
const seg = (ax, az, bx, bz, r) => ({ ax, az, bx, bz, r, thin: true })
const post = (x, z, r) => seg(x, z, x, z, r)
const hop = (c) => ({ ...c, hop: true })
// a line of length len through (x, z), turned by yaw like a three.js group rotation [0, yaw, 0]
const bar = (x, z, yaw, len, r) => {
  const dx = (Math.cos(yaw) * len) / 2
  const dz = (-Math.sin(yaw) * len) / 2
  return seg(x - dx, z - dz, x + dx, z + dz, r)
}

function propColliders() {
  const c = []
  // lamp posts and the two bare AP poles (a tilted lamp still stands on its base)
  for (const l of LAMPS) c.push(post(l.x, l.z, 0.1))
  for (const ap of APS) if (!LAMPS.some((l) => Math.hypot(l.x - ap.x, l.z - ap.z) < 0.5)) c.push(post(ap.x, ap.z, 0.08))
  // bins (Props.jsx Bin); the tipped one lies on its side
  c.push(hop(post(-2.8, 10, 0.3)), hop(post(2.8, -10, 0.45)), hop(post(-12, -1.2, 0.3)))
  // bike racks with their bikes (BikesFable.jsx, rack along local x)
  c.push(hop(bar(-15, 9, 0.2, 3.2, 0.35)), hop(bar(12.8, -1.4, Math.PI / 2, 3.2, 0.35)))
  // benches that aren't in BENCHES: north of B23 (StoryProps NorthBench) and on the walk to B22 (NameSpots2)
  c.push(hop(bar(9.5, -52, Math.PI, 1.9, 0.3)), hop(bar(15.4, -3.35, Math.PI, 1.9, 0.3)))
  // the patio set by the B22 entrance (StreetPropsFable PatioSet at (5.0, -20.3), yaw 1.0): the table,
  // the two chairs can be hopped; the fallen parasol cannot
  c.push(hop(post(5.0, -20.3, 0.5)), hop(post(4.83, -19.34, 0.3)), hop(post(4.14, -20.62, 0.3)))
  c.push(post(5.43, -21.62, 0.95)) // the collapsed parasol, a low tent north-east of the table
  // the four upturned milk crates round that table (FeKitchenFable, ch2 2-2b)
  for (const [x, z] of FE_KITCHEN.crates) c.push(hop(post(x, z, 0.24)))
  // chain-link fences (Props.jsx Fence): only the panels still standing (3 m each)
  for (const [x0, z0, x1, z1, up] of [[-40, 40, -10, 46, 5], [38, -30, 44, 10, 9]]) {
    const len = Math.hypot(x1 - x0, z1 - z0)
    const k = Math.min(1, (up * 3) / len)
    c.push(hop(seg(x0, z0, x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, 0.08)))
  }
  // south gate (StoryProps Gate): railings either side of the turnstiles, the turnstiles, the guard booth
  for (const sx of [-1, 1]) c.push(hop(seg(GATE.x + sx * 2.5, GATE.z, GATE.x + sx * 15.5, GATE.z, 0.06)))
  for (const tx of [-1.6, 0, 1.6]) c.push(hop(seg(GATE.x + tx, GATE.z - 0.35, GATE.x + tx, GATE.z + 0.35, 0.1))) // slim, so the lanes between stay easy to walk
  c.push({ minX: GATE.x + 3.3, maxX: GATE.x + 5.5, minZ: GATE.z - 0.5, maxZ: GATE.z + 1.7 })
  // footbridge columns, and the stair off the east bridge (chained off: nobody walks through or up it)
  BRIDGES.forEach((br, i) => {
    const zc = (br.z0 + br.z1) / 2 + BRIDGE_BENT[i]
    for (const sx of [-1, 1]) c.push(seg(br.x + sx * 1.39, zc, br.x + sx * 1.39, zc, 0.3))
  })
  {
    const br = BRIDGES[1], z = (br.z0 + br.z1) / 2 + BRIDGE_STAIR.z
    c.push({ minX: br.x - 1.5 - BRIDGE_STAIR.run, maxX: br.x - 1.5, minZ: z - 0.65, maxZ: z + 0.65 })
  }
  // white monument signs beside each entrance (BuildingsFable Entrance: local (side * 4.7, 3.4) from the atrium front)
  for (const b of BUILDINGS) {
    const a = atriumOf(b)
    if (!a) continue
    const rot = a.nx !== 0 ? (a.nx > 0 ? Math.PI / 2 : -Math.PI / 2) : 0
    const off = a.nx !== 0 ? a.w / 2 : a.d / 2
    const side = b.id === 'B23' ? -1 : 1
    const lx = side * 4.7
    const lz = 3.4
    const x = a.x + a.nx * off + lx * Math.cos(rot) + lz * Math.sin(rot)
    const z = a.z + a.nz * off - lx * Math.sin(rot) + lz * Math.cos(rot)
    c.push(bar(x, z, rot - side * 0.18, 1.7, 0.3))
  }
  return c
}

// Is the point (x, z) within R of collider c? Boxes { minX, maxX, minZ, maxZ } or capsules { ax, az, bx, bz, r }.
export function hitsCollider(c, x, z, R) {
  if (c.ax === undefined) return x > c.minX - R && x < c.maxX + R && z > c.minZ - R && z < c.maxZ + R
  const vx = c.bx - c.ax
  const vz = c.bz - c.az
  const l2 = vx * vx + vz * vz
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - c.ax) * vx + (z - c.az) * vz) / l2)) : 0
  const dx = x - (c.ax + vx * t)
  const dz = z - (c.az + vz * t)
  return dx * dx + dz * dz < (c.r + R) * (c.r + R)
}

// Footprint of the outdoor video wall on its gantry in front of the B23 entrance (legs at x = ±4.75).
export const PLAZA_SCREEN_BOX = { minX: -5.45, maxX: 5.45, minZ: -31.0, maxZ: -28.1 }

// Full-height glass atrium on the side of each building that faces the plaza.
export function atriumOf(b) {
  if (b.ruined) return null
  const sx = -Math.sign(b.x)
  if (sx === 0) return { x: b.x, z: b.z + b.d / 2 + 2, w: 9, d: 4, nx: 0, nz: 1 }
  return { x: b.x + sx * (b.w / 2 + 2), z: b.z, w: 4, d: 9, nx: sx, nz: 0 }
}

// Enclosed glass sky bridges on the second floor.
export const BRIDGES = [
  { x: -17.5, z0: -22, z1: -35 }, // B21 to B23
  { x: 15, z0: -22, z1: -35 }, // B22 to B23, framing the dinosaur courtyard
]

// Each footbridge stands on a pair of columns (z local to the bridge's middle), and the east one has
// a stair down to the edge of Geek Square: z local, run = its length west of the bridge (SkyBridgesFable).
export const BRIDGE_BENT = [0.5, 3.4]
export const BRIDGE_STAIR = { z: 4.6, run: 5.4 }

function footprints() {
  const out = []
  for (const b of BUILDINGS) {
    out.push(b)
    const a = atriumOf(b)
    if (a) out.push(a)
  }
  return out
}

export function insideAnyBuilding(x, z, pad = 0) {
  return footprints().some((b) => Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad)
}

// The public road the shuttle comes in on, running east–west just outside the south gate.
export const ROAD = { z: 55, w: 7, len: 420 }
export const onRoad = (x, z, pad = 0) => Math.abs(z - ROAD.z) < ROAD.w / 2 + pad && Math.abs(x) < ROAD.len / 2

// South of the road is not the site's: the verge there is a short, striped lawn that a groundskeeper
// keeps (user 12-11). Nothing wild grows on the road or beyond it. LAWN.z1 is where the lawn gives
// way to the woods' floor again, LAWN.band the width of one mown stripe.
// The sightline from the south gate to the Clavija billboard (BillboardFable.jsx: square across the road at
// x -110, screen and pylons from z 19 to z 91): a wedge kept free of trees, so the whole picture shows from
// the gate (user 12-17).
export const inVista = (x, z) => {
  if (x > -14 || x < -120) return false
  const k = Math.min(1, -x / 110)
  return z > 52 - 33 * k - 4.5 && z < 52 + 39 * k + 6
}
export const LAWN = { z0: ROAD.z + ROAD.w / 2 + 0.14, z1: 86, band: 1.8 } // z0 = the far face of the edging
export const kept = (x, z) => z > ROAD.z - ROAD.w / 2 - 0.15 && Math.abs(x) < ROAD.len / 2

export function onPath(x, z) {
  if (onRoad(x, z)) return true
  return PATHS.some((p) => Math.abs(x - p.x) < p.w / 2 && Math.abs(z - p.z) < p.d / 2)
}

// Doors into the interiors (outside positions).
// A trail of solar garden lights left by the previous ranger: plaza -> old lot -> RV.
// They glow at dusk and at night so the way home can be found in the dark.
export const SOLAR_PATH = (() => {
  const pts = [[-11.5, 5], [-15, 10.5], [-30, 11], [-35.5, 13], [-38.5, 18], [-41.5, 21]]
  const out = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i]
    const [x1, z1] = pts[i + 1]
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 4.5))
    for (let k = 0; k < n; k++) out.push([x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n])
  }
  return out
})()

export const DOORS = {
  b21: [-11.9, 1.2, -8],
  b23: [0, 1.2, -30.9],
  rv: [-43.7, 1.3, 26.0],
  rvLadder: [-44.8, 1.6, 21.7],
}

// Name-finding spots (docs/script/names.md): where the text is, for the game thread's interactables.
// id -> [x, y, z, where]; outdoors in world coordinates, indoors room-local. Models: NameSpotsFable.jsx.
export const EGG_SPOTS = {
  shuttlesign: [-3.7, 1.45, 51.67, 'outside'], // Mehmet Yilmaz, plaque faces the road (south)
  boothboard: [GATE.x + 3.27, 1.5, GATE.z + 0.25, 'outside'], // Desmond Clarke, behind the booth's west window
  myrtleplaque: [0.9, 0.57, 3.08, 'outside'], // Bea Lindholm, brass tag at the fountain's south rim
  frontdesk: [-0.3, 1.22 - 3.4, -2.92, 'b23f1'], // Rosa Delgado, faces +x (visitor side); B23 lobby desk (y from the 2F floor)
  bikebell: [-15.97, 1.1, 9.61, 'outside'], // Hana Kobayashi, first bike of the rack at (-15, 9)
  bridgeglass: [9.05, 1.6, -23.33, 'outside'], // Ravi + Noor, scratched into the south handrail of the east footbridge's stair (NameSpotsFable RAIL)
  b24stone: [18.94, 0.3, 11.4, 'outside'], // Stan Nowicki, faces west towards the B24 path
  screenladder: [-4.52, 1.45, -29.56, 'outside'], // Bao Tran, faces east; stand between the gantry legs
  mug: [-8.56, 1.0, 5.15, 'office'], // Camille Moreau, on the coffee counter by the west wall
  rack7: [-4, 1.7, 2.13, 'basement'], // Sven Lindqvist, faces +z
  b22sign: [3.4, 1.15, -9.3, 'outside'], // Felicidad Santos, small line on B22's monument sign (west face, towards the square)
  // batch 2
  rvposter: [-1.08, 1.28, 2.03, 'rv'], // Marguerite Dubois, tape on the corner of the park poster (west wall, front end: off the door's line of sight)
  rangerlog: [0.0, 0.6, 0.1, 'rv'], // Kwame / Leilani / Astrid: in the table drawer, visible once flags.rvDrawer is set
  rvvest: [1.02, 1.6, 0.95, 'rv'], // Hector Salazar, collar tag
  boothkey: [-32.5, 1.35, 19.4, 'outside'], // Farid Haidari, key box on the west face of B25's red stair tower, facing the old lot (moved from the guard booth 12-07; id kept)
  shuttlebench: [15.4, 0.8, -3.15, 'outside'], // Deja & Imani, bench on the south side of the walk to B22, read it from the path (moved from the gate 12-07; id kept)
  northbench: [9.9, 0.8, -51.8, 'outside'], // Abebe Girma, brass plate on the bench back (faces -z)
  wifinotice: [1.92, 1.14 - 3.4, -3.12, 'b23f1'], // Siobhan Kelly, note on the B23 lobby front desk
  techjar: [-8.9, 1.2, 1.6, 'office'], // Anjali Deshmukh, jar on the whiteboard tray + note on the wall
  swimbook: [-0.7, 0.82, 2.385, 'office'], // Tatiana Petrova, flyleaf slip tucked in Olu's open book
  printer: [6.8, 1.0, -5.1, 'office'], // Dmitry Sokolov, sticker on the printer (printer moved to 6.95, -5.3)
  firewarden: [8.5, 1.95, -0.16, 'office'], // Yusuf Aydin, on the wall at the end of the stair opening
  heightmarks: [8.98, 1.12, 4.75, 'office'], // Anzhi, pencil marks on the east wall of the landing
  cabletag: [-2, 1.15, -1.47, 'basement'], // Giulia Romano
  parkingspot: [-38.0, 0.17, 22.0, 'outside'], // Lorenzo Ricci, stencil on the asphalt
  pineribbon: [-5.58, 1.3, 28.47, 'outside'], // Nomvula Dlamini, ribbon faces the south walk (+x)
  // batch 3 (office)
  fridgenote: [-8.4, 0.56, 5.23, 'office'], // Haruka Nishimura, on the coffee counter's fridge door
  snackrota: [-8.93, 1.78, 1.83, 'office'], // Karthik / Wenjing / Linh
  planttag: [1.47, 0.96, -2.13, 'office'], // Jiho Seo, dead plant on a cleared desk (user 12-19: not on the team's desks)
  tabsspaces: [-8.87, 2.03, 0.8, 'office'], // Sneha / Yu-ting, whiteboard corner
  trophy: [-2.6, 1.95, 7.9, 'office'], // Haoran Sun, on top of the bookshelf
  hrbinder: [-3.93, 1.06, 7.87, 'office'], // Gwen Achebe, a binder spine in the east bookcase's binder row (RoomsFable bookcase seed 29, bay 2)
  hotpotnote: [4.55, 1.05, 1.77, 'office'], // Quang Huynh, on a cleared desk's screen panel (user 12-19)
  bookedplate: [7.39, 1.33, 2.25, 'office'], // Divya Menon, under the meeting-room sign
  mahjong: [3.75, 0.12, -1.22, 'office'], // Jiayi Tang, box on the floor under a cleared desk (user 12-19)
  sparebadge: [7.38, 1.45, 2.82, 'office'], // Minseo Kwon, on a hook by the door frame
  // on textures only: launchposter (Kalani Akana, bottom right of the HV launch poster, office (5.35, 0.82, 5.98));
  // plantguide (Soo-ah Han, last line of the myrtle plaque, PLANT_SIGN)
}
