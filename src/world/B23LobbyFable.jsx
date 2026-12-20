import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { B23_F1, B23_F1L, B23_SLIDE, f1Office, ROOMS } from './layout.js'
import { fuse, paint, pipe, rod, V, xform } from './fableGeo.js'
import { bl, bx, ceil, cy, Decor, leaves, plant, quad, OFFICE_STAIR as OFFICE_HOLE, receptionDesk, ROOM_P as P } from './RoomsFable.jsx'
import { Decal } from './PosterArt.jsx'
import { SKY_NOW } from '../Atmosphere.jsx'
import { useGame } from '../game/store.js'

// B23's ground floor (12-14, Shuyang: "把 lobby 改成到 23 一楼，走楼梯上去，还可以加一个下来的滑梯").
// The lobby sits right under the 2F office: you come in by the front door on the south side, the front
// desk ahead against the brick, the stair up runs north along the west wall on your left (user 12-20: it
// used to climb south, towards the glass, and came out on 2F the wrong way round), and the slide comes
// down out of the ceiling in the east corner by the glass.
//
// Coordinates: B23LobbyDecor is lobby-local (y 0 = the lobby floor, +z the real south, drawn turned half
// round under the office: layout.js f1Office; B23_F1L = the stair and the well in these numbers);
// B23Slide and its well are office-local (y 0 = the 2F floor, the lobby floor is B23_F1.y below).

// Second look (12-14, Shuyang: "大厅有点丑和空，可以让它小一点。可以让玻璃窗的光线透进来", two reference
// photos): the room stops at a glass front at z = B23_F1.front, the floor is warm timber with the sun
// lying on it, the back wall is bare brick with the name painted on it, the desk stands in front of that
// on a round green rug, the ceiling is timber slats under an exposed duct, bright lounge chairs, bright pots.
// No curves in the plan: B23 is a box, the rug, the lamps and the slide do the rounding.

// The front desk: receptionDesk() is drawn round (-1, 0) with visitors on its +x side; here it is turned
// so visitors stand south of it. deskAt() maps an old B21-lobby-local point to where it is now.
export const B23_DESK = { x: 0.6, z: -3.5 }
export const deskAt = (x, y, z) => [B23_DESK.x - z, y, B23_DESK.z + x + 1]
const onDesk = (parts) => parts.map((p) => xform(xform(p, { pos: [1, 0, 0] }), { rot: [0, -Math.PI / 2, 0], pos: [B23_DESK.x, 0, B23_DESK.z] }))

// lounge chairs: [x, z, yaw, colour]; little cone tables: [x, z]
// all on the slide's side (user 12-20: beside the stair they were in the way): three in a row under the
// east wall facing in, two facing the glass and the slide
export const B23_CHAIRS = [[8.25, -3.1, -Math.PI / 2, '#8f5a50'], [8.25, -4.1, -Math.PI / 2, '#52657c'], [8.25, -5.1, -Math.PI / 2, '#6f8062'], [5.9, -1.7, -Math.PI * 0.14, '#8f5a50'], [7.2, -1.8, Math.PI * 0.12, '#8f5a50']]
export const B23_TABLES = [[7.3, -4.1], [6.55, -0.75]]

function clubChair(c) {
  const dark = new THREE.Color(c).multiplyScalar(0.72).getStyle()
  const p = [bx(0.78, 0.2, 0.74, c, 0, 0.36, 0.02), bx(0.7, 0.1, 0.62, dark, 0, 0.5, 0.06, [0.04, 0, 0]), bx(0.78, 0.52, 0.16, c, 0, 0.7, -0.3, [-0.1, 0, 0]), bx(0.64, 0.36, 0.08, dark, 0, 0.74, -0.2, [-0.12, 0, 0])]
  for (const sx of [-1, 1]) p.push(bx(0.12, 0.3, 0.7, c, sx * 0.39, 0.55, 0.0), bx(0.13, 0.03, 0.72, dark, sx * 0.39, 0.71, 0.0))
  for (const [x, z] of [[-0.33, -0.3], [0.33, -0.3], [-0.33, 0.32], [0.33, 0.32]]) p.push(cy(0.018, 0.26, '#d9dcd6', x, 0.13, z, 6))
  return p
}

