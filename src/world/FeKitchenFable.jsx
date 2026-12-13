import { useMemo } from 'react'
import * as THREE from 'three'
import { ball, box, fuse, paint, rod, V, xform } from './fableGeo.js'
import { FE_KITCHEN } from './layout.js'
import { heightAt } from './terrain.js'
import { Decal } from './PosterArt.jsx'
import { draft, PATIO } from './StreetPropsFable.jsx'
import { BOX } from './SupplyDrone.jsx'
import { mulberry32 } from './random.js'

// Ch2 2-2b: the door of Fe's Kitchen, B22's ground-floor cafeteria.
// Outside: four upturned milk crates round the patio table (with its two chairs, six seats), and on
// the table six sun-bleached meal boxes in a neat pile under a rock, the same boxes the drone
// leaves at the RV. By the door: the sign, a dead card reader, a glass notice case with the
// PET OF THE YEAR 2031 board. Behind the locked glass: a dark dining room, every chair upturned
// on its table except at the one table by the window, laid for six, with a RESERVED card.
// Positions for the game's interactables live in layout.js FE_KITCHEN.

const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05, flatShading: true })
const bx = (w, h, d, c, x, y, z, rot) => xform(box(w, h, d, c), { rot, pos: [x, y, z] })
const cy = (r, h, c, x, y, z, seg = 10, r2 = r, rot) => xform(paint(new THREE.CylinderGeometry(r2, r, h, seg), c), { rot, pos: [x, y, z] })
const put = (out, parts, pos, rot, scale) => { for (const g of parts) out.push(xform(g, { rot, pos, scale })) }

// The lobby's glass box and steel grid are cut away behind the doors (BuildingsFable cutFeDoor):
// world x0, x1, z0, z1, top.
export const FE_HOLE = [6.6, 7.35, -16.2, -11.8, 2.45]

// ---- outside -------------------------------------------------------------------------------

// A dairy crate, upside down: what was the open top sits on the ground, the gridded base is the seat.
function milkCrate(c, dark) {
  const p = []
  const S = 0.36
  const H = 0.28
  const h = S / 2
  // seat: a frame and a lattice
  for (const s of [-1, 1]) p.push(bx(S, 0.022, 0.03, c, 0, H - 0.011, s * (h - 0.015)), bx(0.03, 0.022, S, c, s * (h - 0.015), H - 0.011, 0))
  for (let i = -2; i <= 2; i++) p.push(bx(0.016, 0.014, S - 0.04, i % 2 ? dark : c, i * 0.058, H - 0.012, 0), bx(S - 0.04, 0.014, 0.016, i % 2 ? c : dark, 0, H - 0.014, i * 0.058))
  // corner posts, the rim on the ground, the band under the seat
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(bx(0.034, H, 0.034, c, sx * (h - 0.017), H / 2, sz * (h - 0.017)))
  for (let k = 0; k < 4; k++) {
    const rot = [0, (k * Math.PI) / 2, 0]
    const side = []
    side.push(bx(S, 0.04, 0.02, c, 0, 0.02, h - 0.01), bx(S, 0.05, 0.02, c, 0, H - 0.045, h - 0.01))
    // the grid of holes; two opposite sides have the hand slot instead of the middle bars
    const slot = k % 2 === 0
    for (let i = -2; i <= 2; i++) if (!(slot && Math.abs(i) < 2)) side.push(bx(0.02, H - 0.1, 0.014, i % 2 ? dark : c, i * 0.06, H / 2 - 0.01, h - 0.012))
    side.push(bx(S - 0.04, 0.02, 0.014, c, 0, 0.095, h - 0.012))
    if (slot) side.push(bx(0.2, 0.03, 0.016, dark, 0, 0.215, h - 0.012), bx(0.022, 0.1, 0.014, c, -0.11, 0.165, h - 0.012), bx(0.022, 0.1, 0.014, c, 0.11, 0.165, h - 0.012))
    else side.push(bx(S - 0.04, 0.02, 0.014, c, 0, 0.165, h - 0.012))
    put(p, side, [0, 0, 0], rot)
  }
  return p
}
const CRATE_COL = [['#7f9cb8', '#637f9a'], ['#bf7868', '#9c5c50'], ['#8ea585', '#70876a'], ['#7f9cb8', '#637f9a']]

