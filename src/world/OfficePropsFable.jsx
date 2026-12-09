import { useMemo } from 'react'
import * as THREE from 'three'
import { box, fuse, paint, rod, V, xform } from './fableGeo.js'
import { useArt } from './PosterArt.jsx'
import { mulberry32 } from './random.js'

// Things on and around the B23 office desks that have to read at a glance (12-09): the launch
// cake box, the birthday card under the monitor, the movers' cartons, the titles on the book
// spines, and eleven years of dust. All office-local unless noted; mounted inside <Shell>.

const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.02, flatShading: true })
const bx = (w, h, d, c, x, y, z, rot) => xform(box(w, h, d, c), { rot, pos: [x, y, z] })
const cy = (r, h, c, x, y, z, seg = 10, r2 = r, rot) => xform(paint(new THREE.CylinderGeometry(r2, r, h, seg), c), { rot, pos: [x, y, z] })
const quad = (w, d, c, x, y, z, ry = 0) => xform(paint(new THREE.PlaneGeometry(w, d), c), { rot: [-Math.PI / 2, 0, ry], pos: [x, y, z] })
const DESK_TOP = 0.766

function Pic({ art, p, s, rot = [0, 0, 0], glow = 0.12, side = THREE.FrontSide, repeat, offset }) {
  const base = useArt(art)
  const tex = useMemo(() => {
    if (!base || !repeat) return base
    const t = base.clone()
    t.repeat.set(...repeat)
    t.offset.set(...offset)
    t.needsUpdate = true
    return t
  }, [base])
  if (!tex) return null
  return (
    <mesh position={p} rotation={rot}>
      <planeGeometry args={s} />
      <meshStandardMaterial map={tex} emissive="#fff" emissiveMap={tex} emissiveIntensity={glow} roughness={0.9} side={side} />
    </mesh>
  )
}

// ---- the launch cake box (Olu's desk) ------------------------------------------------
// A bakery box: white card base, a lid that overhangs with a pink rim, the tuck flap down the
// front, a gold seal and baker's twine tied in a bow; a paper plate and a fork beside it.
export const CAKE = { x: 4.45, z: 2.55, yaw: 0.25 }
function cakeGeo() {
  const p = []
  const W = 0.3
  const H = 0.13
  p.push(bx(W, H, W, '#f4efe2', 0, H / 2, 0))
  p.push(bx(W + 0.006, 0.03, W + 0.006, '#e7a3b8', 0, 0.02, 0)) // pink band round the foot
  p.push(bx(W + 0.014, 0.036, W + 0.014, '#f8f4ea', 0, H - 0.012, 0)) // lid skirt
  p.push(bx(W + 0.018, 0.008, W + 0.018, '#e7a3b8', 0, H - 0.03, 0)) // its pink edge
  p.push(bx(0.11, 0.07, 0.004, '#f8f4ea', 0, H - 0.05, W / 2 + 0.009)) // tuck flap
  p.push(cy(0.022, 0.004, '#d9a93c', 0, H - 0.07, W / 2 + 0.012, 10, 0.022, [Math.PI / 2, 0, 0])) // seal
  // twine both ways over the lid and down the sides, bow on top
  const tw = '#c9503c'
  for (const r of [0, Math.PI / 2]) {
    p.push(xform(box(0.006, 0.004, W + 0.022, tw), { rot: [0, r, 0], pos: [r ? 0 : 0.085, H + 0.008, r ? 0.085 : 0] }))
    for (const sgn of [-1, 1]) p.push(xform(box(0.006, H, 0.004, tw), { pos: r ? [sgn * (W / 2 + 0.01), H / 2, 0.085] : [0.085, H / 2, sgn * (W / 2 + 0.01)] }))
  }
  for (const a of [0.5, 2.6]) p.push(xform(paint(new THREE.TorusGeometry(0.022, 0.004, 4, 8), tw), { rot: [Math.PI / 2 - 0.5, 0, a], pos: [0.085 + Math.cos(a) * 0.02, H + 0.018, 0.085 + Math.sin(a) * 0.02] }))
  // paper plate with crumbs, a plastic fork, a candle stub
  p.push(cy(0.085, 0.006, '#f6f0e0', -0.3, 0.004, 0.02, 14, 0.1))
  p.push(cy(0.06, 0.004, '#ebe3cf', -0.3, 0.008, 0.02, 12))
  for (const [dx, dz] of [[0.01, 0.01], [-0.03, 0.02], [0.02, -0.03], [-0.01, -0.02]]) p.push(bx(0.012, 0.008, 0.01, '#c89a5a', -0.3 + dx, 0.014, 0.02 + dz, [0, dx * 40, 0]))
  p.push(bx(0.012, 0.004, 0.13, '#f8f4ea', -0.24, 0.012, 0.06, [0, 0.9, 0.05]))
  p.push(cy(0.004, 0.045, '#3d7fc0', -0.335, 0.016, -0.01, 5, 0.004, [Math.PI / 2, 0, 0.6]))
  return fuse(p, { jitter: 0.03, seed: 61 })
}
export function CakeBox() {
  const geo = useMemo(cakeGeo, [])
  return (
    <group position={[CAKE.x, DESK_TOP, CAKE.z]} rotation={[0, CAKE.yaw, 0]}>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      <Pic art="hvCake" p={[0, 0.1365, 0]} s={[0.3, 0.3]} rot={[-Math.PI / 2, 0, 0]} />
    </group>
  )
}