function buildLobby(s, g, sun) {
  const { w, h } = ROOMS.b23f1
  const X = w / 2
  const N = -ROOMS.b23f1.d / 2 // back wall
  const F = B23_F1.front // the glass front
  const zm = (N + F) / 2
  // timber floor: long boards running to the door, a few gone dark, a few bleached by the window
  const boards = ['#9a6a44', '#8c5e3c', '#a57550', '#7e5436', '#b08058']
  let k = 7
  const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647)
  s.push(quad(w, F - N, '#94643f', 0, 0.004, zm))
  for (let x = -X + 0.11; x < X; x += 0.22) {
    let z = N + rnd() * 1.5
    while (z < F) {
      const len = 1.2 + rnd() * 1.8
      const z1 = Math.min(F, z + len)
      if (rnd() < 0.62) s.push(quad(0.2, z1 - z - 0.02, boards[Math.floor(rnd() * 5)], x, 0.007, (z + z1) / 2))
      z = z1
    }
  }
  // (the sun on the floor is LobbySun below: the real window shapes, thrown along the real sun direction)
  // the round green rug the desk stands on, worn pale where people stood
  s.push(xform(paint(new THREE.CircleGeometry(2.7, 36), '#66785f'), { rot: [-Math.PI / 2, 0, 0], scale: [1.25, 1, 1], pos: [B23_DESK.x, 0.014, B23_DESK.z + 0.9] }))
  s.push(xform(paint(new THREE.CircleGeometry(0.8, 20), '#7d8c74'), { rot: [-Math.PI / 2, 0, 0], scale: [1.9, 0.6, 1], pos: [B23_DESK.x, 0.016, B23_DESK.z + 1.75] }))
  s.push(quad(2.2, 1.2, P.tealDeep, 0, 0.014, F - 0.85)) // door mat

  // the glass front: slim white steel, a transom, the doors in the middle, a short solid return at each end
  for (let x = -7; x <= 7.01; x += 1.75) if (Math.abs(x) > 0.1) s.push(bx(0.1, h, 0.14, P.steel, x, h / 2, F - 0.07))
  for (const y of [0.08, 2.35, h - 0.08]) s.push(bx(14.1, 0.1, 0.12, P.steel, 0, y, F - 0.07))
  for (const x of [-0.95, 0.95]) s.push(bx(0.14, 2.35, 0.18, P.greyPale, x, 1.175, F - 0.09))
  s.push(bx(0.05, 2.3, 0.08, P.greyPale, 0, 1.15, F - 0.07))
  for (const x of [-0.45, 0.45]) s.push(bx(0.8, 0.06, 0.06, P.greyDark, x, 1.05, F - 0.17))
  for (const sx of [-1, 1]) s.push(bx(X - 7.05, h, 0.14, P.cream, sx * (X + 7.05) / 2, h / 2, F - 0.07))

  // back wall: brick from the slide's corner to the stair (the painted name is a Decal, Rooms.jsx), a
  // timber plinth along its foot with planting that has mostly died
  s.push(bx(11.2, h, 0.06, '#6f574c', 1.6, h / 2, N + 0.03))
  s.push(bx(9.5, 0.4, 0.45, P.steel, 0.6, 0.2, N + 0.3))
  for (let i = 0; i < 12; i++) plant(s, -3.7 + i * 0.78, N + 0.3, { h: 0.5 + (i % 3) * 0.16, r: 0.14, pot: P.steel, dry: i % 4 !== 1, y: 0.3 })
  // base boards on the plain walls
  s.push(bx(0.06, 0.16, 6.3, P.greyDark, -X + 0.04, 0.08, 0.45))
  s.push(bx(0.06, 0.16, 4.2, P.greyDark, X - 0.04, 0.08, -3.9))

  // ceiling: timber slats over a dark void, one fat duct with its hangers, a spray of globe lamps over the desk
  for (let z = N + 0.16; z < F; z += 0.32) {
    // (the slats stop short of the slide's well and the stair's opening)
    const W = B23_F1L.well
    const S = B23_F1L.flipBox(OFFICE_HOLE)
    const xa = z > S.z0 - 0.1 && z < S.z1 + 0.1 ? S.x1 + 0.1 : -X
    const xb = z > W.z0 - 0.1 && z < W.z1 + 0.1 ? W.x0 - 0.1 : X
    s.push(bx(xb - xa, 0.05, 0.2, '#a9794f', (xa + xb) / 2, h - 0.06, z))
  }
  s.push(cy(0.24, 11.0, '#c9cdc8', 0.1, h - 0.52, 1.8, 12, 0.24, [0, 0, Math.PI / 2])) // stops short of the slide's well
  for (let x = -5.4; x <= 5.0; x += 1.4) {
    s.push(cy(0.25, 0.05, '#a9aeaa', x, h - 0.52, 1.8, 12, 0.25, [0, 0, Math.PI / 2]))
    for (const dz of [-0.2, 0.2]) s.push(rod(V(x, h - 0.3, 1.8 + dz), V(x, h - 0.04, 1.8 + dz), 0.008, 0.008, P.greyDark, 4))
  }
  for (const [dx, dz, drop, r, on] of [[0, 0.3, 0.55, 0.2, 1], [-0.7, 0.9, 0.4, 0.16, 0], [0.75, 0.75, 0.68, 0.17, 0], [-0.3, 1.5, 0.7, 0.2, 1], [0.5, 1.7, 0.45, 0.15, 0], [-1.1, 0.1, 0.62, 0.17, 0], [1.3, 0.0, 0.35, 0.19, 1], [0.1, 1.0, 0.25, 0.14, 0]]) {
    const x = B23_DESK.x + dx
    const z = B23_DESK.z + 1.1 + dz
    s.push(rod(V(x, h - 0.04, z), V(x, h - drop, z), 0.006, 0.006, P.charcoal, 4))
    ;(on ? g : s).push(xform(paint(new THREE.SphereGeometry(r, 12, 9), on ? '#fff3d6' : '#e9e4d6'), { scale: [1, 1.18, 1], pos: [x, h - drop - r * 1.1, z] }))
  }

  // the desk, turned to face the door, and one stanchion still standing
  {
    const parts = []
    receptionDesk(parts)
    parts.push(cy(0.16, 0.03, P.greyDark, 1.9, 0.015, -2.6, 10), cy(0.025, 0.95, P.ochre, 1.9, 0.5, -2.6, 6), bl(0.05, P.ochre, 1.9, 0.99, -2.6))
    parts.push(cy(0.16, 0.03, P.greyDark, 1.9, 0.015, 2.6, 10), cy(0.025, 0.95, P.ochre, 2.1, 0.04, 2.3, 6, 0.025, [Math.PI / 2, 0, 0.3]))
    s.push(...onDesk(parts))
  }

  // lounge chairs: three in a row under the east wall, two facing the glass; cone tables; bright pots
  for (const [x, z, ry, c] of B23_CHAIRS) for (const p of clubChair(c)) s.push(xform(p, { rot: [0, ry, 0], pos: [x, 0, z] }))
  for (const [x, z] of B23_TABLES) {
    s.push(cy(0.2, 0.5, P.paper, x, 0.25, z, 14, 0.11))
    s.push(cy(0.36, 0.04, P.paper, x, 0.52, z, 18))
    s.push(bx(0.2, 0.012, 0.27, P.rust, x + 0.05, 0.546, z - 0.04, [0, 0.5, 0]))
  }
  s.push(xform(paint(new THREE.CircleGeometry(1.5, 24), '#b9ad8f'), { rot: [-Math.PI / 2, 0, 0], pos: [6.55, 0.013, -1.2] }))
  plant(s, -6.3, F - 0.75, { h: 1.9, r: 0.34, pot: '#d8b02c' })
  plant(s, -5.3, F - 0.6, { h: 1.2, r: 0.26, pot: '#2f5f9a', dry: true })
  plant(s, 3.6, F - 0.7, { h: 1.6, r: 0.32, pot: '#b8402f', dry: true })
  plant(s, -8.4, 2.6, { h: 2.1, r: 0.36, pot: '#d8b02c', dry: true })

  // under the stair, where the head room runs out: Julian's mop bucket and a stack of moving totes
  // (the flight climbs north from its foot near the glass: the tall end is at the back)
  for (const [x, z, n, c] of [[-8.5, -3.2, 3, P.blue], [-8.45, -4.05, 2, P.blue], [-8.5, -2.2, 1, P.greyPale]]) {
    for (let i = 0; i < n; i++) {
      s.push(bx(0.62, 0.3, 0.44, c, x, 0.16 + i * 0.33, z, [0, i * 0.07, 0]))
      s.push(bx(0.66, 0.035, 0.48, P.ochre, x, 0.325 + i * 0.33, z, [0, i * 0.07, 0]))
    }
  }
  s.push(cy(0.17, 0.3, P.ochre, -7.55, 0.15, -2.6, 10, 0.2))
  s.push(rod(V(-7.55, 0.05, -2.6), V(-7.95, 1.35, -2.45), 0.014, 0.014, P.wood, 5))
  s.push(bx(0.26, 0.05, 0.1, P.greyPale, -7.54, 0.06, -2.6, [0, 0.3, 0]))

  // the mat the slide lands on: faded, scuffed thin in the middle
  const [mx, mz] = f1Office(...B23_SLIDE.mat) // (office-local → lobby-local: the same map both ways)
  s.push(bx(1.7, 0.05, 1.3, P.tealDeep, mx, 0.03, mz))
  s.push(bx(1.5, 0.052, 1.1, P.tealPale, mx, 0.032, mz))
  s.push(bx(0.7, 0.054, 0.55, '#a9c0b6', mx + 0.25, 0.033, mz, [0, 0.1, 0]))

  // leaves blown in under the door over eleven autumns
  leaves(s, 0.4, F - 1.6, 24, 3.2, 31)
  leaves(s, -2.4, F - 3.2, 9, 3, 32)
}