const MEAL = { shell: '#e9a06c', pale: '#f0bb92', dark: '#d98c58', rib: '#dc9460', clip: '#8f948c', clipDark: '#6b706a', inner: '#cfc8b6', innerDark: '#a9a290', label: '#f1ece0', ink: '#7a6a58', rock: '#8f8b80', rockDark: '#6f6c63' }
const LID = 1.75 // how far the open lid has swung back, rad
const MS = 0.6 // a single meal: the day box from the RV door, a size down
const [BW, BH, BD] = BOX.map((v) => v * MS)
const TUB = BH * 0.72 // height of the tub; the lid is the rest
// The returnable meal container the drones carry (Shuyang 12-13: a hard shell, not a carton):
// a drafted tub with ribs, a rolled rim, a clip at each end, and a lid with a raised stacking
// panel, a recessed grab bar for the hook, and four pockets that take the feet of the tub above.
// Origin at the middle of the base. `open`: no lid (it is drawn swung back, separately).
function mealBox(c, open) {
  const p = []
  p.push(draft(BW - 0.012, TUB, BD - 0.012, c).translate(0, TUB / 2 + 0.008, 0))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(bx(0.04, 0.012, 0.04, MEAL.dark, sx * (BW / 2 - 0.05), 0.006, sz * (BD / 2 - 0.05))) // feet
  // ribs: three down each long side, two on each end, standing proud of the drafted wall
  for (const sx of [-1, 1]) for (const z of [-0.1, 0, 0.1]) p.push(bx(0.012, TUB - 0.03, 0.022, MEAL.rib, sx * (BW / 2 - 0.012), TUB / 2 + 0.012, z, [0, 0, sx * 0.05]))
  for (const sz of [-1, 1]) for (const x of [-0.105, 0.105]) p.push(bx(0.022, TUB - 0.03, 0.012, MEAL.rib, x, TUB / 2 + 0.012, sz * (BD / 2 - 0.012), [-sz * 0.05, 0, 0]))
  // the rolled rim, and on each end the return tag in its recess: a pale plate, the print nearly gone
  p.push(bx(BW + 0.008, 0.018, BD + 0.008, MEAL.dark, 0, TUB - 0.004, 0))
  for (const sz of [-1, 1]) {
    p.push(bx(0.11, 0.07, 0.004, MEAL.label, 0, TUB * 0.5, sz * (BD / 2 - 0.004)))
    for (let k = 0; k < 3; k++) p.push(bx(0.08 - k * 0.018, 0.006, 0.003, MEAL.ink, -0.01 - k * 0.009, TUB * 0.5 + 0.02 - k * 0.016, sz * (BD / 2 - 0.002)))
  }
  if (open) {
    // inside: a pale liner with three wells, empty
    p.push(bx(BW - 0.04, 0.004, BD - 0.04, MEAL.inner, 0, TUB - 0.012, 0))
    p.push(bx(BW - 0.07, 0.004, BD * 0.44, MEAL.innerDark, 0, TUB - 0.01, BD * 0.2), bx(BW * 0.36, 0.004, BD * 0.3, MEAL.innerDark, -BW * 0.2, TUB - 0.01, -BD * 0.22), bx(BW * 0.36, 0.004, BD * 0.3, MEAL.innerDark, BW * 0.2, TUB - 0.01, -BD * 0.22))
    return p
  }
  put(p, mealLid(c), [0, TUB + 0.005, 0])
  // end clips, snapped shut over rim and lid
  for (const sz of [-1, 1]) p.push(bx(0.07, 0.06, 0.014, MEAL.clip, 0, TUB + 0.012, sz * (BD / 2 + 0.006)), bx(0.05, 0.012, 0.018, MEAL.clipDark, 0, TUB - 0.012, sz * (BD / 2 + 0.008)))
  return p
}
// the lid on its own, its underside at y = 0
function mealLid(c) {
  const p = []
  const LH = BH - TUB - 0.012
  p.push(bx(BW + 0.004, LH * 0.55, BD + 0.004, c, 0, LH * 0.275, 0))
  p.push(xform(draft(BW - 0.03, LH * 0.45, BD - 0.03, c, 1.06), { rot: [Math.PI, 0, 0], pos: [0, LH * 0.775, 0] })) // chamfered shoulder
  // the hook's grab bar in a dark recess, and the four foot pockets
  p.push(bx(0.13, 0.004, 0.06, MEAL.dark, 0, LH + 0.001, 0), bx(0.1, 0.012, 0.014, MEAL.clip, 0, LH + 0.007, 0))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(bx(0.046, 0.004, 0.046, MEAL.dark, sx * (BW / 2 - 0.05), LH + 0.001, sz * (BD / 2 - 0.05)))
  return p
}
function mealBoxes() {
  const p = []
  const rnd = mulberry32(829)
  const lx = BW / 2 + 0.026
  const top = 0.745 + 3 * BH
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const open = sx > 0 && i === 2
      put(p, mealBox(i === 2 ? MEAL.pale : MEAL.shell, open), [sx * lx, 0.745 + i * BH, 0], [0, (rnd() - 0.5) * 0.07, 0])
    }
  }
  // the top box on the +x pile: its clips let go years ago and the wind has had the lid up since.
  // It leans back on its hinge, the moulded lettering inside still legible
  const hinge = [lx, 0.745 + 2 * BH + TUB + 0.005, -BD / 2]
  const lid = []
  put(lid, mealLid(MEAL.pale), [0, 0, BD / 2])
  put(p, lid, hinge, [-LID, 0, 0])
  for (const s of [-1, 1]) p.push(cy(0.012, 0.05, MEAL.clip, lx + s * 0.09, hinge[1], hinge[2] - 0.004, 6, 0.012, [0, 0, Math.PI / 2]))
  // the rock, on the other pile
  const rock = new THREE.IcosahedronGeometry(0.115, 1)
  const q = rock.attributes.position
  for (let i = 0; i < q.count; i++) {
    const k = 1 + Math.sin(q.getX(i) * 31 + q.getZ(i) * 17) * 0.12
    q.setXYZ(i, q.getX(i) * 1.5 * k, q.getY(i) * 0.48 * k, q.getZ(i) * 1.0 * k)
  }
  rock.computeVertexNormals()
  p.push(xform(paint(rock.toNonIndexed(), MEAL.rock), { pos: [-lx + 0.05, top + 0.05, 0.02], rot: [0.05, 0.4, 0.03] }))
  p.push(xform(ball(0.03, MEAL.rockDark, 0), { pos: [-lx - 0.02, top + 0.012, -0.13], scale: [1.4, 0.5, 1] }))
  return p
}