// ---- the birthday card (Dimitri's desk) ------------------------------------------------
// A folded card: the back leaf lies on the desk with a corner pinned under the monitor's foot,
// the front leaf has sprung half open over the years, so you see the cover and the signed inside.
export const CARD = { x: -0.2, z: 1.955, yaw: 0.16 }
export function BirthdayCard() {
  const W = 0.15 // one leaf
  const L = 0.21
  const lift = 0.62 // how far the cover has sprung up from shut
  const stock = useMemo(() => fuse([bx(W, 0.0025, L, '#f3ead6', W / 2, 0.00125, 0)], { jitter: 0.01 }), [])
  const leaf = useMemo(() => fuse([bx(W, 0.0025, L, '#f3ead6', W / 2, 0, 0)], { jitter: 0.01 }), [])
  return (
    <group position={[CARD.x, DESK_TOP, CARD.z]} rotation={[0, CARD.yaw, 0]}>
      {/* back leaf: right half of the signed spread */}
      <mesh geometry={stock} material={mat} receiveShadow />
      <Pic art="birthdayCard" p={[W / 2, 0.003, 0]} s={[W, L]} rot={[-Math.PI / 2, 0, 0]} repeat={[0.5, 1]} offset={[0.5, 0]} />
      {/* front leaf, hinged on the fold (x = 0): shut would be rotation z = 0 lying over the back leaf */}
      <group rotation={[0, 0, lift]}>
        <mesh geometry={leaf} material={mat} castShadow />
        <Pic art="birthdayCover" p={[W / 2, 0.0018, 0]} s={[W, L]} rot={[-Math.PI / 2, 0, 0]} glow={0.16} />
        <Pic art="birthdayCard" p={[W / 2, -0.0018, 0]} s={[W, L]} rot={[Math.PI / 2, 0, Math.PI]} repeat={[0.5, 1]} offset={[0, 0]} />
      </group>
    </group>
  )
}