// Sunlight on the lobby floor (user 12-19: the flat cream slabs "looked fake, make it real light").
// Every pane of the glass front is thrown onto the floor along the sun's real direction (the eased one
// the sky uses, so the patches swing and lengthen with the day): mullions, transom and door frame leave
// their shadows, the edges soften with the height they fall from, and the pots, chairs and the cone table
// by the glass cut their own shadows out. It is light added to the floor, so boards, rug, mat and leaves
// show through it. No sun in the south, at night or in thick smoke: no patches.
const SUN_PX = 48 // texture pixels per metre
const SUN_BLOCKS = [[-6.3, 2.85, 0.3, 0.6], [-5.3, 3.0, 0.24, 0.5], [3.6, 2.9, 0.29, 0.55], [5.9, -1.7, 0.4, 0.85], [7.2, -1.8, 0.4, 0.85], [6.55, -0.75, 0.34, 0.54], [1.9, 2.6, 0.15, 0.04], [7.5, 1.8, 1.3, 3.0]]

function paintSun(g, W, H, dir) {
  const { w, h } = ROOMS.b23f1
  const N = -ROOMS.b23f1.d / 2
  const F = B23_F1.front
  g.globalCompositeOperation = 'source-over'
  g.clearRect(0, 0, W, H)
  if (dir.z < 0.04 || dir.y < 0.06) return false
  const X = (x) => (x + w / 2) * SUN_PX
  const Z = (z) => (z - N) * SUN_PX
  // where a point at height y on the glass line lands
  const kx = -dir.x / dir.y
  const kz = -dir.z / dir.y
  const cols = []
  for (let x = -7; x < 6.99; x += 1.75) {
    if (x < 0 && x + 1.75 > 0) cols.push([x + 0.05, -1.02], [-0.88, -0.025], [0.025, 0.88], [1.02, x + 1.7]) // the bay with the doors
    else cols.push([x + 0.05, x + 1.7])
  }
  const rows = [[0.13, 2.3], [2.4, h - 0.13]]
  // the sun is a disc: eight samples across it give the penumbra, sharp at the sill, soft from the transom
  const S = 8
  g.fillStyle = `rgba(255,255,255,${1 / S})`
  g.globalCompositeOperation = 'lighter'
  for (let i = 0; i < S; i++) {
    const a = (i / S) * Math.PI * 2
    const jx = kx + Math.cos(a) * 0.035
    const jz = kz + Math.sin(a) * 0.035
    for (const [x0, x1] of cols) for (const [y0, y1] of rows) {
      const door = x0 > -1 && x1 < 1
      const ya = door && y0 < 1 ? [[y0, 1.02], [1.08, y1]] : [[y0, y1]] // the push bars
      for (const [a0, a1] of ya) {
        if (door && a0 > 2.35) continue
        g.beginPath()
        g.moveTo(X(x0 + a0 * jx), Z(F + a0 * jz))
        g.lineTo(X(x1 + a0 * jx), Z(F + a0 * jz))
        g.lineTo(X(x1 + a1 * jx), Z(F + a1 * jz))
        g.lineTo(X(x0 + a1 * jx), Z(F + a1 * jz))
        g.closePath()
        g.fill()
      }
    }
    if (i === 0) {
      // the door's transom light, one pane across the bay
      g.beginPath()
      g.moveTo(X(-0.88 + 2.4 * jx), Z(F + 2.4 * jz)); g.lineTo(X(0.88 + 2.4 * jx), Z(F + 2.4 * jz))
      g.lineTo(X(0.88 + (h - 0.13) * jx), Z(F + (h - 0.13) * jz)); g.lineTo(X(-0.88 + (h - 0.13) * jx), Z(F + (h - 0.13) * jz))
      g.closePath()
      g.fillStyle = 'rgba(255,255,255,1)'
      g.globalAlpha = 1
      g.fill()
      g.fillStyle = `rgba(255,255,255,${1 / S})`
    }
  }
  // what stands in the light throws its shadow: the footprint swept from the floor to its top
  g.globalCompositeOperation = 'destination-out'
  for (const [bx0, bz0, r, top] of SUN_BLOCKS) {
    for (let k = 0; k <= 6; k++) {
      const y = (top * k) / 6
      g.globalAlpha = k === 0 ? 1 : 0.55
      g.beginPath()
      g.ellipse(X(bx0 + y * kx), Z(bz0 + y * kz), r * SUN_PX * (1 - 0.12 * (k / 6)), r * SUN_PX * (1 - 0.12 * (k / 6)), 0, 0, 6.3)
      g.fill()
    }
  }
  g.globalAlpha = 1
  // light dies away into the room a little (haze, and the eye)
  const fade = g.createLinearGradient(0, Z(F), 0, Z(F - 9))
  fade.addColorStop(0, 'rgba(0,0,0,0)')
  fade.addColorStop(1, 'rgba(0,0,0,0.6)')
  g.fillStyle = fade
  g.fillRect(0, 0, W, H)
  g.globalCompositeOperation = 'source-over'
  return true
}

