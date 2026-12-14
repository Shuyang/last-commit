import * as THREE from 'three'
import { box, paint, xform } from './fableGeo.js'
import { DRONE_SPAN } from './DroneFable.jsx'

// The returnable meal container the couriers carry, shared by the daily supply box at the RV
// door (SupplyDrone.jsx, full size, this year's plastic) and the six left on the Fe's Kitchen
// table in 2035 (FeKitchenFable.jsx, a single meal: a size down, sun-chalked).

const K = 2.4 / DRONE_SPAN // SupplyDrone's courier is 2.4 m across
export const BOX = [0.46 * K * 1.3, 0.34 * K * 1.3, 0.56 * K * 1.3] // the stock parcel's shape (DroneFable loaded), a size up: a day's meal, w h d
const bx = (w, h, d, c, x, y, z, rot) => xform(box(w, h, d, c), { rot, pos: [x, y, z] })
const put = (out, parts, pos, rot, scale) => { for (const g of parts) out.push(xform(g, { rot, pos, scale })) }
// this year's box, bright
export const NEW = { shell: '#e8742c', pale: '#ee8a48', dark: '#c95f20', rib: '#d96a26', clip: '#8f948c', clipDark: '#5f6460', inner: '#e6dfcc', innerDark: '#c9c0a8', label: '#f4e6cf', ink: '#2f3a3c' }
// a box whose bottom is a little smaller than its top: a moulded tub drafts inwards so tubs nest
export function draft(w, h, d, c, k = 0.9) {
  const g = box(w, h, d, c)
  const q = g.attributes.position
  for (let i = 0; i < q.count; i++) if (q.getY(i) < 0) q.setXYZ(i, q.getX(i) * k, q.getY(i), q.getZ(i) * k)
  g.computeVertexNormals()
  return g
}
export const SUN = { shell: '#e9a06c', pale: '#f0bb92', dark: '#d98c58', rib: '#dc9460', clip: '#8f948c', clipDark: '#6b706a', inner: '#cfc8b6', innerDark: '#a9a290', label: '#f1ece0', ink: '#7a6a58', rock: '#8f8b80', rockDark: '#6f6c63' }
export const MS = 0.6 // a single meal: the day box from the RV door, a size down
export const [BW, BH, BD] = BOX.map((v) => v * MS)
export const TUB = BH * 0.72 // height of the tub; the lid is the rest
const FLOOR = TUB * 0.3 // inner floor of an open tub
// The returnable meal container the drones carry (Shuyang 12-13: a hard shell, not a carton):
// a drafted tub with ribs, a rolled rim, a clip at each end, and a lid with a raised stacking
// panel, a recessed grab bar for the hook, and four pockets that take the feet of the tub above.
// Origin at the middle of the base. `open`: no lid (it is drawn swung back, separately).
export function mealBox(M, open, c = M.shell) {
  const p = []
  if (!open) p.push(draft(BW - 0.012, TUB, BD - 0.012, c).translate(0, TUB / 2 + 0.008, 0))
  else {
    // open: a real hollow tub (four walls and a floor a third of the way up), so what is inside sits
    // down in it and not on a flat plate at the rim (Shuyang 12-14: the open box read wrong)
    const T = 0.012
    const W = BW - 0.016
    const D = BD - 0.016
    for (const sx of [-1, 1]) p.push(bx(T, TUB, D, c, sx * (W / 2 - T / 2), TUB / 2 + 0.008, 0), bx(0.003, TUB - FLOOR, D - 2 * T, M.inner, sx * (W / 2 - T - 0.001), (TUB + FLOOR) / 2 + 0.008, 0))
    for (const sz of [-1, 1]) p.push(bx(W, TUB, T, c, 0, TUB / 2 + 0.008, sz * (D / 2 - T / 2)), bx(W - 2 * T, TUB - FLOOR, 0.003, M.innerDark, 0, (TUB + FLOOR) / 2 + 0.008, sz * (D / 2 - T - 0.001)))
    p.push(bx(W, FLOOR, D, c, 0, FLOOR / 2 + 0.008, 0))
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(bx(0.04, 0.012, 0.04, M.dark, sx * (BW / 2 - 0.05), 0.006, sz * (BD / 2 - 0.05))) // feet
  // ribs: three down each long side, two on each end, standing proud of the drafted wall
  for (const sx of [-1, 1]) for (const z of [-0.1, 0, 0.1]) p.push(bx(0.012, TUB - 0.03, 0.022, M.rib, sx * (BW / 2 - 0.012), TUB / 2 + 0.012, z, [0, 0, sx * 0.05]))
  for (const sz of [-1, 1]) for (const x of [-0.105, 0.105]) p.push(bx(0.022, TUB - 0.03, 0.012, M.rib, x, TUB / 2 + 0.012, sz * (BD / 2 - 0.012), [-sz * 0.05, 0, 0]))
  // the rolled rim, and on each end the return tag in its recess: a pale plate, the print nearly gone
  if (!open) p.push(bx(BW + 0.008, 0.018, BD + 0.008, M.dark, 0, TUB - 0.004, 0))
  else {
    for (const sx of [-1, 1]) p.push(bx(0.02, 0.018, BD + 0.008, M.dark, sx * (BW / 2 - 0.006), TUB - 0.004, 0))
    for (const sz of [-1, 1]) p.push(bx(BW + 0.008, 0.018, 0.02, M.dark, 0, TUB - 0.004, sz * (BD / 2 - 0.006)))
  }
  for (const sz of [-1, 1]) {
    p.push(bx(0.11, 0.07, 0.004, M.label, 0, TUB * 0.5, sz * (BD / 2 - 0.004)))
    for (let k = 0; k < 3; k++) p.push(bx(0.08 - k * 0.018, 0.006, 0.003, M.ink, -0.01 - k * 0.009, TUB * 0.5 + 0.02 - k * 0.016, sz * (BD / 2 - 0.002)))
  }
  if (open) {
    // inside: a pale liner on the floor with three wells; the rim is a frame, not a slab
    const y = FLOOR + 0.009
    p.push(bx(BW - 0.044, 0.004, BD - 0.044, M.inner, 0, y, 0))
    p.push(bx(BW - 0.07, 0.004, BD * 0.4, M.innerDark, 0, y + 0.002, BD * 0.2), bx(BW * 0.34, 0.004, BD * 0.28, M.innerDark, -BW * 0.2, y + 0.002, -BD * 0.22), bx(BW * 0.34, 0.004, BD * 0.28, M.innerDark, BW * 0.2, y + 0.002, -BD * 0.22))
    return p
  }
  put(p, mealLid(M, c), [0, TUB + 0.005, 0])
  // end clips, snapped shut over rim and lid
  for (const sz of [-1, 1]) p.push(bx(0.07, 0.06, 0.014, M.clip, 0, TUB + 0.012, sz * (BD / 2 + 0.006)), bx(0.05, 0.012, 0.018, M.clipDark, 0, TUB - 0.012, sz * (BD / 2 + 0.008)))
  return p
}
// the lid on its own, its underside at y = 0
export function mealLid(M, c = M.shell) {
  const p = []
  const LH = BH - TUB - 0.012
  p.push(bx(BW + 0.004, LH * 0.55, BD + 0.004, c, 0, LH * 0.275, 0))
  p.push(xform(draft(BW - 0.03, LH * 0.45, BD - 0.03, c, 1.06), { rot: [Math.PI, 0, 0], pos: [0, LH * 0.775, 0] })) // chamfered shoulder
  // the hook's grab bar in a dark recess, and the four foot pockets
  p.push(bx(0.13, 0.004, 0.06, M.dark, 0, LH + 0.001, 0), bx(0.1, 0.012, 0.014, M.clip, 0, LH + 0.007, 0))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(bx(0.046, 0.004, 0.046, M.dark, sx * (BW / 2 - 0.05), LH + 0.001, sz * (BD / 2 - 0.05)))
  return p
}
// The same container at the supply box's full size, centred on its middle like the old carton.
// `open`: the lid is off (it clips on, there is no hinge) and stands on its long edge against the
// -x side of the box, top face out; the liner and the day's meal show down inside the tub.
export function supplyBox(open) {
  const p = []
  const k = 1 / MS
  put(p, mealBox(NEW, open), [0, -BOX[1] / 2, 0], undefined, [k, k, k])
  if (open) {
    // lid frame: width along x, underside y 0. Turned so its width runs up and its top faces -x,
    // tipped LEAN towards the box, lower edge on the ground, resting on the tub's rim.
    const footX = -BW / 2 - 0.01 - TUB * Math.tan(LEAN)
    const x0 = footX + (BW / 2) * Math.sin(LEAN)
    const y0 = (BW / 2) * Math.cos(LEAN) + 0.002
    put(p, mealLid(NEW), [x0 * k, -BOX[1] / 2 + y0 * k, 0], [0, 0, Math.PI / 2 - LEAN], [k, k, k])
  }
  return p
}
const LEAN = 0.3 // rad off vertical, top towards the box
export const SUPPLY_TOP = -BOX[1] / 2 + (FLOOR + 0.012) / MS // the liner's height in an open supply box (box-centred)