export function FeKitchenPatio() {
  const crates = useMemo(() => {
    const p = []
    FE_KITCHEN.crates.forEach(([x, z], i) => put(p, milkCrate(...CRATE_COL[i]), [x, heightAt(x, z) + (i === 1 ? 0.012 : 0), z], [i === 1 ? 0.06 : 0, 0.4 + i * 1.1, 0]))
    return fuse(p, { jitter: 0.05, seed: 31 })
  }, [])
  const boxes = useMemo(() => fuse(mealBoxes(), { jitter: 0.035, seed: 29 }), [])
  const lx = BW / 2 + 0.026
  return (
    <group>
      <mesh geometry={crates} material={mat} castShadow receiveShadow />
      <group position={[PATIO.x, heightAt(PATIO.x, PATIO.z), PATIO.z]} rotation={[0, PATIO.yaw, 0]}>
        <mesh geometry={boxes} material={mat} castShadow receiveShadow />
        {/* moulded into the underside of the open lid: DEPARTURE MEAL · 1 of 1 · Chicken */}
        <group position={[lx, 0.745 + 2 * BH + TUB + 0.005, -BD / 2]} rotation={[-LID, 0, 0]}>
          <Decal art="feMealLid" p={[0, -0.002, BD / 2]} s={[BW - 0.03, (BW - 0.03) / 1.6]} rot={[Math.PI / 2, 0, 0]} glow={0.25} />
        </group>
      </group>
    </group>
  )
}

// ---- at the door (entrance-local: x along the wall, +z out of the building, z < 0 inside) ------