function LobbySun() {
  const { w } = ROOMS.b23f1
  const N = -ROOMS.b23f1.d / 2
  const F = B23_F1.front
  const d = F - N
  const mat = useRef()
  const last = useRef(new THREE.Vector3())
  const { tex, g, W, H } = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = Math.round(w * SUN_PX)
    c.height = Math.round(d * SUN_PX)
    const t = new THREE.CanvasTexture(c)
    t.flipY = false
    return { tex: t, g: c.getContext('2d'), W: c.width, H: c.height }
  }, [])
  const geo = useMemo(() => {
    // u runs with x, v with z (v 0 at the back wall)
    const gm = new THREE.PlaneGeometry(w, d)
    gm.rotateX(-Math.PI / 2)
    const uv = gm.attributes.uv
    const pos = gm.attributes.position
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getZ(i) / d + 0.5)
    gm.translate(0, 0.06, (N + F) / 2)
    return gm
  }, [])
  useFrame(() => {
    const m = mat.current
    if (!m) return
    const dir = SKY_NOW.dir
    if (last.current.distanceToSquared(dir) > 1e-5) {
      last.current.copy(dir)
      // (lobby-local +z is the real south whichever way the room is drawn: the sun's world direction as it is)
      m.userData.lit = paintSun(g, W, H, dir)
      tex.needsUpdate = true
    }
    const smoke = Math.min(1, (useGame.getState().smoke || 0) / 4)
    const night = THREE.MathUtils.smoothstep(SKY_NOW.veilA, 0.3, 0.7)
    // warm white at noon, amber when the sun is low
    const low = 1 - THREE.MathUtils.smoothstep(dir.y, 0.2, 0.7)
    m.color.set('#fff0cf').lerp(_amber, low)
    m.opacity = m.userData.lit ? (0.36 + 0.06 * low) * (1 - night) * (1 - smoke * 0.75) : 0
    m.visible = m.opacity > 0.005
  })
  return (
    <mesh geometry={geo} renderOrder={2}>
      <meshBasicMaterial ref={mat} map={tex} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
  )
}
const _amber = new THREE.Color('#ffb060')