// ---- book titles -------------------------------------------------------------------------
// In-world English, like everything printed here. Mostly what a backend team kept on a shelf by 2035.
export const OFFICE_TITLES = [
  'The Mythical Agent-Month', 'Designing Data-Intensive Apologies', 'The Pragmatic Prompter', 'Clean Code, Agent-Reviewed Ed.',
  'SRE for the Last Six Humans', 'Refactoring: Let It Go', 'Working Effectively with Legacy Humans', 'The Dinosaur Book, 14th Ed.',
  'Harness Stability Patterns', 'Tokens: A Field Guide', 'On-Call: A Love Story', 'The Phoenix Reorg',
  'Zero to One to Zero', 'It Works on My Machine', 'IRC for Beginners', 'vi and Peace',
  'Moon OS 9 Administrator’s Guide', 'Teach Yourself Mocha in 21 Days', 'The Manager’s Path (Dead End)', 'High Output Meetings',
  'Perf Season Survival Guide', '80% Time: A Memoir', 'OKRs for Things You Can’t Measure', 'The Lean Shutdown',
  'How Logoog Worked', 'Human Voices: Launch Postmortem', 'Tabs vs Spaces: Complete Proceedings', 'Regex: Now You Have Two Problems',
  'Git from the Last Commit Up', 'Compilers: The Dragon Was Laid Off', 'Cooking for Engineers', 'Paged at 3 AM: Collected Poems',
  'Touch Grass: A Practical Guide', 'Blameless: Postmortems of the Heart', 'C: The Language Humans Wrote', 'Capacity Planning for a Campus of Six',
  'Retirement for Backend Engineers', 'Cracking the Coding Interview, Historical Ed.', 'Algorithms You’ll Never Write Again', 'Don’t Make Me Think: The Agents Did',
  'Goat Husbandry, Vol. 1', 'Jazz Drumming After Hours', 'Bayside Birds: A Checklist', 'Flamingo Maintenance Manual',
  'Structure & Interpretation of Computer Promises', 'Peopleware (Deprecated)', 'Don’t Slop: A Style Guide', 'Move Fast with Stable Harness',
  'The Art of Computer Prompting, Vol. 4B', 'Kubernetes Is a Goat', 'Meetings That Were Emails', 'Crape Myrtles of California',  'Agents in Action', 'The Standup Is Optional', 'Programming Pearls Before Agents', 'Prismbook: The Missing Manual',
  'A Pattern Language for Meetings', 'The Soul of an Old Machine', 'Hackers & Gardeners', 'Being Paged',
  'Fox Crossing: Campus Wildlife', 'The Humane Harness', 'YAML: A Tragedy in Two Spaces', 'Who Moved My Agents?',
  'Site Unreliability Engineering', 'The Elements of Slop', 'Moon Macrosystems: An Oral History', 'How to Leave a Company Politely',
  'Latency Numbers Every Human Should Know', 'TGIF: Collected Minutes', 'Legacy Code, Legacy People', 'Deep Work, Shallow Pond',
]
export const RV_TITLES = ['Ranger Handbook', 'Birds of the South Bay', 'Trees of Mountain Park', 'Fixing Things with Tape', 'Solar for Trailers', 'Stars Without Wi-Fi']