const IN = {
  floorA: '#3a4444', floorB: '#313a3a', wall: '#2a3232', wallB: '#343d3c', ceil: '#1d2323',
  top: '#6b6252', topEdge: '#4f483c', leg: '#23292a', chair: '#4a6a6a', chairB: '#3c5858', chairLeg: '#2a3030',
  counter: '#4a4438', steelC: '#59625f', lamp: '#56503f', cushion: '#c9862f', cushionB: '#a56a22', cloth: '#b9b09a', card: '#e9e2cf',
}
// a plain cafeteria chair: tube legs, a moulded seat and back. Seat centre at the origin, facing +z.
function chair(c = IN.chair, cb = IN.chairB) {
  const p = []
  for (const sx of [-1, 1]) {
    p.push(rod(V(sx * 0.19, 0, 0.19), V(sx * 0.17, 0.44, 0.16), 0.012, 0.012, IN.chairLeg, 5))
    p.push(rod(V(sx * 0.19, 0, -0.2), V(sx * 0.17, 0.44, -0.16), 0.012, 0.012, IN.chairLeg, 5))
    p.push(rod(V(sx * 0.17, 0.44, -0.16), V(sx * 0.16, 0.84, -0.22), 0.012, 0.012, IN.chairLeg, 5))
  }
  p.push(bx(0.4, 0.03, 0.4, c, 0, 0.455, 0), bx(0.36, 0.012, 0.05, cb, 0, 0.462, 0.175))
  p.push(bx(0.38, 0.2, 0.025, c, 0, 0.74, -0.215, [-0.1, 0, 0]), bx(0.3, 0.05, 0.02, cb, 0, 0.6, -0.2, [-0.1, 0, 0]))
  return p
}
function cafeTable(w, d) {
  const p = [bx(w, 0.035, d, IN.top, 0, 0.725, 0), bx(w + 0.01, 0.014, d + 0.01, IN.topEdge, 0, 0.705, 0)]
  const feet = w > 1 ? [-w / 2 + 0.3, w / 2 - 0.3] : [0]
  for (const x of feet) p.push(cy(0.035, 0.68, IN.leg, x, 0.36, 0, 7), cy(0.22, 0.03, IN.leg, x, 0.015, 0, 9, 0.2))
  return p
}
function dining() {
  const p = []
  const W = 8.7
  const Dp = 3.85
  // the room: floor tiles, walls, ceiling
  p.push(bx(W, 0.02, Dp, IN.floorA, 0, 0.13, -Dp / 2 - 0.02))
  for (let i = 0; i < 14; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) p.push(bx(0.6, 0.004, 0.6, IN.floorB, -4.05 + i * 0.62, 0.142, -0.38 - j * 0.62))
  p.push(bx(W, 3.2, 0.05, IN.wall, 0, 1.6, -Dp - 0.02), bx(W, 0.05, Dp, IN.ceil, 0, 3.0, -Dp / 2))
  for (const s of [-1, 1]) p.push(bx(0.05, 3.2, Dp, IN.wallB, s * W / 2, 1.6, -Dp / 2))
  p.push(bx(W, 0.9, 0.03, IN.wallB, 0, 0.6, -Dp + 0.02)) // dado
  // the servery along the back wall: counter, tray rail, sneeze guard, three dead pendant lamps
  p.push(bx(5.2, 0.92, 0.55, IN.counter, 0.6, 0.6, -Dp + 0.36), bx(5.3, 0.04, 0.62, IN.steelC, 0.6, 1.08, -Dp + 0.36))
  p.push(rod(V(-1.95, 0.95, -Dp + 0.72), V(3.15, 0.95, -Dp + 0.72), 0.014, 0.014, IN.steelC, 5), rod(V(-1.95, 0.9, -Dp + 0.82), V(3.15, 0.9, -Dp + 0.82), 0.014, 0.014, IN.steelC, 5))
  p.push(bx(5.0, 0.3, 0.012, '#4a5a5c', 0.6, 1.36, -Dp + 0.6, [0.35, 0, 0]))
  for (const x of [-2.6, -0.55, 1.6]) p.push(rod(V(x, 3.0, -1.5), V(x, 2.42, -1.5), 0.006, 0.006, IN.leg, 4), xform(paint(new THREE.ConeGeometry(0.2, 0.2, 10, 1, true), IN.lamp), { pos: [x, 2.34, -1.5] }))
  // the one table still laid, by the glass: six chairs on the floor, a cushion on one, the card
  const T = { x: -0.55, z: -1.45 }
  put(p, cafeTable(1.7, 0.8), [T.x, 0.14, T.z])
  const seats = [[-0.45, 0.62, Math.PI], [0.45, 0.62, Math.PI], [-0.45, -0.62, 0], [0.45, -0.62, 0], [-1.12, 0, Math.PI / 2], [1.12, 0, -Math.PI / 2]]
  seats.forEach(([x, z, r], i) => put(p, chair(), [T.x + x + (i === 4 ? -0.05 : 0), 0.14, T.z + z], [0, r + [0.1, -0.06, 0.05, -0.12, 0.08, -0.04][i], 0]))
  // the cushion: on the near chair on the right, the one seat somebody made softer
  const cu = new THREE.SphereGeometry(0.2, 10, 6)
  p.push(xform(paint(cu.toNonIndexed(), IN.cushion), { scale: [0.95, 0.24, 0.95], pos: [T.x + 0.45, 0.14 + 0.5, T.z + 0.62] }))
  p.push(bx(0.36, 0.012, 0.36, IN.cushionB, T.x + 0.45, 0.14 + 0.476, T.z + 0.62, [0, -0.06, 0]))
  // six napkins, squared up, and the back of the card's tent
  for (const [x, z] of seats) p.push(bx(0.13, 0.006, 0.13, IN.cloth, T.x + x * (Math.abs(x) > 1 ? 0.62 : 1), 0.14 + 0.747, T.z + z * 0.42, [0, x * 0.2, 0]))
  p.push(bx(0.22, 0.004, 0.16, IN.card, T.x, 0.14 + 0.823, T.z - 0.03, [0.32, 0, 0]))
  // beside it a water glass, and a photo print leaning on the glass with its back to the window
  p.push(cy(0.034, 0.12, '#7f9a9a', T.x + 0.36, 0.14 + 0.803, T.z - 0.075, 8, 0.03))
  p.push(bx(0.2, 0.004, 0.15, '#2f3a3a', T.x + 0.36, 0.14 + 0.818, T.z - 0.022, [Math.PI / 2 - 0.3, 0, 0]))
  // every other table: its chairs upside down on the top, legs in the air
  const rnd = mulberry32(22)
  for (const [x, z, r] of [[1.6, -1.25, 0.1], [1.9, -2.75, -0.2], [-0.2, -2.85, 0.3], [-2.55, -2.7, 0.05], [-2.95, -1.2, -0.12], [3.45, -1.9, 0.2]]) {
    const t = cafeTable(0.8, 0.8)
    for (const s of [-1, 1]) put(t, chair(), [0, 0.745 + 0.47, s * 0.2 * -1], [Math.PI, s > 0 ? 0 : Math.PI, 0])
    put(p, t, [x, 0.14, z], [0, r + (rnd() - 0.5) * 0.2, 0])
  }
  return p
}
const darkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true })
const caseGlass = new THREE.MeshStandardMaterial({ color: '#cfe0dc', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.13, depthWrite: false })
const CASE = { x: -3.05, y: 1.5, w: 1.16, h: 0.86 }
function caseGeo() {
  const p = []
  const { w, h } = CASE
  const alu = '#b9bdb4'
  const aluD = '#8f948c'
  p.push(bx(w, h, 0.03, '#6b5a44', 0, 0, 0.015))
  for (const s of [-1, 1]) p.push(bx(w + 0.05, 0.05, 0.11, alu, 0, s * (h / 2), 0.055), bx(0.05, h + 0.05, 0.11, alu, s * (w / 2), 0, 0.055))
  for (const s of [-1, 1]) p.push(cy(0.014, 0.014, aluD, s * 0.05, -h / 2 + 0.06, 0.112, 8, 0.014, [Math.PI / 2, 0, 0]))
  // the reader by the door: a black pad, its light out
  p.push(bx(0.09, 0.15, 0.03, '#1f2426', 0.75, -0.35, 0.045), bx(0.05, 0.05, 0.004, '#30383a', 0.75, -0.37, 0.062), bx(0.016, 0.008, 0.004, '#3a2a28', 0.75, -0.3, 0.062))
  // backing plate of the door sign
  p.push(bx(0.78, 0.5, 0.025, '#3a4a4c', 6.1, 0.25, 0.012))
  return fuse(p, { jitter: 0.03, seed: 7 })
}