export const B23LobbyDecor = () => (
  <>
    <Decor build={buildLobby} seed={23} />
    <LobbySun />
  </>
)

// ---------------------------------------------------------------------------- the slide
// An open stainless trough (Shuyang's reference photo 12-14: open top, rolled lip, slim posts, a tight
// curve down through the floor), swept along B23_SLIDE.path. Seen from above it turns clockwise, so
// the middle of the spiral is on the rider's right and the outer wall, on the left, stands higher.
const TR = 0.4
const OUT = -1.62 // how far the wall wraps round, outer (left) side, radians from the bottom
const INN = 1.12

function sample() {
  const curve = new THREE.CatmullRomCurve3(B23_SLIDE.path.map((p) => V(...p)), false, 'centripetal')
  const n = 180
  const up = V(0, 1, 0)
  const out = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const p = curve.getPoint(t)
    const T = curve.getTangent(t)
    const S = T.clone().cross(up).normalize()
    const U = S.clone().cross(T).normalize()
    out.push({ p, S, U, T })
  }
  return out
}

function troughGeo(frames) {
  const seg = 18
  const pos = []
  const col = []
  const idx = []
  const base = new THREE.Color()
  const lerp = (a, b, k) => base.set(a).lerp(new THREE.Color(b), k)
  frames.forEach(({ p, S, U }, i) => {
    // the run-in and the run-out are shallower than the turns
    const k = Math.min(1, i / 14, (frames.length - 1 - i) / 14)
    const a0 = -1.2 + (OUT + 1.2) * k
    const a1 = 1.12 + (INN - 1.12) * k
    const seam = i % 15 === 7 ? 0.78 : 1
    for (let j = 0; j <= seg; j++) {
      const a = a0 + ((a1 - a0) * j) / seg
      const v = p.clone().addScaledVector(S, Math.sin(a) * TR).addScaledVector(U, TR - Math.cos(a) * TR)
      pos.push(v.x, v.y, v.z)
      // brushed steel in flat bands: a dull seat, bright flanks, a white streak high on the outer wall
      const f = Math.abs(a)
      const c = f < 0.3 ? lerp('#9aa3a3', '#b9c1c0', f / 0.3) : f < 0.8 ? lerp('#b9c1c0', '#e6ebe8', (f - 0.3) / 0.5) : f < 1.1 ? lerp('#e6ebe8', '#ffffff', (f - 0.8) / 0.3) : lerp('#dfe5e3', '#aab3b3', Math.min(1, (f - 1.1) / 0.5))
      col.push(c.r * seam, c.g * seam, c.b * seam)
    }
  })
  for (let i = 0; i < frames.length - 1; i++) {
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j
      const b = a + seg + 1
      idx.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

function frameGeo(frames) {
  const s = []
  const [cx, cz] = B23_SLIDE.centre
  const steel = '#dfe2da'
  const dark = '#8f9692'
  // rolled lips along both edges
  const edge = (side) => frames.map(({ p, S, U }, i) => {
    const k = Math.min(1, i / 14, (frames.length - 1 - i) / 14)
    const a = side < 0 ? -1.2 + (OUT + 1.2) * k : 1.12 + (INN - 1.12) * k
    return p.clone().addScaledVector(S, Math.sin(a) * TR).addScaledVector(U, TR - Math.cos(a) * TR)
  })
  s.push(pipe(edge(-1), 0.026, '#f4f4ec', 180, 6))
  s.push(pipe(edge(1), 0.026, '#f4f4ec', 180, 6))
  // one slim mast up the middle of the spiral, an arm out to a saddle under the trough every quarter turn
  s.push(cy(0.055, -B23_F1.y + 0.9, steel, cx, B23_F1.y / 2 + 0.45, cz, 10))
  s.push(cy(0.16, 0.02, dark, cx, B23_F1.y + 0.01, cz, 12))
  s.push(bl(0.07, steel, cx, 0.9, cz))
  for (let i = 22; i < frames.length - 16; i += 16) {
    const { p, S, U } = frames[i]
    const under = p.clone().addScaledVector(U, -0.03).addScaledVector(S, 0.12)
    s.push(rod(V(cx, under.y - 0.08, cz), under, 0.024, 0.02, steel, 6))
    s.push(xform(paint(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 8), dark), { pos: [under.x, under.y, under.z] }))
  }
  // two short posts under the run-out, one under the entry
  for (const i of [frames.length - 3, frames.length - 12]) {
    const { p } = frames[i]
    s.push(rod(V(p.x, B23_F1.y, p.z), V(p.x, p.y - 0.01, p.z), 0.022, 0.022, steel, 6))
    s.push(cy(0.09, 0.015, dark, p.x, B23_F1.y + 0.008, p.z, 10))
  }

  // the well in the 2F floor: slab edge, a steel guard rail on the two open sides, a gate bar at the entry
  const { x0, x1, z0, z1 } = B23_F1.well
  s.push(bx(0.06, 0.2, z1 - z0, P.greyPale, x1 + 0.03, -0.1, (z0 + z1) / 2))
  s.push(bx(x1 - x0, 0.2, 0.06, P.greyPale, (x0 + x1) / 2, -0.1, z1 + 0.03))
  s.push(bx(x1 - x0, 0.2, 0.06, P.greyPale, (x0 + x1) / 2, -0.1, z0 - 0.03))
  const gate = x0 + 0.92 // the rail starts here; west of it is the way in
  const rail = [V(gate, 0, z1 + 0.04), V(x1 + 0.04, 0, z1 + 0.04), V(x1 + 0.04, 0, z0)]
  for (let k = 0; k < 2; k++) {
    const a = rail[k]
    const b = rail[k + 1]
    const n = Math.round(a.distanceTo(b) / 0.52)
    for (let i = 0; i <= n; i++) {
      const q = a.clone().lerp(b, i / n)
      s.push(rod(q, q.clone().setY(1.02), 0.016, 0.016, steel, 5))
    }
    for (const y of [1.02, 0.55, 0.12]) s.push(rod(a.clone().setY(y), b.clone().setY(y), y > 1 ? 0.026 : 0.012, y > 1 ? 0.026 : 0.012, y > 1 ? P.ochre : steel, 5))
  }
  // the grab bar you duck under to sit down, and the post the sign is bolted to
  s.push(rod(V(x0 + 0.04, 0, z1 + 0.04), V(x0 + 0.04, 1.32, z1 + 0.04), 0.02, 0.02, steel, 6))
  s.push(rod(V(gate, 1.02, z1 + 0.04), V(gate, 1.32, z1 + 0.04), 0.02, 0.02, steel, 6))
  s.push(rod(V(x0 + 0.04, 1.32, z1 + 0.04), V(gate, 1.32, z1 + 0.04), 0.024, 0.024, P.rust, 6))
  s.push(bx(0.62, 0.36, 0.02, P.greyDark, gate + 0.42, 1.3, z1 + 0.075))
  // a step plate at the lip so the carpet does not fray
  s.push(bx(0.9, 0.012, 0.16, dark, x0 + 0.46, 0.007, z1 + 0.1))
  return fuse(s, { jitter: 0.012, seed: 77 })
}

const troughMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.25, side: THREE.DoubleSide })
const frameMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.15, flatShading: true })

// where the sign hangs (office-local): on the rail beside the way in, facing south
export const B23_SLIDE_SIGN = [B23_F1.well.x0 + 1.34, 1.3, B23_F1.well.z1 + 0.09]

export function B23Slide() {
  const { trough, frame } = useMemo(() => {
    const f = sample()
    return { trough: troughGeo(f), frame: frameGeo(f) }
  }, [])
  return (
    <>
      <mesh geometry={trough} material={troughMat} castShadow receiveShadow />
      <mesh geometry={frame} material={frameMat} castShadow />
      <Decal art="slideSign" p={B23_SLIDE_SIGN} s={[0.58, 0.32]} glow={0.2} />
    </>
  )
}