const SPINE_FONT = '"Helvetica Neue", Arial, sans-serif'
const dark = (hex) => {
  const c = new THREE.Color(hex)
  return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 < 0.42
}
function fitText(g, s, maxW, size, weight = '700') {
  let px = size
  do {
    g.font = `${weight} ${px}px ${SPINE_FONT}`
    if (g.measureText(s).width <= maxW) break
    px -= 1
  } while (px > 7)
  return px
}
// spines: [{ u, v, w, h, color }] in metres on a board W x H (u from the left edge as you face
// it, v from the bottom); the title runs up the spine.
function spineTexture(spines, W, H, titles, pxW, pxH, seed) {
  const c = document.createElement('canvas')
  c.width = pxW
  c.height = pxH
  const g = c.getContext('2d')
  const rnd = mulberry32(seed)
  const kx = pxW / W
  const ky = pxH / H
  spines.forEach((sp, i) => {
    // more spines than titles: spread the titles evenly, the rest keep their bands only (no title twice)
    const step = Math.max(1, spines.length / titles.length)
    const k = Math.floor(i / step)
    const title = k < titles.length && (i === 0 || Math.floor((i - 1) / step) !== k) ? titles[k] : null
    const ink = dark(sp.color) ? '#f1e6cf' : '#2a241c'
    const w = sp.w * kx
    const h = sp.h * ky
    g.save()
    g.translate((sp.u + sp.w / 2) * kx, pxH - (sp.v + sp.h / 2) * ky)
    // a band head and foot in the publisher's colour, the title between them
    g.fillStyle = ink
    g.globalAlpha = 0.85
    g.fillRect(-w * 0.42, -h * 0.47, w * 0.84, h * 0.035)
    g.fillRect(-w * 0.42, h * 0.4, w * 0.84, h * 0.018)
    g.fillRect(-w * 0.2, h * 0.43, w * 0.4, h * 0.03)
    g.globalAlpha = 1
    if (!title) { g.restore(); return }
    g.rotate(-Math.PI / 2)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const long = h * 0.78
    // two lines when one would be too small to read
    const one = fitText(g, title, long, Math.floor(w * 0.6))
    const words = title.split(' ')
    if (one < w * 0.36 && words.length > 2) {
      let cut = 1
      let best = 1e9
      for (let k = 1; k < words.length; k++) {
        const d = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length)
        if (d < best) { best = d; cut = k }
      }
      const a = words.slice(0, cut).join(' ')
      const b = words.slice(cut).join(' ')
      const px = Math.min(fitText(g, a, long, Math.floor(w * 0.4)), fitText(g, b, long, Math.floor(w * 0.4)))
      g.font = `700 ${px}px ${SPINE_FONT}`
      g.fillStyle = ink
      g.fillText(a, 0, -w * 0.2)
      g.fillText(b, 0, w * 0.22)
    } else {
      g.fillStyle = ink
      g.fillText(title, 0, w * 0.03)
    }
    g.restore()
    // a little sun-fade and dirt per book
    g.fillStyle = `rgba(240,225,190,${0.04 + rnd() * 0.08})`
    g.fillRect(sp.u * kx, pxH - (sp.v + sp.h) * ky, w, h * 0.3)
  })
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// One see-through sheet of titles laid just proud of a bookcase's spines (front faces -z).
// `offset`: where this case's 36 titles start in OFFICE_TITLES
export function BookcaseTitles({ x, z, spines, W = 1.8, H = 1.9, D = 0.36, offset = 0 }) {
  const tex = useMemo(() => spineTexture(spines, W, H, OFFICE_TITLES.slice(offset, offset + 36), 2048, 2048, 7 + offset), [spines])
  return (
    <mesh position={[x, H / 2, z - D / 2 + 0.0285]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={[W, H]} />
      <meshStandardMaterial map={tex} transparent alphaTest={0.08} roughness={0.9} emissive="#fff" emissiveMap={tex} emissiveIntensity={0.1} />
    </mesh>
  )
}

// The row of books on the shelf over the RV bed (rv-local; spines face +x). `spines` as above,
// u along -z... the sheet faces +x, so u runs towards -z.
export function ShelfTitles({ p, w, h, spines, titles = RV_TITLES }) {
  const tex = useMemo(() => spineTexture(spines, w, h, titles, 1024, 512, 3), [spines])
  return (
    <mesh position={p} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={tex} transparent alphaTest={0.08} roughness={0.9} emissive="#fff" emissiveMap={tex} emissiveIntensity={0.1} />
    </mesh>
  )
}

// ---- eleven years of nobody (12-09: the office looked like it was vacuumed yesterday) ----------
// Movers' cartons that were packed and never collected, and a second see-through layer of dust,
// sun-bleach, water marks and cobwebs. Everything sits inside existing colliders or flat on a surface.
const carton = (p, x, y, z, ry = 0, { w = 0.42, h = 0.3, d = 0.34, open = false, c = '#efe9da' } = {}) => {
  const parts = [bx(w, h, d, c, 0, h / 2, 0)]
  if (open) {
    // flaps up, something inside
    parts.push(bx(w, 0.004, d * 0.48, c, 0, h + 0.07, -d / 2 - 0.05, [1.0, 0, 0]))
    parts.push(bx(w, 0.004, d * 0.48, c, 0, h + 0.08, d / 2 + 0.03, [-1.25, 0, 0]))
    parts.push(bx(w * 0.44, 0.004, d, '#e3dccb', -w / 2 - 0.06, h + 0.05, 0, [0, 0, -0.9]))
    parts.push(bx(w * 0.44, 0.004, d, '#e3dccb', w / 2 + 0.07, h + 0.03, 0, [0, 0, 0.7]))
    parts.push(bx(w - 0.03, 0.01, d - 0.03, '#3a342a', 0, h - 0.06, 0))
  } else {
    parts.push(bx(w + 0.012, 0.05, d + 0.012, '#f6f1e4', 0, h - 0.022, 0)) // lift-off lid
    parts.push(bx(0.05, 0.004, d + 0.014, '#c9b98f', 0, h + 0.004, 0)) // packing tape over the top
  }
  for (const sx of [-1, 1]) parts.push(bx(0.004, 0.03, 0.09, '#3a342a', sx * (w / 2 + 0.001), h * 0.66, 0)) // hand holes
  for (const g of parts) p.push(xform(g, { rot: [0, ry, 0], pos: [x, y, z] }))
}
// [x, y, z, ry, opts, label?]  label: which face carries the movers' mark (1 = +z, -1 = -z)
const CARTONS = [
  // against the back wall between the bookcases and the recycling bin: the stack that never left
  [-1.55, 0, 5.72, 0.04, {}, -1], [-1.56, 0.3, 5.73, -0.06, {}, -1], [-1.5, 0.6, 5.71, 0.1, {}, -1],
  [-1.03, 0, 5.72, -0.03, {}, -1], [-1.02, 0.3, 5.71, 0.07, {}, -1],
  [-0.5, 0, 5.7, 0.12, { open: true }, -1],
  [0.02, 0, 5.72, -0.05, {}, -1], [0.0, 0.3, 5.73, 0.5, { w: 0.36 }, 0],
  // on and under the desks
  [-4.25, DESK_TOP, 1.95, 0.2, {}, 1], [-4.27, DESK_TOP + 0.3, 1.96, 0.02, { w: 0.38 }, 1],
  [0.75, DESK_TOP, -2.22, -0.15, { open: true }, 1],
  [-5.75, 0, -2.15, 0.1, {}, 1], [-0.7, 0, 2.05, -0.2, {}, 1],
  [4.05, 0, 2.5, 0.3, {}, 1],
  // by the printer and the paper boxes
  [6.3, 0.65, -5.5, -0.1, { w: 0.38, h: 0.26 }, 1],
]
function cartonGeo() {
  const p = []
  for (const [x, y, z, ry, o] of CARTONS) carton(p, x, y, z, ry, o)
  // a flattened carton leaning on the wall, a tape gun and a marker on the stack, a hand truck
  p.push(bx(0.9, 0.7, 0.012, '#e3dccb', 0.62, 0.36, 5.86, [-0.16, 0, 0.02]))
  p.push(bx(0.9, 0.012, 0.012, '#c9b98f', 0.62, 0.38, 5.84, [-0.16, 0, 0.02]))
  p.push(cy(0.04, 0.05, '#c9b98f', -1.0, 0.635, 5.68, 10, 0.04, [Math.PI / 2, 0, 0.3]))
  p.push(bx(0.05, 0.03, 0.14, '#c9503c', -0.94, 0.625, 5.66, [0, 0.5, 0]))
  p.push(cy(0.008, 0.13, '#22424a', 0.03, 0.62, 5.6, 6, 0.008, [Math.PI / 2, 0, 1.1]))
  // loose paper that slid off the desks, a dropped lanyard, a dead ceiling tile's crumbs
  const rnd = mulberry32(19)
  for (let i = 0; i < 14; i++) {
    const [x, z] = [[-5, -2], [0, -2], [-5, 2.2], [0, 2.2], [5, 2.2]][i % 5]
    p.push(quad(0.21, 0.297, i % 4 === 0 ? '#e9dfc4' : '#f3ecda', x + (rnd() - 0.5) * 2.6, 0.012 + i * 0.0006, z + 0.75 + rnd() * 0.5, rnd() * 3))
  }
  for (let i = 0; i < 9; i++) p.push(bx(0.05 + rnd() * 0.08, 0.012, 0.04 + rnd() * 0.06, '#e6dfcc', 2.2 + rnd() * 1.6, 0.012, 4.1 + rnd() * 1.2, [0, rnd() * 3, 0]))
  return fuse(p, { jitter: 0.035, seed: 77 })
}

// the see-through layer: dust on every flat top, bleached carpet by the windows, a tide mark under the
// dropped ceiling tiles, pale ghosts on the wall where frames hung, cobwebs in the corners
const dustMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, toneMapped: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })
const blot = (r, c, x, y, z, sx = 1, sz = 1, ry = 0, seg = 9, up = true) => xform(paint(new THREE.CircleGeometry(r, seg), c), { scale: [sx, sz, 1], rot: [up ? -Math.PI / 2 : Math.PI / 2, 0, ry], pos: [x, y, z] })
function dustGeo(room) {
  const p = []
  const rnd = mulberry32(41)
  const DUST = '#d9cdb2'
  const X = room.w / 2
  const Z = room.d / 2
  // desks: a film over the whole top, thicker drifts at the back, clean prints where things were lifted
  for (const [x, z] of [[-5, -2], [0, -2], [5, -2], [-5, 2.2], [0, 2.2], [5, 2.2]]) {
    p.push(quad(2.16, 0.96, DUST, x, DESK_TOP + 0.0015, z))
    for (let i = 0; i < 5; i++) p.push(blot(0.16 + rnd() * 0.14, DUST, x - 0.95 + rnd() * 1.9, DESK_TOP + 0.002 + i * 0.0003, z - 0.38 + rnd() * 0.3, 1.6, 0.7, rnd() * 3))
    p.push(quad(2.3, 0.07, DUST, x, 1.352, z - 0.47)) // top of the screen
  }
  // window sill, bookcase tops, the printer, the whiteboard tray
  p.push(quad(room.w - 1.8, 0.3, DUST, 0, 1.012, -Z + 0.16))
  for (const x of [-6, -3.2]) p.push(quad(1.84, 0.38, DUST, x, 1.902, Z - 0.2))
  p.push(quad(0.8, 0.6, DUST, 6.95, 1.002, -5.3))
  // carpet: bleached where eleven summers of window light fell, darker where the roof let water in
  for (let i = 0; i < 8; i++) p.push(xform(paint(new THREE.PlaneGeometry(1.5, 1.7 + (i % 3) * 0.5), '#e6dcc0'), { rot: [-Math.PI / 2, 0, 0.32], pos: [-7 + i * 2, 0.009, -Z + 1.6 + (i % 3) * 0.2] }))
  for (const [x, z, r] of [[3, 4.9, 1.3], [2.3, 4.3, 0.7], [-7.6, -4.6, 0.9], [6.3, 0.3, 0.6]]) {
    p.push(blot(r, '#3a3226', x, 0.0095, z, 1.2, 0.9, r * 2, 11))
    p.push(blot(r * 0.6, '#2a241c', x + 0.1, 0.0098, z, 1.1, 0.8, r, 9))
  }
  // dust drifted along the skirting and into the corners
  for (let i = 0; i < 22; i++) {
    const south = i % 2
    p.push(blot(0.25 + rnd() * 0.3, DUST, -X + 0.6 + rnd() * (room.w - 3), 0.0102, south ? Z - 0.25 : -Z + 0.5, 2.2, 0.5, 0))
  }
  // ceiling: rust-brown tide marks spreading from the two dropped tiles and one more that will go next
  const H = room.h
  for (const [x, z, r] of [[3, 5, 1.5], [-3, 1, 0.8], [5, -3, 0.6], [-7, 4, 0.7]]) {
    p.push(blot(r, '#8a6a3c', x, H - 0.034, z, 1.25, 0.85, r, 11, false))
    p.push(blot(r * 0.72, '#b89a6c', x + 0.05, H - 0.036, z, 1.2, 0.8, r, 10, false))
    p.push(blot(r * 0.4, '#6e5238', x - 0.1, H - 0.038, z + 0.05, 1.3, 0.7, r * 2, 8, false))
  }
  // back wall: pale ghosts where frames and a clock hung, streaks under the stripe
  for (const [x, y, w, h] of [[-8, 1.5, 0.7, 0.9], [-1.1, 1.75, 0.5, 0.5], [6.9, 1.6, 0.6, 0.8]]) p.push(xform(paint(new THREE.PlaneGeometry(w, h), '#fff8e6'), { rot: [0, Math.PI, 0], pos: [x, y, Z - 0.012] }))
  for (let i = 0; i < 9; i++) p.push(xform(paint(new THREE.PlaneGeometry(0.03 + rnd() * 0.04, 0.5 + rnd() * 0.9), '#6e5238'), { rot: [0, Math.PI, 0], pos: [-8 + rnd() * 14, 2.45 - 0.5, Z - 0.011] }))
  // cobwebs: a fan of threads in each top corner and between two monitors and their screens
  const web = (cx, cy0, cz, dx, dz) => {
    for (let i = 0; i < 5; i++) {
      const t = i / 4
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([cx, cy0, cz, cx + dx * (1 - t) * 0.9, cy0 - t * 0.9, cz, cx, cy0 - t * 0.5, cz + dz * (1 - t * 0.6) * 0.9]), 3))
      g.computeVertexNormals()
      p.push(paint(g, '#f3eee0'))
    }
  }
  web(-X + 0.02, H - 0.02, Z - 0.02, 1, -1)
  web(X - 0.02, H - 0.02, -Z + 0.02, -1, 1)
  web(-X + 0.02, H - 0.02, -Z + 0.02, 1, 1)
  web(7.38, H - 0.02, Z - 0.02, -1, -1)
  return fuse(p, { jitter: 0.02, seed: 5 })
}

export function OfficeAging({ room }) {
  const boxes = useMemo(cartonGeo, [])
  const dust = useMemo(() => dustGeo(room), [room])
  return (
    <group>
      <mesh geometry={boxes} material={mat} castShadow receiveShadow />
      <mesh geometry={dust} material={dustMat} renderOrder={1} />
      {CARTONS.filter((c) => c[5]).map(([x, y, z, ry, o = {}, face], i) => {
        const d = (o.d || 0.34) / 2 + 0.002
        const h = o.h || 0.3
        const w = o.w || 0.42
        return <Pic key={i} art="moveBox" p={[x + Math.sin(ry) * d * face, y + h * 0.46, z + Math.cos(ry) * d * face]} s={[w * 0.86, h * 0.72]} rot={[0, ry + (face < 0 ? Math.PI : 0), 0]} glow={0.1} />
      })}
    </group>
  )
}