export function FeKitchenDoor() {
  const room = useMemo(() => fuse(dining(), { jitter: 0.04, seed: 22 }), [])
  const frame = useMemo(() => caseGeo(), [])
  return (
    <group>
      <mesh geometry={room} material={darkMat} />
      <Decal art="feReserved" p={[-0.55, 0.14 + 0.83, -1.445]} s={[0.22, 0.16]} rot={[-0.32, 0, 0]} glow={0.55} />
      <Decal art="fePhotoBack" p={[-0.55 + 0.36, 0.14 + 0.818, -1.45 - 0.019]} s={[0.2, 0.15]} rot={[-0.3, 0, 0]} glow={0.5} />
      <Decal art="gagMenu" p={[2.4, 2.05, -3.83]} s={[0.9, 1.22]} glow={0.03} />
      <group position={[CASE.x, CASE.y, 0.16]}>
        <mesh geometry={frame} material={mat} castShadow />
        <Decal art="fePetBoard" p={[0, 0, 0.034]} s={[CASE.w - 0.04, CASE.h - 0.04]} glow={0.34} />
        <mesh position={[0, 0, 0.1]} material={caseGlass}>
          <planeGeometry args={[CASE.w, CASE.h]} />
        </mesh>
        <Decal art="feDoorSign" p={[6.1, 0.25, 0.027]} s={[0.72, 0.44]} glow={0.2} />
      </group>
    </group>
  )
}
