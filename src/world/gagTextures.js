import * as THREE from 'three'

// Office wallpaper of a company where the agents did the work: posters, safety
// signs, kitchen notices and laptop stickers. Pure decoration (nothing in the
// story depends on them), English only, same flat poster look as the rest.
// posterTextures.js merges GAGS into its table, so <Decal art="..."> finds them.

const CREAM = '#f1e6cf'
const INK = '#2a241c'
const TEAL = '#3f7f8a'
const DEEP = '#22424a'
const RED = '#c9503c'
const GOLD = '#e9b44c'
const G4 = ['#3d7fc0', '#d2523c', '#e8b030', '#4f9a5a']
const SANS = '"Helvetica Neue", Arial, sans-serif'
const SERIF = 'Georgia, "Times New Roman", serif'
const HAND = '"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive'
const MONO = 'Menlo, Consolas, "Courier New", monospace'

function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

function sheet(w, h, bg) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  g.fillStyle = bg
  g.fillRect(0, 0, w, h)
  return [c, g]
}

// Outdoor weathering, 0..1: sun bleach, rain streaks down from the top edge, rust weeping from the
// corners and fixings, chipped paint, lichen, dirt splashed up from the ground. Twenty years outside.
function weatherOn(g, w, h, k, rnd, kind = 'metal') {
  const u = Math.min(w, h)
  // sun: a milky wash, stronger towards the top
  const sun = g.createLinearGradient(0, 0, 0, h)
  sun.addColorStop(0, `rgba(238,230,210,${0.34 * k})`)
  sun.addColorStop(1, `rgba(238,230,210,${0.12 * k})`)
  g.fillStyle = sun
  g.fillRect(0, 0, w, h)
  // rain streaks
  for (let i = 0; i < 26 * k; i++) {
    const x = rnd() * w
    const len = h * (0.25 + rnd() * 0.7)
    const sw = 2 + rnd() * u * 0.03
    const gr = g.createLinearGradient(0, 0, 0, len)
    const dark = rnd() < 0.6
    gr.addColorStop(0, dark ? `rgba(60,50,35,${0.22 * k})` : `rgba(240,235,220,${0.25 * k})`)
    gr.addColorStop(1, 'rgba(60,50,35,0)')
    g.fillStyle = gr
    g.fillRect(x, 0, sw, len)
  }
  if (kind === 'metal') {
    // rust from the four corners and a few spots along the edges, each with a run below it
    const spots = [[0.04, 0.05], [0.96, 0.05], [0.04, 0.95], [0.96, 0.95]]
    for (let i = 0; i < 5 * k; i++) spots.push([rnd(), rnd() < 0.5 ? rnd() * 0.08 : 1 - rnd() * 0.08])
    for (const [fx, fy] of spots) {
      const x = fx * w
      const y = fy * h
      const r = u * (0.03 + rnd() * 0.05) * (0.5 + k)
      const rg = g.createRadialGradient(x, y, 0, x, y, r)
      rg.addColorStop(0, `rgba(110,52,22,${0.75 * k})`)
      rg.addColorStop(0.6, `rgba(150,78,30,${0.4 * k})`)
      rg.addColorStop(1, 'rgba(150,78,30,0)')
      g.fillStyle = rg
      g.fillRect(x - r, y - r, r * 2, r * 2)
      const run = g.createLinearGradient(0, y, 0, y + h * 0.35)
      run.addColorStop(0, `rgba(130,66,26,${0.4 * k})`)
      run.addColorStop(1, 'rgba(130,66,26,0)')
      g.fillStyle = run
      g.fillRect(x - r * 0.25, y, r * 0.5, h * 0.35)
    }
    // chips: paint gone to primer or bare metal, mostly near the edges
    for (let i = 0; i < 30 * k; i++) {
      const e = rnd() < 0.7
      const x = e ? (rnd() < 0.5 ? rnd() * w * 0.12 : w - rnd() * w * 0.12) : rnd() * w
      const y = e && rnd() < 0.5 ? (rnd() < 0.5 ? rnd() * h * 0.12 : h - rnd() * h * 0.12) : rnd() * h
      g.fillStyle = rnd() < 0.5 ? `rgba(120,112,100,${0.7 * k})` : `rgba(96,48,22,${0.7 * k})`
      g.beginPath()
      g.ellipse(x, y, 2 + rnd() * u * 0.025, 2 + rnd() * u * 0.014, rnd() * 3, 0, 6.3)
      g.fill()
    }
  }
  // lichen and bird lime
  for (let i = 0; i < 14 * k; i++) {
    const x = rnd() * w
    const y = rnd() * h
    const r = u * (0.012 + rnd() * 0.03)
    g.fillStyle = rnd() < 0.75 ? `rgba(150,160,120,${0.4 * k})` : `rgba(235,232,220,${0.6 * k})`
    for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(x + (rnd() - 0.5) * r * 2, y + (rnd() - 0.5) * r * 2, r * (0.3 + rnd() * 0.5), 0, 6.3); g.fill() }
  }
  // fine scratches
  g.lineWidth = 1.5
  for (let i = 0; i < 24 * k; i++) {
    g.strokeStyle = `rgba(230,225,210,${0.25 * k})`
    const x = rnd() * w
    const y = rnd() * h
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * u * 0.4, y + (rnd() - 0.5) * u * 0.12); g.stroke()
  }
  // dirt thrown up from below
  const mud = g.createLinearGradient(0, h * 0.72, 0, h)
  mud.addColorStop(0, 'rgba(70,56,36,0)')
  mud.addColorStop(1, `rgba(70,56,36,${0.42 * k})`)
  g.fillStyle = mud
  g.fillRect(0, h * 0.72, w, h * 0.28)
}

function done(c, g, { seed = 1, specks = 120, edge = 0.16, bleach = 0.12, weather = 0, kind = 'metal' } = {}) {
  const rnd = rng(seed)
  const w = c.width
  const h = c.height
  if (weather) weatherOn(g, w, h, weather, rng(seed + 900), kind)
  for (let i = 0; i < specks; i++) {
    g.fillStyle = `rgba(90,75,50,${rnd() * 0.1})`
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 5, 1 + rnd() * 5)
  }
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75)
  v.addColorStop(0, 'rgba(0,0,0,0)')
  v.addColorStop(1, `rgba(70,50,25,${edge})`)
  g.fillStyle = v
  g.fillRect(0, 0, w, h)
  const b = g.createLinearGradient(w, 0, 0, h)
  b.addColorStop(0, `rgba(255,248,225,${bleach})`)
  b.addColorStop(1, 'rgba(255,248,225,0)')
  g.fillStyle = b
  g.fillRect(0, 0, w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// One line of text that shrinks until it fits maxW.
function T(g, s, x, y, size, color, { font = SANS, weight = '700', align = 'center', maxW = 0, rot = 0, alpha = 1 } = {}) {
  let px = size
  g.font = `${weight} ${px}px ${font}`
  while (maxW && g.measureText(s).width > maxW && px > 8) {
    px -= 1
    g.font = `${weight} ${px}px ${font}`
  }
  g.save()
  g.globalAlpha = alpha
  g.fillStyle = color
  g.textAlign = align
  g.translate(x, y)
  if (rot) g.rotate(rot)
  g.fillText(s, 0, 0)
  g.restore()
}

function dots(g, x, y, r) {
  G4.forEach((c, i) => {
    g.fillStyle = c
    g.beginPath(); g.arc(x + i * r * 2.6, y, r, 0, 6.3); g.fill()
  })
}

function tapeCorners(g, w) {
  g.fillStyle = 'rgba(240,228,180,0.75)'
  for (const [x, r] of [[40, -0.5], [w - 40, 0.5]]) {
    g.save(); g.translate(x, 14); g.rotate(r); g.fillRect(-34, -11, 68, 22); g.restore()
  }
}

// a sticker: rounded slab of colour with a white border
function sticker(bg, fg, lines, { w = 360, h = 150, sub = '' } = {}) {
  const [c, g] = sheet(w, h, '#f4f1e8')
  g.fillStyle = bg
  g.fillRect(10, 10, w - 20, h - 20)
  const n = lines.length
  const size = Math.min(54, (h - 50 - (sub ? 22 : 0)) / n)
  lines.forEach((l, i) => T(g, l, w / 2, h / 2 - ((n - 1) * size) / 2 + i * size + size * 0.34 - (sub ? 10 : 0), size, fg, { weight: '800', maxW: w - 50 }))
  if (sub) T(g, sub, w / 2, h - 26, 17, fg, { weight: '600', maxW: w - 50 })
  return done(c, g, { specks: 30, edge: 0.08 })
}

export const GAGS = {
  // ---- B23 (12-14): the plate at the top of the slide, the front door reader's display ----------
  slideSign() {
    const [c, g] = sheet(720, 400, '#b5533c')
    g.strokeStyle = '#f6f0e0'; g.lineWidth = 8; g.strokeRect(20, 20, 680, 360)
    T(g, 'EXPRESS', 360, 150, 118, '#f6f0e0', { weight: '900', maxW: 600 })
    T(g, '2F  →  LOBBY', 360, 232, 62, '#f3d489', { weight: '800', maxW: 600 })
    g.fillStyle = '#f6f0e0'; g.fillRect(120, 262, 480, 4)
    T(g, 'Feet first. Close your laptop.', 360, 324, 38, '#f6f0e0', { weight: '600', maxW: 620 })
    for (const [x, y] of [[44, 44], [676, 44], [44, 356], [676, 356]]) { g.fillStyle = '#7d3626'; g.beginPath(); g.arc(x, y, 9, 0, 6.3); g.fill(); g.fillStyle = '#d9d4c8'; g.beginPath(); g.arc(x - 1, y - 1, 6, 0, 6.3); g.fill() }
    return done(c, g, { seed: 2323, specks: 90, edge: 0.14, bleach: 0.12 })
  },
  // a paperback's cover, own drawing: the title only (ch3 3-1, the book by Dimitri's keyboard)
  martianCover() {
    const [c, g] = sheet(300, 480, '#c2552d')
    const sky = g.createLinearGradient(0, 0, 0, 480); sky.addColorStop(0, '#e9a05a'); sky.addColorStop(0.55, '#c2552d'); sky.addColorStop(1, '#7d2f1c')
    g.fillStyle = sky; g.fillRect(0, 0, 300, 480)
    g.fillStyle = '#f3c98a'; g.beginPath(); g.arc(214, 120, 34, 0, 6.3); g.fill()
    g.fillStyle = '#8f3a22'; g.beginPath(); g.moveTo(0, 360); g.quadraticCurveTo(90, 300, 180, 340); g.quadraticCurveTo(250, 366, 300, 330); g.lineTo(300, 480); g.lineTo(0, 480); g.fill()
    g.fillStyle = '#5e2416'; g.beginPath(); g.moveTo(0, 420); g.quadraticCurveTo(140, 372, 300, 410); g.lineTo(300, 480); g.lineTo(0, 480); g.fill()
    g.fillStyle = '#f6f0e0'; g.fillRect(146, 318, 8, 20); g.beginPath(); g.arc(150, 312, 7, 0, 6.3); g.fill()
    T(g, 'THE', 150, 190, 40, '#f6f0e0', { weight: '800' })
    T(g, 'MARTIAN', 150, 250, 62, '#f6f0e0', { weight: '900', maxW: 264 })
    T(g, 'A NOVEL', 150, 456, 18, '#f3c98a', { weight: '700' })
    return done(c, g, { seed: 12, specks: 30, edge: 0.1, bleach: 0.06 })
  },
  // the lobby's back wall: old brick, the company name painted on it in white, flaking (reference 12-14)
  brickLogo() {
    const W = 2080, H = 512
    const [c, g] = sheet(W, H, '#6b4a3c')
    const rnd = rng(1998)
    const bh = 26, bw = 80
    for (let r = 0; r * bh < H; r++) {
      for (let x = (r % 2 ? -bw / 2 : 0); x < W; x += bw) {
        const k = rnd()
        g.fillStyle = k < 0.12 ? '#7d3d2c' : k < 0.3 ? '#a2573c' : k < 0.55 ? '#935039' : k < 0.8 ? '#8a4a36' : k < 0.93 ? '#a9654a' : '#5f3a30'
        g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4)
      }
    }
    // the name, rolled on in white a long time ago
    T(g, 'Logoog', W / 2, 236, 250, 'rgba(244,240,228,0.95)', { font: SERIF, weight: '700' })
    // paint lost off brick faces and worn thin along the courses
    for (let i = 0; i < 230; i++) {
      const x = 560 + rnd() * 960, r = Math.floor(rnd() * (H / bh)), k = rnd()
      const bx0 = Math.floor((x + (r % 2 ? bw / 2 : 0)) / bw) * bw - (r % 2 ? bw / 2 : 0)
      g.fillStyle = k < 0.5 ? 'rgba(147,80,57,0.55)' : 'rgba(138,74,54,0.85)'
      if (k < 0.22) g.fillRect(bx0 + 2, r * bh + 2, bw - 4, bh - 4)
      else g.fillRect(x, r * bh + 2 + rnd() * 14, 10 + rnd() * 40, 3 + rnd() * 7)
    }
    for (let r = 0; r * bh < H; r++) { g.fillStyle = 'rgba(107,74,60,0.8)'; g.fillRect(0, r * bh - 1, W, 3) }
    return done(c, g, { seed: 98, specks: 500, edge: 0.05, bleach: 0.05 })
  },
  // plain reader display: white characters on black, nothing else (Shuyang 12-14)
  failSafe() {
    const [c, g] = sheet(640, 240, '#000')
    T(g, 'READER OFFLINE · 03:12', 320, 100, 40, '#f2f2f2', { font: MONO, weight: '700', maxW: 600 })
    T(g, 'FAIL-SAFE MODE · DOOR RELEASED', 320, 166, 40, '#f2f2f2', { font: MONO, weight: '700', maxW: 600 })
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  },
  // ---- RV interior (12-07): what two rangers taped to the walls of a trailer -------------------
  // the corkboard over the work shelf: a hand-drawn campus map, notes, a snapshot, a timetable
  rvBoard() {
    const [c, g] = sheet(1440, 740, '#b98a56')
    const rnd = rng(301)
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '90,60,30' : '230,190,140'},${0.08 + rnd() * 0.14})`; g.fillRect(rnd() * 1440, rnd() * 740, 2 + rnd() * 5, 2 + rnd() * 4) }
    const pin = (x, y, col) => { g.fillStyle = 'rgba(40,25,10,0.35)'; g.beginPath(); g.arc(x + 3, y + 4, 9, 0, 6.3); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, 9, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(x - 3, y - 3, 3, 0, 6.3); g.fill() }
    const paper = (x, y, w, h, rot, col, draw) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = 'rgba(40,25,10,0.28)'; g.fillRect(-w / 2 + 5, -h / 2 + 7, w, h); g.fillStyle = col; g.fillRect(-w / 2, -h / 2, w, h); draw(); g.restore() }
    // the map
    paper(470, 372, 760, 560, -0.012, '#f3ecd8', () => {
      T(g, 'CAMPUS · as walked', -360, -238, 30, '#2a4a8a', { font: HAND, align: 'left' })
      g.strokeStyle = '#8a8474'; g.lineWidth = 10; g.lineCap = 'round'
      g.beginPath(); g.moveTo(0, 250); g.lineTo(0, 40); g.moveTo(0, -40); g.lineTo(0, -150); g.moveTo(-40, 0); g.lineTo(-150, -10); g.moveTo(40, -10); g.lineTo(140, -30); g.moveTo(60, 60); g.lineTo(150, 110); g.moveTo(-60, 50); g.lineTo(-230, 120); g.stroke()
      g.strokeStyle = '#2a241c'; g.lineWidth = 4
      g.beginPath(); g.arc(0, 0, 44, 0, 6.3); g.stroke()
      T(g, 'fountain', 0, 8, 20, '#2a4a8a', { font: HAND })
      const bld = (x, y, w, h, name, col) => { g.fillStyle = col; g.fillRect(x - w / 2, y - h / 2, w, h); g.strokeRect(x - w / 2, y - h / 2, w, h); T(g, name, x, y + 10, 30, '#2a241c', { weight: '800' }) }
      bld(-210, -40, 100, 170, 'B21', '#cfdcc8')
      bld(210, -70, 150, 100, 'B22', '#cfdcc8')
      bld(0, -200, 260, 90, 'B23', '#e6c9a0')
      bld(230, 140, 100, 80, 'B24', '#d9d2c4')
      bld(-170, 150, 80, 90, 'B25', '#cfdcc8')
      g.setLineDash([8, 8]); g.strokeRect(-330, 110, 90, 130); g.setLineDash([])
      T(g, 'lot', -285, 232, 20, '#2a4a8a', { font: HAND })
      g.fillStyle = '#c9503c'; g.fillRect(-322, 150, 46, 22)
      T(g, 'home →', -340, 100, 24, '#c9503c', { font: HAND, align: 'left' })
      T(g, 'rubble. keep out.', 236, 206, 18, '#c9503c', { font: HAND })
      T(g, 'dino ↓', 150, -150, 22, '#2a4a8a', { font: HAND })
      T(g, 'gate', 0, 272, 22, '#2a4a8a', { font: HAND })
      T(g, 'N ↑', 330, -220, 26, '#2a241c', { weight: '800' })
      g.strokeStyle = '#c9503c'; g.lineWidth = 3; g.setLineDash([4, 7])
      g.beginPath(); g.moveTo(-290, 140); g.bezierCurveTo(-200, 60, -80, 80, 0, 60); g.bezierCurveTo(120, 30, 150, -110, 20, -140); g.bezierCurveTo(-120, -150, -140, 20, -280, 130); g.stroke(); g.setLineDash([])
      T(g, 'the loop: 40 min, 55 with fox', -360, 262, 22, '#c9503c', { font: HAND, align: 'left' })
    })
    pin(110, 108, '#c9503c'); pin(836, 104, '#3d7fc0')
    // notes
    const note = (x, y, w, h, rot, col, lines, pc) => { paper(x, y, w, h, rot, col, () => lines.forEach((t, i) => T(g, t, -w / 2 + 16, -h / 2 + 44 + i * 34, 27, '#2a241c', { font: HAND, align: 'left', maxW: w - 30 }))); pin(x, y - h / 2 + 14, pc) }
    note(1010, 150, 250, 190, 0.05, '#f2d264', ['fences:', 'N ok · S ok', 'E — gap by B24', '(fox-sized)'], '#c9503c')
    note(1270, 170, 240, 200, -0.06, '#f0a05c', ['Wi-Fi dies', 'past B22.', 'walk back', 'to send.'], '#3d7fc0')
    note(1020, 390, 240, 170, -0.03, '#bfe0cf', ['water the', 'tomatoes!!', '(every 2 days)'], '#e8b030')
    // a snapshot of the dinosaur in his hat
    paper(1275, 440, 250, 290, 0.04, '#f6f0e0', () => {
      g.fillStyle = '#f0c27a'; g.fillRect(-105, -125, 210, 190)
      g.fillStyle = '#d99a5a'; g.fillRect(-105, 10, 210, 55)
      g.strokeStyle = '#f6f0e0'; g.lineWidth = 7; g.lineCap = 'round'
      g.beginPath(); g.moveTo(80, -20); g.quadraticCurveTo(0, -60, -50, -70); g.moveTo(-10, -55); g.lineTo(-5, 20); g.moveTo(20, -45); g.lineTo(30, 20); g.stroke()
      g.fillStyle = '#f6f0e0'; g.beginPath(); g.ellipse(-66, -76, 26, 14, -0.2, 0, 6.3); g.fill()
      g.fillStyle = '#c9503c'; g.beginPath(); g.moveTo(-78, -86); g.lineTo(-60, -124); g.lineTo(-48, -84); g.fill()
      T(g, 'Dan. still partying.', 0, 108, 24, '#2a241c', { font: HAND })
    })
    pin(1275, 306, '#4f9a5a')
    // shuttle timetable strip
    paper(1130, 620, 520, 130, 0.015, '#e9e5da', () => {
      g.fillStyle = '#22424a'; g.fillRect(-260, -65, 520, 40)
      T(g, 'RESERVE SHUTTLE · MOUNTAIN PARK LOOP', 0, -37, 22, '#f1e6cf', { weight: '800', maxW: 490 })
      T(g, 'Mon / Thu   07:40   12:10   17:15', 0, 6, 26, '#2a241c', { font: MONO, maxW: 480 })
      T(g, 'no service when it rains. or when Mehmet says so.', 0, 44, 20, '#2a4a8a', { font: HAND, maxW: 490 })
    })
    pin(884, 566, '#e8b030')
    return done(c, g, { seed: 302, specks: 200, edge: 0.22 })
  },

  // Ian's wall calendar, stopped on the month he left
  // the wall calendar: Yao turns the page, so it shows the month the game is in (12-14 playtest: it
  // said MAY all summer). Rooms.jsx picks rvCalendar6..9 from store.date; arrival day 06/14 is ringed.
  rvCalendar() { return calPage(6) },
  rvCalendar6() { return calPage(6) },
  rvCalendar7() { return calPage(7) },
  rvCalendar8() { return calPage(8) },
  rvCalendar9() { return calPage(9) },

  // star chart
  rvStars() {
    const [c, g] = sheet(500, 700, '#f1e6cf')
    g.fillStyle = '#1d2f4a'; g.fillRect(24, 24, 452, 540)
    const rnd = rng(304)
    for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(246,236,206,${0.3 + rnd() * 0.7})`; const r = rnd() < 0.08 ? 3 : 1 + rnd(); g.beginPath(); g.arc(30 + rnd() * 440, 30 + rnd() * 470, r, 0, 6.3); g.fill() }
    // the milky way, three constellations, the hills
    g.fillStyle = 'rgba(180,200,220,0.12)'; g.beginPath(); g.moveTo(24, 380); g.bezierCurveTo(160, 240, 300, 220, 476, 60); g.lineTo(476, 150); g.bezierCurveTo(320, 300, 180, 320, 24, 470); g.fill()
    const con = (pts) => { g.strokeStyle = 'rgba(233,180,76,0.8)'; g.lineWidth = 2; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.fillStyle = '#f6ecce'; pts.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 4.5, 0, 6.3); g.fill() }) }
    con([[90, 120], [140, 106], [186, 118], [226, 148], [222, 196], [276, 204], [286, 156], [226, 148]])
    con([[330, 300], [372, 262], [410, 300], [372, 344], [330, 300]]); con([[372, 344], [380, 410]])
    con([[90, 300], [130, 330], [176, 316], [210, 350], [150, 392]])
    g.fillStyle = '#22424a'; g.beginPath(); g.moveTo(24, 500); g.bezierCurveTo(140, 450, 300, 520, 476, 470); g.lineTo(476, 564); g.lineTo(24, 564); g.fill()
    g.fillStyle = '#16303a'; for (let i = 0; i < 9; i++) { const x = 50 + i * 50; g.beginPath(); g.moveTo(x, 540); g.lineTo(x + 12, 486 + (i % 3) * 10); g.lineTo(x + 24, 540); g.fill() }
    T(g, 'NIGHT SKY OVER MOUNTAIN PARK', 250, 612, 27, DEEP, { weight: '800', maxW: 450 })
    T(g, 'No light pollution since 2035.', 250, 652, 24, INK, { font: SERIF, weight: 'italic 700', maxW: 440 })
    tapeCorners(g, 500)
    return done(c, g, { seed: 305, bleach: 0.16 })
  },

  // bird list
  rvBirds() {
    const [c, g] = sheet(360, 520, '#f3ecd8')
    g.fillStyle = '#7f9a6a'; g.fillRect(0, 0, 360, 76)
    T(g, 'BIRDS SEEN ON CAMPUS', 180, 48, 26, '#f6f0e0', { weight: '800', maxW: 330 })
    const rows = [['Scrub jay', 1], ["Anna's hummingbird", 1], ['Red-tailed hawk', 1], ['Barn owl (B24, dusk)', 1], ['Snowy egret', 1], ['Burrowing owl', 0], ['Flamingo (plastic) × 9', 1]]
    rows.forEach(([t, on], i) => {
      const y = 130 + i * 50
      g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(30, y - 22, 24, 24)
      if (on) { g.strokeStyle = '#c9503c'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(33, y - 10); g.lineTo(41, y - 2); g.lineTo(60, y - 30); g.stroke() }
      T(g, t, 72, y - 3, 22, INK, { align: 'left', weight: '600', maxW: 262 })
    })
    T(g, 'still looking. bring binoculars.', 180, 492, 20, '#2a4a8a', { font: HAND, rot: -0.02 })
    return done(c, g, { seed: 306 })
  },

  // three postcards, overlapping
  rvPostcards() {
    const [c, g] = sheet(520, 400, '#00000000')
    g.clearRect(0, 0, 520, 400)
    const card = (x, y, rot, draw) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = 'rgba(40,25,10,0.25)'; g.fillRect(-124, -82, 256, 176); g.fillStyle = '#f6f0e0'; g.fillRect(-130, -90, 260, 180); g.save(); g.beginPath(); g.rect(-120, -80, 240, 160); g.clip(); draw(); g.restore(); g.restore() }
    card(150, 120, -0.1, () => {
      g.fillStyle = '#8fb3ad'; g.fillRect(-120, -80, 240, 160)
      g.fillStyle = '#f6dca0'; g.beginPath(); g.arc(60, -20, 34, 0, 6.3); g.fill()
      g.fillStyle = '#3f7f8a'; g.beginPath(); g.moveTo(-120, 30); g.lineTo(-50, -40); g.lineTo(0, 20); g.lineTo(50, -10); g.lineTo(120, 40); g.lineTo(120, 80); g.lineTo(-120, 80); g.fill()
      T(g, 'GREETINGS FROM', 0, -48, 20, '#22424a', { weight: '800' })
      T(g, 'THE HUMAN RESERVE', 0, 66, 21, '#f6f0e0', { weight: '800', maxW: 230 })
    })
    card(360, 150, 0.08, () => {
      g.fillStyle = '#e9b44c'; g.fillRect(-120, -80, 240, 160)
      g.fillStyle = '#c9503c'; for (let i = 0; i < 9; i++) { g.save(); g.rotate((i / 9) * Math.PI - Math.PI / 2 - 1.4); g.fillRect(-6, 0, 12, 220); g.restore() }
      g.fillStyle = '#22424a'; g.fillRect(-120, 34, 240, 46)
      T(g, 'WISH YOU WERE', 0, -10, 26, '#22424a', { weight: '800' })
      T(g, 'WORKING', 0, 68, 34, '#f1e6cf', { weight: '800' })
    })
    card(230, 290, -0.03, () => {
      g.fillStyle = '#f1e6cf'; g.fillRect(-120, -80, 240, 160)
      g.strokeStyle = '#b9b3a2'; g.lineWidth = 2; g.beginPath(); g.moveTo(10, -66); g.lineTo(10, 66); g.stroke()
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(26, -10 + i * 26); g.lineTo(110, -10 + i * 26); g.stroke() }
      g.strokeStyle = '#c9503c'; g.strokeRect(78, -68, 32, 38)
      ;['Yao —', 'the kettle sticks.', 'hit it once. gently.', 'the fox is a friend.', '— Ian'].forEach((t, i) => T(g, t, -110, -46 + i * 27, 19, '#2a4a8a', { font: HAND, align: 'left', maxW: 116 }))
    })
    return done(c, g, { seed: 307, specks: 0, edge: 0, bleach: 0 })
  },

  // felt pennant over the back window
  rvPennant() {
    const [c, g] = sheet(600, 220, '#00000000')
    g.clearRect(0, 0, 600, 220)
    g.fillStyle = '#2f5e5a'; g.beginPath(); g.moveTo(10, 14); g.lineTo(590, 110); g.lineTo(10, 206); g.closePath(); g.fill()
    g.fillStyle = '#e9b44c'; g.fillRect(10, 14, 26, 192)
    g.strokeStyle = '#e9b44c'; g.lineWidth = 4; g.beginPath(); g.moveTo(52, 34); g.lineTo(540, 110); g.lineTo(52, 186); g.stroke()
    T(g, 'RANGERS', 215, 132, 62, '#f1e6cf', { weight: '800' })
    T(g, 'A-0291', 420, 122, 24, '#e9b44c', { weight: '800' })
    return done(c, g, { seed: 308, specks: 0, edge: 0, bleach: 0 })
  },

  // house rules, hand-lettered
  rvRules() {
    const [c, g] = sheet(360, 500, '#efe6d0')
    g.strokeStyle = '#b5533c'; g.lineWidth = 6; g.strokeRect(14, 14, 332, 472)
    T(g, 'TRAILER RULES', 180, 70, 34, '#b5533c', { weight: '800' })
    g.fillStyle = '#b5533c'; g.fillRect(70, 86, 220, 4)
    ;['1. Boots off at the door.', '2. Kettle first, then radio.', '3. Charge the Prismbook.', '4. Water the tomatoes.', '5. Close the roof hatch.', '6. Lock nothing.', '    Nobody is coming.'].forEach((t, i) => T(g, t, 40, 142 + i * 44, 23, INK, { align: 'left', weight: '600', maxW: 290 }))
    T(g, '7. (be nice to the fox)', 44, 458, 22, '#2a4a8a', { font: HAND, align: 'left', rot: -0.02 })
    tapeCorners(g, 360)
    return done(c, g, { seed: 309 })
  },
  // ---- lobby -----------------------------------------------------------------
  gagMission() {
    const [c, g] = sheet(520, 740, DEEP)
    // sunrise over a flat horizon, in four bands
    ;['#e9b44c', '#e39a48', '#d97c42', '#c9503c'].forEach((col, i) => {
      g.fillStyle = col
      g.beginPath(); g.arc(260, 400, 250 - i * 52, Math.PI, 0); g.fill()
    })
    g.fillStyle = '#2f5e5a'
    g.fillRect(0, 400, 520, 340)
    g.fillStyle = '#3a6f68'
    g.beginPath(); g.moveTo(0, 430); g.lineTo(180, 404); g.lineTo(520, 440); g.lineTo(520, 400); g.lineTo(0, 400); g.fill()
    T(g, 'OUR MISSION', 260, 86, 30, GOLD, { weight: '800' })
    T(g, 'MAKE THE', 260, 500, 58, CREAM, { weight: '800' })
    T(g, "WORLD'S WORK", 260, 562, 58, CREAM, { weight: '800', maxW: 470 })
    T(g, 'OPTIONAL.', 260, 624, 58, GOLD, { weight: '800' })
    T(g, 'Logoog · est. 1998 · mission accomplished 2031', 260, 690, 17, '#b9d2c8', { weight: '600', maxW: 470 })
    dots(g, 222, 716, 7)
    return done(c, g, { seed: 3, bleach: 0.2 })
  },

  gagAllHands() {
    const [c, g] = sheet(520, 740, CREAM)
    g.fillStyle = RED
    g.fillRect(0, 0, 520, 210)
    T(g, 'TGIF', 260, 118, 120, CREAM, { weight: '800' })
    T(g, 'ALL-HANDS · FRIDAYS 4:30 · GEEK SQUARE', 260, 176, 22, '#f6d8c8', { maxW: 470 })
    T(g, 'AGENDA', 60, 280, 26, TEAL, { align: 'left', weight: '800' })
    const rows = [['1', 'Agents present the quarter', '4 sec'], ['2', 'Humans ask questions', '55 min'], ['3', 'Leadership thanks the agents', '1 min'], ['4', 'Chicken', 'until gone']]
    rows.forEach(([n, a, b], i) => {
      const y = 348 + i * 78
      g.fillStyle = G4[i]
      g.beginPath(); g.arc(84, y - 10, 24, 0, 6.3); g.fill()
      T(g, n, 84, y, 28, CREAM, { weight: '800' })
      T(g, a, 124, y - 6, 25, INK, { align: 'left', maxW: 350 })
      T(g, b, 124, y + 20, 17, '#8a7f66', { align: 'left', weight: '600' })
    })
    T(g, 'Hands optional since 2031.', 260, 700, 20, '#8a7f66', { font: SERIF, weight: 'italic 400' })
    return done(c, g, { seed: 4 })
  },

  gagPaged() {
    const [c, g] = sheet(720, 400, '#2f6b4a')
    g.strokeStyle = CREAM
    g.lineWidth = 8
    g.strokeRect(16, 16, 688, 368)
    T(g, 'THIS CAMPUS HAS GONE', 360, 86, 40, CREAM, { weight: '800', maxW: 640 })
    ;['7', '3', '4'].forEach((d, i) => {
      const x = 212 + i * 100
      g.fillStyle = '#1d2a24'
      g.fillRect(x, 116, 88, 124)
      g.fillStyle = '#0f1814'
      g.fillRect(x, 176, 88, 4)
      T(g, d, x + 44, 216, 104, '#f6e58a', { weight: '800' })
    })
    T(g, 'DAYS WITHOUT PAGING A HUMAN', 360, 300, 36, CREAM, { weight: '800', maxW: 640 })
    T(g, 'Previous record: 11.   Be the reason this number goes up.', 360, 350, 19, '#bfe0c8', { weight: '600', maxW: 640 })
    return done(c, g, { seed: 5, bleach: 0.08 })
  },

  gagExtinct() {
    const [c, g] = sheet(520, 740, '#c9503c')
    // three-toed tracks walking up the sheet
    const track = (x, y, r, s) => {
      g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s)
      g.fillStyle = '#a53a2a'
      for (const a of [-0.5, 0, 0.5]) {
        g.save(); g.rotate(a)
        g.beginPath(); g.moveTo(-13, 0); g.lineTo(0, -92); g.lineTo(13, 0); g.closePath(); g.fill()
        g.restore()
      }
      g.beginPath(); g.ellipse(0, 10, 26, 22, 0, 0, 6.3); g.fill()
      g.restore()
    }
    track(150, 640, -0.1, 1.1); track(360, 500, 0.12, 1.0); track(170, 350, -0.08, 0.9); track(350, 220, 0.1, 0.8)
    T(g, "DON'T BE", 260, 320, 92, CREAM, { weight: '800' })
    T(g, 'EXTINCT.', 260, 416, 104, '#f6e58a', { weight: '800' })
    T(g, 'Reskilling workshops · Thursdays · B22', 260, 668, 22, CREAM, { maxW: 460 })
    T(g, 'People Ops, 2029', 260, 700, 17, '#f0c8b8', { weight: '600' })
    return done(c, g, { seed: 6, bleach: 0.22 })
  },

  gagWifi() {
    const [c, g] = sheet(480, 360, CREAM)
    g.fillStyle = TEAL
    g.fillRect(0, 0, 480, 84)
    T(g, 'GUEST WI-FI', 240, 58, 44, CREAM, { weight: '800' })
    T(g, 'Network', 40, 136, 20, '#8a7f66', { align: 'left', weight: '600' })
    T(g, 'LogoogGuest', 40, 170, 32, INK, { align: 'left', font: MONO })
    T(g, 'Password', 40, 220, 20, '#8a7f66', { align: 'left', weight: '600' })
    T(g, 'ask-an-agent-nicely', 40, 254, 30, INK, { align: 'left', font: MONO, maxW: 400 })
    T(g, 'Humans: 2 devices. Agents: please stop joining.', 240, 320, 18, RED, { maxW: 430 })
    return done(c, g, { seed: 7, specks: 60 })
  },

  // ---- office ----------------------------------------------------------------
  gagMeeting() {
    const [c, g] = sheet(520, 740, '#2d3a6b')
    // a calendar wall-to-wall with blocks, one free square with a sun in it
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 5; j++) {
        const free = i === 3 && j === 2
        g.fillStyle = free ? GOLD : ['#3d4f8c', '#445a9c', '#39497f'][(i * 3 + j) % 3]
        g.fillRect(50 + i * 86, 60 + j * 62, 76, 52)
        if (free) { g.fillStyle = '#f6e9c8'; g.beginPath(); g.arc(88 + i * 86, 86 + j * 62, 15, 0, 6.3); g.fill() }
      }
    }
    T(g, 'YOUR AGENT', 260, 462, 66, CREAM, { weight: '800' })
    T(g, 'IS IN A MEETING', 260, 526, 54, CREAM, { weight: '800', maxW: 460 })
    T(g, "so you don't have to be.", 260, 590, 34, GOLD, { font: SERIF, weight: 'italic 700', maxW: 460 })
    T(g, 'Go outside. This is not optional. (It is optional.)', 260, 690, 18, '#b8c2e6', { weight: '600', maxW: 460 })
    return done(c, g, { seed: 8 })
  },

  gagOkr() {
    const [c, g] = sheet(720, 520, CREAM)
    T(g, 'Q3 2035 OKRs', 40, 70, 46, DEEP, { align: 'left', weight: '800' })
    T(g, 'final quarter', 680, 70, 22, RED, { align: 'right', font: HAND, rot: -0.05 })
    const rows = [['Ship it', 'agents', 1, '100%', G4[3]], ['Review it', 'agents', 1, '100%', G4[3]], ['Understand it', 'humans', 0.12, '12%', G4[1]], ['Touch grass', 'humans', 1.0, '140%', G4[2]]]
    rows.forEach(([k, who, f, pct, col], i) => {
      const y = 150 + i * 88
      T(g, k, 40, y, 28, INK, { align: 'left', weight: '800' })
      T(g, who, 40, y + 26, 18, '#8a7f66', { align: 'left', weight: '600' })
      g.fillStyle = '#d9cfb6'
      g.fillRect(260, y - 24, 340, 34)
      g.fillStyle = col
      g.fillRect(260, y - 24, 340 * Math.min(1, f), 34)
      T(g, pct, 690, y + 2, 28, INK, { align: 'right', weight: '800' })
    })
    T(g, 'stretch goal!', 470, 452, 22, '#2a4a8a', { font: HAND, rot: -0.06 })
    return done(c, g, { seed: 9 })
  },

  gagKitchen() {
    const [c, g] = sheet(440, 600, '#f6f0e0')
    g.fillStyle = GOLD
    g.fillRect(0, 0, 440, 100)
    T(g, 'MICROKITCHEN', 220, 52, 40, INK, { weight: '800' })
    T(g, 'HOUSE RULES', 220, 84, 22, '#5a4a1e', { weight: '800' })
    const rules = [['Label your food.', ''], ["Agents don't eat.", 'Stop blaming them.'], ['The last oat milk', 'is a P0.'], ['Snacks are free.', 'So is the gym. Coincidence.'], ['Clean the espresso machine.', 'It remembers.']]
    rules.forEach(([a, b], i) => {
      const y = 158 + i * 84
      T(g, String(i + 1), 46, y + 6, 44, TEAL, { weight: '800' })
      T(g, a, 86, y - 6, 24, INK, { align: 'left', weight: '800', maxW: 330 })
      if (b) T(g, b, 86, y + 22, 20, '#6a6458', { align: 'left', weight: '600', maxW: 330 })
    })
    T(g, '— Facilities (an agent)', 400, 578, 18, '#8a7f66', { align: 'right', font: SERIF, weight: 'italic 400' })
    tapeCorners(g, 440)
    return done(c, g, { seed: 10 })
  },

  gagMenu() {
    const [c, g] = sheet(440, 600, '#27332f')
    g.strokeStyle = '#8a6a44'
    g.lineWidth = 14
    g.strokeRect(7, 7, 426, 586)
    T(g, "FE'S KITCHEN", 220, 78, 46, '#f1e6cf', { font: HAND, weight: '700', maxW: 380 })
    T(g, 'B22 · this week', 220, 112, 22, '#b9c9a8', { font: HAND })
    const days = [['MON', 'Chicken'], ['TUE', 'Chicken (tikka)'], ['WED', 'Wellness chicken'], ['THU', 'Chicken, deconstructed'], ['FRI', "Chef's surprise*"]]
    days.forEach(([d, m], i) => {
      const y = 180 + i * 68
      T(g, d, 50, y, 26, GOLD, { align: 'left', font: HAND, weight: '700' })
      T(g, m, 132, y, 28, '#f1e6cf', { align: 'left', font: HAND, maxW: 270 })
      g.fillStyle = 'rgba(241,230,207,0.25)'
      g.fillRect(50, y + 16, 340, 2)
    })
    T(g, "*it's chicken", 390, 540, 22, '#e39a8a', { align: 'right', font: HAND, rot: -0.04 })
    T(g, 'vegetarian option: ask the chicken', 220, 572, 16, '#8fa39a', { font: HAND, maxW: 380 })
    return done(c, g, { seed: 11, specks: 220, bleach: 0.05 })
  },

  gagStandup() {
    const [c, g] = sheet(560, 360, '#f6f0e0')
    g.fillStyle = TEAL
    g.fillRect(0, 0, 18, 360)
    T(g, 'DAILY STAND-UP', 50, 76, 48, DEEP, { align: 'left', weight: '800', maxW: 480 })
    T(g, '9:30 · by the whiteboard', 50, 112, 22, '#8a7f66', { align: 'left', weight: '600' })
    ;[['Standing', 'optional'], ['Attendance', 'optional'], ['Humans', 'optional']].forEach(([a, b], i) => {
      const y = 180 + i * 52
      T(g, a, 50, y, 32, INK, { align: 'left', weight: '800' })
      T(g, b, 510, y, 30, RED, { align: 'right', font: SERIF, weight: 'italic 700' })
      g.fillStyle = '#d9cfb6'
      g.fillRect(250, y - 9, 150, 3)
    })
    T(g, 'Updates are generated. Please look interested.', 50, 334, 17, '#8a7f66', { align: 'left', weight: '600', maxW: 480 })
    return done(c, g, { seed: 12 })
  },

  gagConfRoom() {
    const [c, g] = sheet(560, 260, '#e9e4d6')
    g.fillStyle = '#3f6f73'
    g.fillRect(0, 0, 560, 14)
    T(g, 'B23 · 2F · 07', 30, 56, 20, '#8a7f66', { align: 'left', weight: '700' })
    T(g, 'Works On My Machine', 30, 110, 44, INK, { align: 'left', weight: '800', maxW: 500 })
    T(g, 'Seats 6 humans or ∞ agents', 30, 146, 21, '#6a6458', { align: 'left', weight: '600' })
    g.fillStyle = '#c9503c'
    g.fillRect(30, 176, 500, 56)
    T(g, 'BOOKED  09:00 – 17:00  ·  sync-agent-41', 44, 200, 19, CREAM, { align: 'left', maxW: 470 })
    T(g, 'recurring · forever', 44, 222, 15, '#f6d8c8', { align: 'left', weight: '600' })
    return done(c, g, { seed: 13, specks: 50 })
  },

  gagPerf() {
    const [c, g] = sheet(520, 740, '#d2a03c')
    g.fillStyle = '#b98a2c'
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(60 + i * 84, 330); g.lineTo(100 + i * 84, 330 - (i + 1) * 48); g.lineTo(140 + i * 84, 330); g.fill() }
    T(g, 'PERF', 260, 170, 150, INK, { weight: '800' })
    T(g, 'SEASON', 260, 250, 70, INK, { weight: '800' })
    T(g, 'Write your self-review.', 260, 420, 34, INK, { weight: '800', maxW: 460 })
    T(g, 'Or let it write itself.', 260, 470, 30, '#5a4a1e', { font: SERIF, weight: 'italic 700' })
    T(g, 'It already did.', 260, 512, 30, '#5a4a1e', { font: SERIF, weight: 'italic 700' })
    g.fillStyle = CREAM
    g.fillRect(70, 560, 380, 86)
    T(g, 'You: MEETS EXPECTATIONS', 260, 598, 24, INK, { weight: '800', maxW: 350 })
    T(g, 'Your agent: GREATLY EXCEEDS', 260, 630, 22, RED, { weight: '800', maxW: 350 })
    T(g, 'Calibration is final. Calibration was done by agents.', 260, 700, 16, '#5a4a1e', { weight: '600', maxW: 470 })
    return done(c, g, { seed: 14 })
  },

  gagBreak() {
    const [c, g] = sheet(440, 440, '#8fb3ad')
    g.fillStyle = '#f1e6cf'
    g.beginPath(); g.arc(220, 150, 92, 0, 6.3); g.fill()
    // a mug with steam
    g.fillStyle = DEEP
    g.fillRect(176, 118, 76, 76)
    g.lineWidth = 12
    g.strokeStyle = DEEP
    g.beginPath(); g.arc(256, 154, 22, -1.3, 1.3); g.stroke()
    g.lineWidth = 6
    g.strokeStyle = '#c9503c'
    for (const x of [196, 216, 236]) { g.beginPath(); g.moveTo(x, 106); g.bezierCurveTo(x - 10, 94, x + 10, 86, x, 72); g.stroke() }
    T(g, 'TAKE A BREAK', 220, 306, 52, DEEP, { weight: '800', maxW: 400 })
    T(g, "Your agent hasn't taken one", 220, 350, 23, INK, { maxW: 400 })
    T(g, 'since 2031.', 220, 380, 23, INK)
    T(g, "Don't be like your agent.", 220, 418, 19, '#22424a', { font: SERIF, weight: 'italic 700' })
    return done(c, g, { seed: 15 })
  },

  // ---- basement ---------------------------------------------------------------
  gagFire() {
    const [c, g] = sheet(480, 640, '#f4efe2')
    g.fillStyle = '#b8432f'
    g.fillRect(0, 0, 480, 130)
    T(g, 'IN CASE OF FIRE', 240, 84, 50, '#f4efe2', { weight: '800', maxW: 430 })
    ;[['1', 'git commit'], ['2', 'git push'], ['3', 'leave building']].forEach(([n, s], i) => {
      const y = 230 + i * 120
      g.fillStyle = '#b8432f'
      g.beginPath(); g.arc(86, y - 16, 40, 0, 6.3); g.fill()
      T(g, n, 86, y, 46, '#f4efe2', { weight: '800' })
      T(g, s, 150, y, 40, INK, { align: 'left', font: MONO, maxW: 300 })
    })
    T(g, 'in that order', 420, 590, 24, '#2a4a8a', { align: 'right', font: HAND, rot: -0.05 })
    return done(c, g, { seed: 16, bleach: 0.04 })
  },

  gagAisle() {
    const [c, g] = sheet(800, 300, '#e8b030')
    g.fillStyle = '#26262a'
    for (let i = -1; i < 22; i++) { g.beginPath(); g.moveTo(i * 44, 0); g.lineTo(i * 44 + 22, 0); g.lineTo(i * 44 + 2, 26); g.lineTo(i * 44 - 20, 26); g.fill() }
    for (let i = -1; i < 22; i++) { g.beginPath(); g.moveTo(i * 44, 274); g.lineTo(i * 44 + 22, 274); g.lineTo(i * 44 + 2, 300); g.lineTo(i * 44 - 20, 300); g.fill() }
    T(g, '←  COLD AISLE', 40, 112, 46, '#26262a', { align: 'left', weight: '800' })
    T(g, 'HOT AISLE  →', 760, 112, 46, '#26262a', { align: 'right', weight: '800' })
    T(g, 'HUMAN AISLE', 400, 190, 46, '#26262a', { weight: '800' })
    T(g, "there isn't one", 400, 236, 30, '#7a2a1e', { font: SERIF, weight: 'italic 700' })
    return done(c, g, { seed: 17, bleach: 0.04 })
  },

  gagNoFood() {
    const [c, g] = sheet(520, 400, '#f4efe2')
    g.strokeStyle = '#b8432f'
    g.lineWidth = 16
    g.beginPath(); g.arc(130, 150, 82, 0, 6.3); g.stroke()
    g.fillStyle = '#3a342c'
    g.fillRect(96, 118, 58, 64)
    g.lineWidth = 9
    g.strokeStyle = '#3a342c'
    g.beginPath(); g.arc(158, 150, 18, -1.3, 1.3); g.stroke()
    g.strokeStyle = '#b8432f'
    g.lineWidth = 16
    g.beginPath(); g.moveTo(72, 92); g.lineTo(188, 208); g.stroke()
    T(g, 'NO FOOD', 250, 120, 50, INK, { align: 'left', weight: '800' })
    T(g, 'OR DRINK', 250, 172, 50, INK, { align: 'left', weight: '800' })
    T(g, 'in the server room', 250, 208, 22, '#6a6458', { align: 'left', weight: '600' })
    T(g, 'coffee is not a drink,', 60, 306, 30, '#2a4a8a', { align: 'left', font: HAND, rot: -0.03 })
    T(g, "it's infrastructure", 60, 346, 30, '#2a4a8a', { align: 'left', font: HAND, rot: -0.03 })
    return done(c, g, { seed: 18 })
  },

  gagUptime() {
    const [c, g] = sheet(420, 300, '#fbf1a6')
    T(g, 'UPTIME:', 40, 84, 40, '#3a342c', { align: 'left', font: MONO })
    T(g, '11 years', 40, 144, 56, '#3a342c', { align: 'left', font: MONO })
    T(g, 'do NOT say it out loud', 40, 214, 28, '#b8432f', { align: 'left', font: HAND, rot: -0.03, maxW: 350 })
    T(g, '(knock on rack)', 40, 256, 24, '#6a6458', { align: 'left', font: HAND, rot: -0.03 })
    tapeCorners(g, 420)
    return done(c, g, { seed: 19, specks: 50 })
  },

  // ---- RV ---------------------------------------------------------------------
  gagLoop() {
    const [c, g] = sheet(400, 560, '#f6f0e0')
    g.fillStyle = '#2f5e5a'
    g.fillRect(0, 0, 400, 86)
    T(g, "RANGER'S DAILY LOOP", 200, 54, 30, CREAM, { weight: '800', maxW: 360 })
    const rows = [['Walk the loop', 1], ['Check the fences', 1], ['Count the flamingos', 1], ['Talk to one (1) human', 1], ['Fix something', 0], ['Tell someone you fixed it', 0]]
    rows.forEach(([s, on], i) => {
      const y = 148 + i * 60
      g.strokeStyle = INK
      g.lineWidth = 3
      g.strokeRect(36, y - 26, 30, 30)
      if (on) {
        g.strokeStyle = '#2a4a8a'
        g.lineWidth = 5
        g.beginPath(); g.moveTo(40, y - 12); g.lineTo(50, y - 2); g.lineTo(72, y - 34); g.stroke()
      }
      T(g, s, 86, y - 3, 24, INK, { align: 'left', maxW: 290 })
    })
    T(g, 'nobody checks this list.', 200, 506, 22, '#2a4a8a', { font: HAND, rot: -0.03 })
    T(g, 'do it anyway.  —Ian', 200, 536, 22, '#2a4a8a', { font: HAND, rot: -0.03 })
    tapeCorners(g, 400)
    return done(c, g, { seed: 20 })
  },

  gagPark() {
    const [c, g] = sheet(400, 560, '#f1e6cf')
    g.save()
    g.beginPath(); g.rect(22, 22, 356, 400); g.clip()
    g.fillStyle = '#f0c27a'
    g.fillRect(0, 0, 400, 440)
    g.fillStyle = '#f6dca0'
    g.beginPath(); g.arc(280, 150, 62, 0, 6.3); g.fill()
    // far hills, near hills, the campus roofs, long grass
    g.fillStyle = '#d99a5a'
    g.beginPath(); g.moveTo(0, 250); g.bezierCurveTo(90, 190, 180, 230, 260, 210); g.bezierCurveTo(320, 196, 360, 220, 400, 206); g.lineTo(400, 440); g.lineTo(0, 440); g.fill()
    g.fillStyle = '#8a6a4a'
    g.beginPath(); g.moveTo(0, 300); g.bezierCurveTo(120, 262, 240, 300, 400, 268); g.lineTo(400, 440); g.lineTo(0, 440); g.fill()
    g.fillStyle = '#e9e0cc'
    g.fillRect(70, 286, 120, 48); g.fillRect(214, 276, 110, 58)
    g.fillStyle = '#b9b3a2'
    g.beginPath(); g.ellipse(130, 286, 62, 16, 0, Math.PI, 0); g.fill()
    g.beginPath(); g.ellipse(269, 276, 57, 15, 0, Math.PI, 0); g.fill()
    g.fillStyle = '#3f7f8a'
    for (let i = 0; i < 5; i++) g.fillRect(80 + i * 22, 298, 14, 26)
    for (let i = 0; i < 4; i++) g.fillRect(224 + i * 24, 292, 16, 30)
    g.fillStyle = '#2f5e5a'
    g.beginPath(); g.moveTo(0, 344); g.bezierCurveTo(140, 322, 260, 350, 400, 330); g.lineTo(400, 440); g.lineTo(0, 440); g.fill()
    g.fillStyle = '#22424a'
    for (let i = 0; i < 26; i++) { const x = (i * 53) % 400; g.beginPath(); g.moveTo(x, 440); g.lineTo(x + 6, 376 + (i % 4) * 9); g.lineTo(x + 13, 440); g.fill() }
    g.restore()
    T(g, 'VISIT LOGOOG BAYSIDE CAMPUS', 200, 462, 29, DEEP, { weight: '800', maxW: 356 })
    T(g, 'HUMAN RESERVE · HISTORIC SITE A-0291', 200, 492, 15, RED, { weight: '800', maxW: 356 })
    T(g, 'See where people used to work.', 200, 530, 20, INK, { font: SERIF, weight: 'italic 700', maxW: 356 })
    return done(c, g, { seed: 21, bleach: 0.2 })
  },

  // north walk: a yellow diamond the facilities team put up, and a line someone added
  foxCrossing() {
    const [c, g] = sheet(600, 760, '#00000000')
    g.clearRect(0, 0, 600, 760)
    g.save(); g.translate(300, 300); g.rotate(Math.PI / 4)
    g.fillStyle = INK; g.beginPath(); g.roundRect(-205, -205, 410, 410, 26); g.fill()
    g.fillStyle = '#e8b030'; g.beginPath(); g.roundRect(-190, -190, 380, 380, 18); g.fill()
    g.restore()
    // a fox, trotting left: body, tail, legs, head, ears
    g.fillStyle = INK
    g.beginPath(); g.ellipse(310, 300, 92, 34, 0, 0, 6.3); g.fill()
    g.beginPath(); g.moveTo(390, 292); g.quadraticCurveTo(470, 250, 500, 290); g.quadraticCurveTo(470, 330, 392, 312); g.fill()
    for (const [x, d] of [[250, -16], [278, 14], [350, -14], [378, 16]]) { g.beginPath(); g.moveTo(x - 9, 318); g.lineTo(x + 9, 318); g.lineTo(x + d + 5, 388); g.lineTo(x + d - 6, 388); g.fill() }
    g.beginPath(); g.moveTo(246, 282); g.lineTo(196, 244); g.lineTo(148, 268); g.lineTo(196, 290); g.lineTo(240, 312); g.fill()
    g.beginPath(); g.moveTo(196, 250); g.lineTo(200, 208); g.lineTo(222, 248); g.fill()
    g.beginPath(); g.moveTo(214, 256); g.lineTo(228, 218); g.lineTo(240, 262); g.fill()
    T(g, 'FOX', 300, 196, 54, INK, { weight: '800' })
    T(g, 'CROSSING', 300, 462, 48, INK, { weight: '800' })
    // the rider plate under it
    g.fillStyle = '#f4efe2'; g.beginPath(); g.roundRect(60, 620, 480, 120, 10); g.fill()
    g.strokeStyle = INK; g.lineWidth = 5; g.stroke()
    T(g, "Please don't feed them.", 300, 668, 34, INK, { weight: '800', maxW: 450 })
    T(g, 'They were here first.', 300, 714, 34, INK, { weight: '800', maxW: 450 })
    const t = done(c, g, { seed: 91, specks: 0, edge: 0, bleach: 0 })
    return t
  },

  // the brown sign inside the gate: the campus is a listed historic site now
  historicSign() {
    const [c, g] = sheet(1100, 620, '#5a3a22')
    g.strokeStyle = '#f1e6cf'; g.lineWidth = 8
    g.beginPath(); g.roundRect(22, 22, 1056, 576, 26); g.stroke()
    // a little barrel-vault office block, the way parks draw a lodge
    g.fillStyle = '#f1e6cf'
    g.beginPath(); g.moveTo(70, 190); g.lineTo(70, 120); g.quadraticCurveTo(140, 70, 210, 120); g.lineTo(210, 190); g.closePath(); g.fill()
    g.fillStyle = '#5a3a22'
    for (let i = 0; i < 3; i++) g.fillRect(86 + i * 40, 136, 28, 14), g.fillRect(86 + i * 40, 160, 28, 14)
    T(g, 'LOGOOG BAYSIDE CAMPUS', 250, 132, 84, '#f1e6cf', { align: 'left', weight: '800', maxW: 790 })
    T(g, 'HISTORIC SITE · A-0291', 250, 196, 46, '#e9b44c', { align: 'left', weight: '800', maxW: 790 })
    g.fillStyle = '#f1e6cf'
    g.fillRect(70, 236, 960, 5)
    T(g, 'Mountain Park, California', 70, 300, 44, '#f1e6cf', { align: 'left', font: SERIF, weight: 'italic 700' })
    T(g, 'A technology campus of the early 21st century.', 70, 362, 32, '#eadbc0', { align: 'left', weight: '600', maxW: 960 })
    T(g, 'Built 1994–2004 · last workday August 28, 2035.', 70, 406, 32, '#eadbc0', { align: 'left', weight: '600', maxW: 960 })
    T(g, 'Preserved as its people left it. Please do the same.', 70, 450, 32, '#eadbc0', { align: 'left', weight: '600', maxW: 960 })
    T(g, 'RANGER ON SITE', 70, 548, 36, '#e9b44c', { align: 'left', weight: '800' })
    T(g, 'Human Reserve Historic Sites', 1030, 548, 28, '#eadbc0', { align: 'right', weight: '700' })
    return done(c, g, { seed: 81, specks: 300, edge: 0.2, bleach: 0.18 , weather: 0.35, kind: 'wood' })
  },

  // back of the entrance monolith: the previous tenant's sign, never taken down,
  // just turned to face the car park. Sun-bleached for decades.
  moonMacro() {
    const [c, g] = sheet(1280, 344, '#d9d5c8')
    // the old panel: a paler rectangle with a ghost of its frame
    g.fillStyle = '#e2ddd0'
    g.fillRect(26, 22, 1228, 300)
    g.strokeStyle = 'rgba(110,100,85,0.35)'
    g.lineWidth = 3
    g.strokeRect(26, 22, 1228, 300)
    // mark: a square set on its corner, built from four letter Ms chasing each other round the centre
    const ink = 'rgba(96,84,128,0.62)'
    g.save()
    g.translate(190, 172)
    g.rotate(Math.PI / 4)
    g.strokeStyle = ink
    g.lineWidth = 15
    g.lineJoin = 'round'
    g.lineCap = 'round'
    for (let k = 0; k < 4; k++) {
      g.save()
      g.rotate((k * Math.PI) / 2)
      g.translate(48, -48)
      g.beginPath()
      g.moveTo(-30, 31); g.lineTo(-30, -31); g.lineTo(0, 8); g.lineTo(30, -31); g.lineTo(30, 31)
      g.stroke()
      g.restore()
    }
    g.restore()
    T(g, 'Moon', 340, 150, 118, ink, { align: 'left', weight: '300', font: '"Gill Sans", "Trebuchet MS", "Helvetica Neue", Arial, sans-serif' })
    T(g, 'Macrosystems', 340, 252, 96, 'rgba(96,84,128,0.5)', { align: 'left', weight: '300', font: '"Gill Sans", "Trebuchet MS", "Helvetica Neue", Arial, sans-serif', maxW: 620 })
    T(g, 'THE NETWORK', 1215, 120, 30, 'rgba(96,84,128,0.42)', { align: 'right', weight: '600' })
    T(g, 'IS THE COMMUTE', 1215, 158, 30, 'rgba(96,84,128,0.42)', { align: 'right', weight: '600' })
    T(g, 'Mountain Park, CA · Est. 1994', 1215, 276, 26, 'rgba(110,100,85,0.5)', { align: 'right', weight: '500' })
    // bleaching from the top, rain streaks, four plugged bolt holes
    const b = g.createLinearGradient(0, 0, 0, 344)
    b.addColorStop(0, 'rgba(240,236,224,0.55)')
    b.addColorStop(0.6, 'rgba(240,236,224,0.12)')
    b.addColorStop(1, 'rgba(120,96,60,0.22)')
    g.fillStyle = b
    g.fillRect(0, 0, 1280, 344)
    const rnd = rng(1994)
    for (let i = 0; i < 26; i++) {
      const x = rnd() * 1280
      g.fillStyle = `rgba(110,92,64,${0.05 + rnd() * 0.1})`
      g.fillRect(x, 20 + rnd() * 60, 3 + rnd() * 8, 80 + rnd() * 240)
    }
    g.fillStyle = 'rgba(70,62,50,0.7)'
    for (const [x, y] of [[48, 44], [1232, 44], [48, 300], [1232, 300]]) { g.beginPath(); g.arc(x, y, 6, 0, 6.3); g.fill() }
    return done(c, g, { seed: 94, specks: 420, edge: 0.2, bleach: 0.2 })
  },

  // B23 stairwell: the custodial rota, a sun-faded printout in a plastic sleeve
  // Kenji's band with Julian the custodian; a sun-bleached gig flyer on the plaza screen's east leg
  gig502() {
    const [c, g] = sheet(420, 600, '#e9d9b4')
    g.fillStyle = '#c9503c'
    g.fillRect(0, 0, 420, 600)
    g.fillStyle = '#e9b44c'
    g.beginPath(); g.arc(210, 250, 150, 0, 6.3); g.fill()
    g.fillStyle = '#22424a'
    g.beginPath(); g.moveTo(0, 360); g.lineTo(120, 300); g.lineTo(230, 350); g.lineTo(330, 290); g.lineTo(420, 340); g.lineTo(420, 600); g.lineTo(0, 600); g.fill()
    T(g, 'THE', 210, 150, 44, '#22424a', { weight: '800' })
    T(g, '502s', 210, 250, 140, '#22424a', { weight: '800', maxW: 330 })
    T(g, 'LIVE AT TGIF', 210, 420, 50, '#e9d9b4', { weight: '800', maxW: 370 })
    T(g, 'every Friday', 210, 472, 32, '#e9b44c', { font: SERIF, weight: 'italic 700' })
    T(g, 'bad gateway, good times', 210, 548, 26, '#e9d9b4', { weight: '700', maxW: 370 })
    g.fillStyle = 'rgba(255,255,255,0.3)'
    g.fillRect(0, 0, 420, 600)
    return done(c, g, { seed: 502, specks: 220, edge: 0.3, bleach: 0.45 , weather: 0.6, kind: 'paper' })
  },

  // the plate on the closet door in the B23 stairwell
  custodialSign() {
    const [c, g] = sheet(640, 144, '#2f3a3c')
    g.strokeStyle = '#d9d4c8'; g.lineWidth = 5; g.strokeRect(10, 10, 620, 124)
    T(g, 'CUSTODIAL', 320, 98, 76, '#efe9dc', { weight: '800', maxW: 560 })
    return done(c, g, { seed: 61, specks: 120, edge: 0.2, bleach: 0.2, weather: 0.5 })
  },
  custodial() {
    const [c, g] = sheet(420, 560, '#e6e1d0')
    g.fillStyle = '#b9c4bd'
    g.fillRect(0, 0, 420, 92)
    T(g, 'CUSTODIAL · B23', 210, 46, 34, '#4d5a55', { weight: '800', maxW: 380 })
    T(g, 'AUG 2035', 210, 78, 22, '#66726c', { weight: '700' })
    g.strokeStyle = 'rgba(90,96,90,0.45)'
    g.lineWidth = 2
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(28, 150 + i * 62); g.lineTo(392, 150 + i * 62); g.stroke() }
    g.beginPath(); g.moveTo(190, 110); g.lineTo(190, 460); g.stroke()
    ;[['Mon–Fri 06:00', 'Julian Morales'], ['Mon–Fri 14:00', 'Esperanza Ruiz'], ['Mon–Fri 22:00', 'Min-jun Oh'], ['Sat–Sun 07:00', 'Deshawn Carter']].forEach(([when, who], i) => {
      T(g, when, 30, 190 + i * 62, 21, '#5d665f', { align: 'left', weight: '600', maxW: 150 })
      T(g, who, 204, 192 + i * 62, 28, '#4a524c', { align: 'left', weight: '700', maxW: 190 })
    })
    T(g, 'floors · bins · restrooms · B1 landing', 210, 500, 18, '#7a827b', { weight: '600', maxW: 380, alpha: 0.8 })
    T(g, 'thank you, Julian! ☺', 300, 440, 26, '#4a6a9a', { font: '"Bradley Hand", "Segoe Print", cursive', weight: '600', rot: -0.08, alpha: 0.8, maxW: 220 })
    g.fillStyle = 'rgba(255,255,255,0.22)'
    g.fillRect(0, 0, 420, 560)
    return done(c, g, { seed: 71, specks: 160, edge: 0.22, bleach: 0.3 })
  },

  // the sticky note by the basement machine: the address, in Dimitri's block capitals
  sshNote() {
    const [c, g] = sheet(420, 420, '#f2d95c')
    g.fillStyle = 'rgba(255,255,255,0.18)'
    g.fillRect(0, 0, 420, 70)
    g.fillStyle = 'rgba(120,90,20,0.18)'
    g.beginPath(); g.moveTo(420, 330); g.lineTo(420, 420); g.lineTo(330, 420); g.closePath(); g.fill()
    const MONO = '"Courier New", Courier, monospace'
    const ink = (t, y, size, col) => { for (const dx of [-1.2, 0, 1.2]) T(g, t, 210 + dx, y, size, col, { font: MONO, weight: '700', maxW: 392 }) }
    ink('ssh', 132, 92, '#22222b')
    ink('dimitri@10.0.3.1', 222, 64, '#22222b')
    g.strokeStyle = '#b8432f'
    g.lineWidth = 6
    g.beginPath(); g.moveTo(24, 248); g.lineTo(396, 242); g.stroke()
    ink('(from a laptop on', 318, 34, '#3f3b2c')
    ink('campus Wi-Fi)', 362, 34, '#3f3b2c')
    return done(c, g, { seed: 44, specks: 40, edge: 0.1 })
  },

  // ---- mottos (Shuyang's lines, 12-06) -------------------------------------------
  sloganConnect() {
    const [c, g] = sheet(1880, 400, DEEP)
    g.fillStyle = '#2f5e5a'
    g.fillRect(0, 300, 1880, 100)
    // one person, a line, a great many agents
    g.fillStyle = GOLD
    g.beginPath(); g.arc(150, 150, 34, 0, 6.3); g.fill()
    g.beginPath(); g.arc(150, 262, 62, Math.PI, 0); g.fill()
    g.strokeStyle = CREAM
    g.lineWidth = 6
    g.setLineDash([4, 16])
    g.beginPath(); g.moveTo(230, 200); g.lineTo(1500, 200); g.stroke()
    g.setLineDash([])
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
      g.fillStyle = G4[(i + j) % 4]
      g.fillRect(1540 + i * 48, 90 + j * 48, 30, 30)
    }
    g.fillStyle = DEEP
    g.fillRect(300, 110, 1170, 180)
    T(g, 'Connecting the human and AIs', 885, 232, 92, CREAM, { weight: '800', maxW: 1130 })
    T(g, 'LOGOOG · OUR MISSION, REVISED 2031', 885, 356, 26, '#b9d2c8', { weight: '700' })
    return done(c, g, { seed: 61, specks: 300, bleach: 0.2 })
  },

  sloganTokens() {
    const [c, g] = sheet(1880, 400, CREAM)
    // shelves of little token blocks, filed by colour
    const rnd = rng(62)
    for (let r = 0; r < 4; r++) {
      let x = 40
      while (x < 1840) {
        const w = 14 + rnd() * 46
        g.fillStyle = G4[r]
        g.globalAlpha = 0.25 + rnd() * 0.6
        g.fillRect(x, 28 + r * 26, w, 18)
        g.fillRect(1880 - x - w, 296 + r * 22, w, 15)
        x += w + 6
      }
    }
    g.globalAlpha = 1
    T(g, "Organizing the world's tokens", 940, 222, 104, INK, { weight: '800', maxW: 1760 })
    T(g, 'and making them universally accessible and useful to agents', 940, 270, 28, '#6a6152', { weight: '600' })
    return done(c, g, { seed: 62, specks: 300 })
  },

  sloganHarness() {
    const [c, g] = sheet(520, 740, '#c9503c')
    // a climber's harness: belt, two leg loops, a locking carabiner
    g.strokeStyle = CREAM
    g.lineWidth = 16
    g.beginPath(); g.ellipse(260, 250, 130, 46, 0, 0, 6.3); g.stroke()
    g.beginPath(); g.ellipse(196, 356, 56, 40, 0.3, 0, 6.3); g.stroke()
    g.beginPath(); g.ellipse(324, 356, 56, 40, -0.3, 0, 6.3); g.stroke()
    g.lineWidth = 10
    g.beginPath(); g.moveTo(212, 292); g.lineTo(200, 320); g.moveTo(308, 292); g.lineTo(320, 320); g.stroke()
    g.strokeStyle = GOLD
    g.lineWidth = 12
    g.beginPath(); g.ellipse(260, 150, 26, 44, 0, 0, 6.3); g.stroke()
    g.beginPath(); g.moveTo(260, 106); g.lineTo(260, 20); g.stroke()
    T(g, 'MOVE FAST', 260, 500, 82, CREAM, { weight: '800', maxW: 470 })
    T(g, 'WITH STABLE', 260, 570, 60, GOLD, { weight: '800', maxW: 470 })
    T(g, 'HARNESS', 260, 640, 82, CREAM, { weight: '800', maxW: 470 })
    T(g, 'Clip in before you ship.', 260, 700, 22, '#f6d9c9', { weight: '600' })
    return done(c, g, { seed: 63, bleach: 0.2 })
  },

  sloganSlop() {
    const [c, g] = sheet(1500, 300, '#e8b030')
    g.fillStyle = INK
    g.fillRect(0, 0, 1500, 22)
    g.fillRect(0, 278, 1500, 22)
    // a bucket, tipped, with nothing coming out of it
    g.save(); g.translate(170, 150); g.rotate(-0.35)
    g.beginPath(); g.moveTo(-58, -56); g.lineTo(58, -56); g.lineTo(42, 62); g.lineTo(-42, 62); g.closePath(); g.fill()
    g.strokeStyle = INK; g.lineWidth = 8
    g.beginPath(); g.arc(0, -56, 58, Math.PI, 0); g.stroke()
    g.restore()
    T(g, "DON'T SLOP.", 830, 200, 170, INK, { weight: '800', maxW: 1100 })
    for (const [x, r] of [[40, 0], [1460, 0]]) { g.fillStyle = '#f4efe2'; g.beginPath(); g.arc(x, 50, 12, 0, 6.3); g.arc(x, 250, 12, 0, 6.3); g.fill() }
    return done(c, g, { seed: 64, specks: 260, edge: 0.2, bleach: 0.25 })
  },

  slogan80() {
    const [c, g] = sheet(520, 740, '#22424a')
    // a pie chart: four fifths yours
    g.fillStyle = GOLD
    g.beginPath(); g.moveTo(260, 230); g.arc(260, 230, 150, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.6); g.closePath(); g.fill()
    g.fillStyle = '#3f7f8a'
    g.beginPath(); g.moveTo(260, 230); g.arc(260, 230, 150, -Math.PI / 2 + Math.PI * 1.6, Math.PI * 1.5); g.closePath(); g.fill()
    T(g, '80%', 286, 268, 96, DEEP, { weight: '800' })
    T(g, '80% TIME', 260, 490, 92, CREAM, { weight: '800', maxW: 470 })
    T(g, 'Four days a week on whatever', 260, 548, 26, '#b9d2c8', { weight: '600', maxW: 470 })
    T(g, 'you find interesting.', 260, 582, 26, '#b9d2c8', { weight: '600' })
    T(g, 'The fifth day is optional too.', 260, 640, 28, GOLD, { weight: '700', maxW: 470 })
    dots(g, 222, 704, 7)
    return done(c, g, { seed: 65, bleach: 0.2 })
  },

  // ---- Human Voices: what Dimitri's team shipped last ---------------------------
  hvPoster() {
    const [c, g] = sheet(700, 1000, '#f4efe2')
    const bubble = (x, y, r, col) => {
      g.fillStyle = col
      g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill()
      g.beginPath(); g.moveTo(x - r * 0.5, y + r * 0.7); g.lineTo(x - r * 0.9, y + r * 1.35); g.lineTo(x + r * 0.1, y + r * 0.95); g.fill()
    }
    bubble(250, 190, 84, G4[0]); bubble(380, 170, 70, G4[2]); bubble(470, 230, 56, G4[1])
    T(g, 'NEW IN LOGOOG SEARCH', 350, 60, 24, '#6a6152', { weight: '800' })
    T(g, 'Human Voices', 350, 400, 96, INK, { weight: '800', maxW: 640 })
    T(g, 'Search for perspective from humans.', 350, 452, 32, '#5a5246', { weight: '600', maxW: 640 })
    // a search pill and its filter chips
    g.fillStyle = '#fff'
    g.strokeStyle = '#cfc7b4'; g.lineWidth = 3
    g.beginPath(); g.roundRect(50, 510, 600, 64, 32); g.fill(); g.stroke()
    T(g, 'is it worth learning to cook', 84, 552, 28, '#3a342a', { align: 'left', weight: '500' })
    const chips = [['All', 0], ['Agents', 0], ['Human Voices', 1], ['Images', 0]]
    let cx = 50
    for (const [t, on] of chips) {
      g.font = `700 22px ${SANS}`
      const w = g.measureText(t).width + 36
      g.fillStyle = on ? G4[0] : '#e6dfcd'
      g.beginPath(); g.roundRect(cx, 596, w, 40, 20); g.fill()
      T(g, t, cx + w / 2, 624, 22, on ? '#fff' : '#5a5246', { weight: '700' })
      cx += w + 12
    }
    // one result: a person, a post
    g.fillStyle = '#fff'
    g.beginPath(); g.roundRect(50, 664, 600, 190, 14); g.fill(); g.stroke()
    g.fillStyle = G4[3]
    g.beginPath(); g.arc(104, 718, 30, 0, 6.3); g.fill()
    T(g, 'M', 104, 730, 32, '#fff', { weight: '800' })
    T(g, 'Mei T. · forum post · 2029 · 14 humans found this useful', 150, 712, 19, '#7a7264', { align: 'left', weight: '600', maxW: 480 })
    T(g, '"Burn the first ten. After that it is', 150, 762, 25, INK, { align: 'left', weight: '600', maxW: 480 })
    T(g, 'the best part of my day."', 150, 796, 25, INK, { align: 'left', weight: '600' })
    T(g, 'LAUNCH DAY · JUNE 12, 2035', 350, 908, 34, RED, { weight: '800' })
    T(g, 'built by 5 humans and 4,000 agents (the agents had notes)', 350, 950, 19, '#7a7264', { weight: '600', maxW: 640 })
    T(g, 'poster by Kalani Akana', 672, 984, 17, '#7a7264', { align: 'right', font: SERIF, weight: 'italic 700' })
    return done(c, g, { seed: 66, specks: 200 })
  },

  hvRoadmap() {
    const [c, g] = sheet(1200, 800, '#f4f3ee')
    T(g, 'HUMAN VOICES — ROADMAP', 60, 84, 50, '#2a4a8a', { align: 'left', font: HAND, weight: '700' })
    g.strokeStyle = '#2a4a8a'; g.lineWidth = 6
    g.beginPath(); g.moveTo(70, 300); g.lineTo(1130, 300); g.stroke()
    const steps = [
      [150, "Q3 '34", 'prototype', 'ranks posts by humans', 1],
      [400, "Q4 '34", 'dogfood', 'agents keep answering', 1],
      [650, "Q1 '35", 'human check', '"how was your weekend?"', 1],
      [900, 'JUN 12', 'LAUNCH', 'cake at 4:30', 1],
      [1090, "Q3 '35", 'v2', 'more humans', 0],
    ]
    for (const [x, when, what, note, ok] of steps) {
      g.fillStyle = ok ? '#2f7a4a' : '#f4f3ee'
      g.beginPath(); g.arc(x, 300, 20, 0, 6.3); g.fill(); g.stroke()
      if (ok) T(g, '✓', x, 312, 30, '#fff', { weight: '800' })
      T(g, when, x, 250, 30, '#2a4a8a', { font: HAND, weight: '700' })
      T(g, what, x, 366, 34, ok ? INK : '#8a8478', { font: HAND, weight: '700', maxW: 220 })
      T(g, note, x, 404, 22, '#5a6a8a', { font: HAND, weight: '600', maxW: 230 })
    }
    T(g, '(pretending to be humans)', 400, 432, 20, '#b8432f', { font: HAND, weight: '600' })
    g.strokeStyle = '#b8432f'; g.lineWidth = 5
    g.beginPath(); g.moveTo(1030, 356); g.lineTo(1150, 372); g.stroke()
    T(g, 'need more humans first', 980, 470, 30, '#b8432f', { font: HAND, weight: '700', rot: -0.06 })
    g.beginPath(); g.moveTo(1010, 440); g.lineTo(1080, 392); g.stroke()
    // the funnel sketch
    T(g, 'who asks:', 90, 560, 30, '#2a4a8a', { align: 'left', font: HAND, weight: '700' })
    g.fillStyle = G4[0]; g.fillRect(90, 590, 700, 44)
    g.fillStyle = G4[2]; g.fillRect(790, 590, 6, 44)
    T(g, 'agents 99.7%', 110, 622, 26, '#fff', { align: 'left', weight: '700' })
    T(g, '← humans', 812, 622, 26, INK, { align: 'left', font: HAND, weight: '700' })
    T(g, 'who answers:', 90, 700, 30, '#2a4a8a', { align: 'left', font: HAND, weight: '700' })
    g.fillStyle = G4[2]; g.fillRect(90, 724, 46, 44)
    T(g, 'us, mostly', 152, 756, 28, INK, { align: 'left', font: HAND, weight: '700' })
    T(g, 'DO NOT ERASE', 1130, 770, 24, '#b8432f', { align: 'right', font: HAND, weight: '700' })
    return done(c, g, { seed: 67, specks: 80, edge: 0.06, bleach: 0.05 })
  },

  hvDash() {
    const [c, g] = sheet(660, 900, '#fbfaf5')
    T(g, 'Human Voices · launch week', 40, 70, 34, INK, { align: 'left', weight: '800' })
    T(g, 'dashboard export · Jun 19, 2035 · printed by dimitri', 40, 104, 18, '#8a8478', { align: 'left', font: MONO, weight: '500', maxW: 580 })
    const tile = (x, y, big, small, col) => {
      g.fillStyle = '#efece2'; g.fillRect(x, y, 280, 130)
      T(g, big, x + 20, y + 72, 54, col, { align: 'left', weight: '800', maxW: 240 })
      T(g, small, x + 20, y + 108, 18, '#6a6152', { align: 'left', weight: '600', maxW: 240 })
    }
    tile(40, 140, '41.2M', 'queries', G4[0])
    tile(340, 140, '99.7%', 'of queries from agents', G4[0])
    tile(40, 290, '1,204', 'human posts indexed', G4[3])
    tile(340, 290, '3', 'new human posts / day', G4[1])
    // new human posts per day, going down
    g.strokeStyle = '#cfc7b4'; g.lineWidth = 2
    g.strokeRect(40, 460, 580, 200)
    T(g, 'new human posts per day', 52, 486, 16, '#6a6152', { align: 'left', weight: '600' })
    g.strokeStyle = G4[1]; g.lineWidth = 5
    g.beginPath()
    ;[[60, 500], [140, 520], [220, 560], [300, 590], [380, 612], [460, 628], [540, 640], [600, 644]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.stroke()
    T(g, 'top query:  "what do humans think about ___"', 40, 712, 21, INK, { align: 'left', font: MONO, weight: '600', maxW: 580 })
    T(g, "they're asking about us.", 70, 790, 36, '#b8432f', { align: 'left', font: HAND, weight: '700', rot: -0.03 })
    T(g, "nobody's answering.  —D", 70, 838, 36, '#b8432f', { align: 'left', font: HAND, weight: '700', rot: -0.03 })
    return done(c, g, { seed: 68, specks: 60, edge: 0.08 })
  },

  hvCake() {
    const [c, g] = sheet(600, 600, '#f6f1e6')
    g.strokeStyle = '#d9cfba'; g.lineWidth = 6
    g.strokeRect(14, 14, 572, 572)
    // a plain closed lid (Shuyang 12-14: no window): a printed scalloped ring and the baker's mark
    g.strokeStyle = '#e7a3b8'; g.lineWidth = 5
    for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832; g.beginPath(); g.arc(300 + Math.cos(a) * 112, 350 + Math.sin(a) * 112, 18, a - 1.6, a + 1.6); g.stroke() }
    g.beginPath(); g.arc(300, 350, 96, 0, 6.3); g.stroke()
    T(g, "Fe's", 300, 345, 60, '#c9788f', { font: SERIF, weight: 'italic 700' })
    T(g, 'KITCHEN · B22', 300, 386, 20, '#c9788f', { weight: '800' })
    T(g, 'CONGRATS ON LAUNCH!', 300, 110, 46, RED, { weight: '800', maxW: 540 })
    T(g, 'Human Voices 1.0', 300, 176, 44, INK, { weight: '800' })
    dots(g, 262, 556, 7)
    return done(c, g, { seed: 69, specks: 120, edge: 0.14 })
  },

  hvTee() {
    const [c, g] = sheet(500, 600, '#27405e')
    g.fillStyle = 'rgba(0,0,0,0.18)'
    g.fillRect(0, 290, 500, 6)
    g.fillStyle = '#1f3450'
    g.beginPath(); g.ellipse(250, 0, 90, 46, 0, 0, Math.PI); g.fill()
    const bubble = (x, y, r, col) => {
      g.fillStyle = col
      g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill()
      g.beginPath(); g.moveTo(x - r * 0.5, y + r * 0.7); g.lineTo(x - r * 0.9, y + r * 1.35); g.lineTo(x + r * 0.1, y + r * 0.95); g.fill()
    }
    bubble(190, 170, 48, G4[0]); bubble(264, 158, 40, G4[2]); bubble(318, 192, 32, G4[1])
    T(g, 'Human Voices', 250, 330, 54, '#f4efe2', { weight: '800', maxW: 420 })
    T(g, "LAUNCH CREW '35", 250, 374, 26, GOLD, { weight: '800' })
    T(g, 'I asked a human', 250, 470, 24, '#b9c9de', { weight: '600' })
    return done(c, g, { seed: 70, specks: 40, edge: 0.2, bleach: 0.05 })
  },

  // ---- the door from the B23 office onto the B22 footbridge (BridgeDoorFable.jsx) -------------
  // a laminated facilities notice taped inside the glass
  bridgeClosed() {
    const [c, g] = sheet(720, 540, '#f1ead6')
    g.fillStyle = '#c9503c'; g.fillRect(0, 0, 720, 150)
    T(g, 'BRIDGE CLOSED', 360, 104, 78, '#f6efdc', { weight: '800', maxW: 660 })
    T(g, 'Deck not inspected since 2035.', 360, 238, 40, INK, { weight: '700', maxW: 640 })
    T(g, 'Do not use. Take the stairs.', 360, 296, 40, INK, { weight: '700', maxW: 640 })
    g.fillStyle = INK; g.fillRect(60, 356, 600, 4)
    T(g, 'This door is alarmed.', 60, 414, 30, INK, { weight: '600', align: 'left' })
    T(g, 'The alarm is also not inspected.', 60, 456, 30, INK, { weight: '600', align: 'left' })
    T(g, 'Logoog Facilities · B23', 660, 512, 22, '#7a7260', { weight: '600', align: 'right' })
    tapeCorners(g, 720)
    return done(c, g, { seed: 611, specks: 60, edge: 0.14, bleach: 0.1 })
  },
  // the exit sign over it, unlit: green letters on a yellowed white face
  exitSign() {
    const [c, g] = sheet(400, 200, '#e4dcc6')
    g.strokeStyle = '#b9b09a'; g.lineWidth = 8; g.strokeRect(6, 6, 388, 188)
    T(g, 'EXIT', 200, 142, 128, '#3f7a52', { weight: '800' })
    return done(c, g, { seed: 612, specks: 40, edge: 0.2, bleach: 0.04 })
  },
  hvSticker: () => sticker('#4f9a5a', '#f4f1e8', ['ASK A', 'HUMAN'], { sub: 'Human Voices · 2035' }),

  // ---- stickers ----------------------------------------------------------------
  stickAgent: () => sticker('#3d6f9e', '#f4f1e8', ['IT WORKS ON', 'MY AGENT']),
  stickReorg: () => sticker('#2f5e5a', '#f6e9c8', ['I SURVIVED THE', "REORG OF '29"], { sub: "(and '30, and '31)" }),
  stickDebt: () => sticker('#e9b44c', '#2f2c27', ['ASK ME ABOUT', 'MY TECH DEBT']),
  stickHuman: () => sticker('#b8432f', '#f6e9c8', ['100% HUMAN', 'WRITTEN'], { sub: 'results may vary' }),
}

// ---------------------------------------------------------------------------
// Name-finding spots (docs/script/names.md, 12-06): small things around the
// campus that still carry somebody's name. Wording is fixed by that file.
// ---------------------------------------------------------------------------
const BRASS_INK = '#3d2c12'
Object.assign(GAGS, {
  // 1: enamel plaque on the shuttle stop outside the south gate
  nameShuttle() {
    const [c, g] = sheet(560, 400, '#2f6f7a')
    g.strokeStyle = '#efe6cf'
    g.lineWidth = 6
    g.strokeRect(16, 16, 528, 368)
    T(g, 'SHUTTLE DRIVER', 280, 82, 48, '#efe6cf', { weight: '800', maxW: 480 })
    T(g, 'OF THE YEAR 2031', 280, 136, 48, '#e9b44c', { weight: '800', maxW: 480 })
    g.fillStyle = '#efe6cf'
    g.fillRect(90, 164, 380, 4)
    T(g, 'Mehmet Yilmaz', 280, 246, 66, '#fff6e0', { font: SERIF, weight: 'italic 700', maxW: 480 })
    T(g, "he waits for you. don't make him.", 280, 330, 27, '#efe6cf', { weight: '600', maxW: 480 })
    return done(c, g, { seed: 301, specks: 200, edge: 0.3, bleach: 0.3 , weather: 0.75 })
  },
  // the stop's own flag sign
  shuttleStop() {
    const [c, g] = sheet(400, 400, '#e9b44c')
    g.fillStyle = '#22424a'
    g.beginPath(); g.roundRect(70, 90, 260, 150, 26); g.fill()
    g.fillStyle = '#e9b44c'
    for (let i = 0; i < 4; i++) g.fillRect(92 + i * 58, 112, 42, 52)
    g.fillStyle = '#22424a'
    g.beginPath(); g.arc(130, 250, 28, 0, 6.3); g.arc(270, 250, 28, 0, 6.3); g.fill()
    g.fillStyle = '#e9b44c'
    g.beginPath(); g.arc(130, 250, 11, 0, 6.3); g.arc(270, 250, 11, 0, 6.3); g.fill()
    T(g, 'SHUTTLE', 200, 348, 62, '#22424a', { weight: '800', maxW: 330 })
    return done(c, g, { seed: 302, specks: 160, edge: 0.3, bleach: 0.4 , weather: 0.9 })
  },
  // 2: the duty board behind the guard-booth window
  nameDuty() {
    const [c, g] = sheet(600, 370, '#eef0ea')
    g.fillStyle = '#4d5a55'
    g.fillRect(0, 0, 600, 20); g.fillRect(0, 350, 600, 20); g.fillRect(0, 0, 20, 370); g.fillRect(580, 0, 20, 370)
    T(g, 'ON DUTY:', 50, 120, 40, '#3a4046', { align: 'left', weight: '800' })
    T(g, 'Desmond Clarke', 252, 124, 54, '#1f3f8a', { align: 'left', font: HAND, weight: '700', rot: -0.03, maxW: 300 })
    g.fillStyle = '#9aa29c'
    g.fillRect(50, 160, 500, 3)
    T(g, 'last round 08/28/2035 23:40', 50, 232, 38, '#1f3f8a', { align: 'left', font: HAND, weight: '700', maxW: 500 })
    T(g, '— all quiet', 50, 296, 40, '#1f3f8a', { align: 'left', font: HAND, weight: '700', rot: -0.02 })
    return done(c, g, { seed: 303, specks: 90, edge: 0.12, bleach: 0.1 , weather: 0.3, kind: 'paper' })
  },
  // 3: brass tag at the foot of the crape myrtle
  nameBrass() {
    const [c, g] = sheet(640, 260, '#b08a3e')
    const gr = g.createLinearGradient(0, 0, 640, 260)
    gr.addColorStop(0, '#c9a352'); gr.addColorStop(0.5, '#a57f36'); gr.addColorStop(1, '#8c6a2c')
    g.fillStyle = gr
    g.fillRect(0, 0, 640, 260)
    g.strokeStyle = BRASS_INK
    g.lineWidth = 4
    g.strokeRect(14, 14, 612, 232)
    for (const [x, y] of [[32, 32], [608, 32], [32, 228], [608, 228]]) { g.fillStyle = '#6a4f1e'; g.beginPath(); g.arc(x, y, 7, 0, 6.3); g.fill() }
    T(g, 'Planted by Bea Lindholm,', 320, 96, 44, BRASS_INK, { font: SERIF, weight: '700', maxW: 540 })
    T(g, 'grounds crew, 1999.', 320, 148, 44, BRASS_INK, { font: SERIF, weight: '700', maxW: 540 })
    T(g, "Water it or she'll know.", 320, 212, 32, BRASS_INK, { font: SERIF, weight: 'italic 700', maxW: 540 })
    g.fillStyle = 'rgba(70,110,90,0.18)'
    for (let i = 0; i < 40; i++) g.fillRect((i * 97) % 640, (i * 53) % 260, 14 + (i % 5) * 6, 5 + (i % 3) * 4)
    return done(c, g, { seed: 304, specks: 240, edge: 0.3, bleach: 0.15 , weather: 0.5, kind: 'wood' })
  },
  // 4: nameplate on the B21 front desk
  nameDesk() {
    const [c, g] = sheet(640, 220, '#f1ead8')
    g.fillStyle = '#2f5f9a'
    g.fillRect(0, 0, 640, 70)
    T(g, 'FRONT DESK', 320, 52, 44, '#f1ead8', { weight: '800' })
    T(g, 'You were greeted by:', 320, 116, 30, '#5a5a52', { weight: '600' })
    T(g, 'Rosa Delgado', 320, 184, 58, INK, { weight: '800', maxW: 580 })
    return done(c, g, { seed: 305, specks: 80, edge: 0.14, bleach: 0.12 })
  },
  // 5: sticker by the bell of one of the campus bikes
  nameBell() {
    const [c, g] = sheet(480, 280, '#f4efe2')
    g.strokeStyle = RED
    g.lineWidth = 10
    g.strokeRect(10, 10, 460, 260)
    T(g, 'this one is', 240, 78, 44, '#1f3f8a', { font: HAND, weight: '700' })
    T(g, "Hana Kobayashi's.", 240, 144, 56, '#1f3f8a', { font: HAND, weight: '700', maxW: 420, rot: -0.02 })
    T(g, 'yes, I can tell them apart.', 240, 226, 34, '#1f3f8a', { font: HAND, weight: '700', maxW: 420 })
    return done(c, g, { seed: 306, specks: 120, edge: 0.2, bleach: 0.25 , weather: 0.6, kind: 'paper' })
  },
  // 6: scratched through the red paint of the footbridge stair's handrail. nameScratch is the close
  // look (a length of the rail), nameScratchRail the bare scratches that lie on the rail in the world.
  nameScratch() {
    const [c, g] = sheet(900, 260, '#b9b2a4')
    const tube = g.createLinearGradient(0, 50, 0, 210)
    tube.addColorStop(0, '#a53a1e'); tube.addColorStop(0.25, '#e2603a'); tube.addColorStop(0.55, '#d9502b'); tube.addColorStop(1, '#8f2f18')
    g.fillStyle = tube; g.fillRect(0, 50, 900, 160)
    g.fillStyle = 'rgba(120,50,20,0.3)'
    for (let i = 0; i < 26; i++) g.fillRect((i * 131) % 900, 60 + (i * 71) % 140, 30 + (i % 7) * 12, 4 + (i % 4) * 4)
    for (const [dx, col] of [[2, 'rgba(90,30,10,0.7)'], [0, '#e8dccb']]) T(g, 'Ravi + Noor were here 2027', 450 + dx, 150 + dx, 58, col, { font: HAND, weight: '700', maxW: 800, rot: -0.01 })
    return done(c, g, { seed: 307, specks: 200, edge: 0.2, bleach: 0.15, weather: 0.5 })
  },
  nameScratchRail() {
    const [c, g] = sheet(1200, 104, '#000')
    g.clearRect(0, 0, 1200, 104)
    for (const [dx, col] of [[2, 'rgba(110,40,16,0.9)'], [0, '#efe6d6']]) T(g, 'Ravi + Noor were here 2027', 600 + dx, 72 + dx, 74, col, { font: HAND, weight: '700', maxW: 1160 })
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  },
  // 7: the cornerstone of B24, shaken loose
  nameStone() {
    const [c, g] = sheet(760, 480, '#a39c8e')
    g.fillStyle = 'rgba(60,56,50,0.12)'
    for (let i = 0; i < 260; i++) g.fillRect((i * 173) % 760, (i * 97) % 480, 3 + (i % 5), 2 + (i % 3))
    for (const [dx, col] of [[3, 'rgba(235,230,215,0.55)'], [0, '#4a463e']]) {
      T(g, 'B24 · 1996', 380 + dx, 200 + dx, 120, col, { font: SERIF, weight: '700', maxW: 660 })
      T(g, 'site foreman: Stan Nowicki', 380 + dx, 330 + dx, 60, col, { font: SERIF, weight: '700', maxW: 660 })
    }
    g.strokeStyle = 'rgba(50,46,40,0.6)'
    g.lineWidth = 3
    g.beginPath(); g.moveTo(610, 0); g.lineTo(650, 90); g.lineTo(700, 130); g.lineTo(760, 150); g.stroke()
    return done(c, g, { seed: 308, specks: 320, edge: 0.34, bleach: 0.1 , weather: 0.6, kind: 'stone' })
  },
  // 8: sticker on the service ladder of the plaza screen gantry
  nameAV() {
    const [c, g] = sheet(600, 380, '#16181a')
    g.fillStyle = '#e9b44c'
    g.fillRect(0, 0, 600, 120)
    T(g, 'GEEK SQUARE AV', 300, 84, 62, '#16181a', { weight: '800', maxW: 540 })
    T(g, "if it's too loud,", 300, 196, 46, '#f1ead8', { weight: '700', maxW: 540 })
    T(g, 'tell Bao Tran.', 300, 256, 54, '#e9b44c', { weight: '800', maxW: 540 })
    T(g, "he won't fix it.", 300, 326, 46, '#f1ead8', { weight: '700', maxW: 540 })
    return done(c, g, { seed: 309, specks: 200, edge: 0.25, bleach: 0.3 , weather: 0.7 })
  },
  // 9: wraps a mug in the B23 office (text sits a quarter turn round, facing the room)
  nameMug() {
    const [c, g] = sheet(1024, 256, '#f3efe6')
    g.fillStyle = RED
    g.fillRect(0, 0, 1024, 22); g.fillRect(0, 234, 1024, 22)
    T(g, '#coffee-incident', 256, 84, 44, INK, { weight: '800', maxW: 300 })
    T(g, 'SURVIVOR', 256, 142, 58, RED, { weight: '800', maxW: 300 })
    T(g, '(it was me) —Camille Moreau', 256, 204, 30, '#1f3f8a', { font: HAND, weight: '700', maxW: 310 })
    const t = done(c, g, { seed: 310, specks: 60, edge: 0, bleach: 0.05 })
    return t
  },
  // 10: label-maker tape on a rack in the basement
  nameRack() {
    const [c, g] = sheet(900, 150, '#f2f0e6')
    g.strokeStyle = '#16181a'
    g.lineWidth = 6
    g.strokeRect(8, 8, 884, 134)
    T(g, 'rack 7 · if lost, return to Sven Lindqvist', 450, 96, 46, '#16181a', { font: '"Courier New", monospace', weight: '700', maxW: 840 })
    return done(c, g, { seed: 311, specks: 60, edge: 0.12, bleach: 0.1 })
  },
})

// ---------------------------------------------------------------------------
// Campus Tree Walk: small enamel plaques on short stakes at the foot of one
// tree of each kind (TreePlaquesFable.jsx). Stop 1 is the crape myrtle, whose
// wording is fixed by docs/script (4-2): it holds the ssh password.
// ---------------------------------------------------------------------------
function treeTag(stop, name, latin, lines, seed) {
  const [c, g] = sheet(720, 520, '#2f4a3a')
  g.fillStyle = '#3a5a46'
  g.fillRect(0, 0, 720, 96)
  g.fillStyle = '#9fc27a'
  g.beginPath(); g.ellipse(58, 50, 30, 15, -0.7, 0, 6.3); g.fill()
  T(g, 'CAMPUS TREE WALK · STOP ' + stop, 104, 62, 34, '#eee6cc', { align: 'left', weight: '800', maxW: 580 })
  T(g, name, 40, 186, 76, '#f6e9c8', { align: 'left', font: SERIF, weight: '700', maxW: 640 })
  T(g, latin, 42, 236, 32, '#b9c9a8', { align: 'left', font: SERIF, weight: 'italic 400', maxW: 640 })
  g.fillStyle = '#6f8a62'
  g.fillRect(40, 262, 640, 3)
  lines.forEach((l, i) => T(g, l, 40, 312 + i * 40, lines.length > 4 ? 26 : 30, i >= lines.length - 2 && lines.length > 4 ? '#f1d9a0' : '#dfe6cc', { align: 'left', weight: '600', maxW: 640 }))
  if (stop === 1) T(g, 'Campus plant guide · drawn by Soo-ah Han', 680, 502, 17, '#b9c9a8', { align: 'right', font: SERIF, weight: 'italic 700' })
  g.strokeStyle = '#1d2f24'
  g.lineWidth = 8
  g.strokeRect(4, 4, 712, 512)
  return done(c, g, { seed, specks: 260, edge: 0.3, bleach: 0.2, weather: stop === 1 ? 0.5 : 0.8 })
}
Object.assign(GAGS, {
  treeTagMyrtle: () => treeTag(1, 'Crape Myrtle', 'Lagerstroemia indica', [
    'Blooms all summer, up to a hundred days.',
    'Smooth bark. Scratch the trunk gently',
    'and the leaves seem to shiver.',
    'The only crape myrtle on campus.',
    'Planted in 1999. The fountain was built around it.',
  ], 401),
  treeTagOak: () => treeTag(2, 'Coast Live Oak', 'Quercus agrifolia', ['Evergreen. It was here before the campus,', 'and before the orchard before that.', 'Please do not park under it.'], 402),
  treeTagRedwood: () => treeTag(3, 'Coast Redwood', 'Sequoia sempervirens', ['Planted in 1999 at knee height.', 'Still growing. It is in no hurry.'], 403),
  treeTagPlane: () => treeTag(4, 'London Plane', 'Platanus × acerifolia', ['A sycamore, more or less.', 'Sheds its bark in plates. This is normal.'], 404),
  treeTagPistache: () => treeTag(5, 'Chinese Pistache', 'Pistacia chinensis', ['Turns red every November,', 'whether or not anyone is looking.'], 405),
  treeTagOlive: () => treeTag(6, 'Olive', 'Olea europaea', ['The fruit stains the paving.', 'Facilities has stopped fighting it.'], 406),
  treeTagPine: () => treeTag(7, 'Canary Island Pine', 'Pinus canariensis', ['Needles in threes.', 'Drops its cones without warning.'], 407),
})

// ---------------------------------------------------------------------------
// Name spots, batches 2 and 3 (docs/script/names.md rows 11-43): small labels,
// notes and tags. One factory, a few materials; wording is fixed by that file.
// ---------------------------------------------------------------------------
const EGG_STYLE = {
  note: { bg: '#f2dc7a', ink: '#1f3f8a', font: HAND },
  pink: { bg: '#f3b8c8', ink: '#2a241c', font: HAND },
  paper: { bg: '#f1ead8', ink: '#2a241c', font: SANS },
  hand: { bg: '#f1ead8', ink: '#1f3f8a', font: HAND },
  tape: { bg: '#e6dcc0', ink: '#16181a', font: HAND },
  brass: { bg: '#b08a3e', ink: '#3d2c12', font: SERIF },
  label: { bg: '#f2f0e6', ink: '#16181a', font: '"Courier New", monospace' },
  cloth: { bg: '#e6dfcf', ink: '#8a2a22', font: SANS },
  wood: { bg: '#7a6a55', ink: '#ecdcb4', font: HAND }, // knife cuts: pale fresh wood, a dark lower edge (bare, no backing)
  board: { bg: '#f4f4ee', ink: '#1f3f8a', font: HAND },
  plate: { bg: '#2a2d2f', ink: '#f1ead8', font: SANS },
  sign: { bg: '#c9503c', ink: '#fff6e0', font: SANS },
  ribbon: { bg: '#e9d24a', ink: '#3a2c1c', font: HAND },
  wall: { bg: '#e0dbd0', ink: '#6a6a66', font: HAND },
}
export const EGG_BARE = new Set(['wall', 'board', 'wood'])
function eggArt(style, lines, w, h, seed, opt = {}) {
  const st = EGG_STYLE[style]
  const W = 900
  const H = Math.round((W * h) / w)
  const [c, g] = sheet(W, H, st.bg)
  // written or cut straight into a surface: no sheet behind it, the wall / board / plank shows through (user 12-09)
  const bare = EGG_BARE.has(style)
  if (bare) g.clearRect(0, 0, W, H)
  if (style === 'brass') {
    const gr = g.createLinearGradient(0, 0, W, H)
    gr.addColorStop(0, '#c9a352'); gr.addColorStop(0.5, '#a57f36'); gr.addColorStop(1, '#8c6a2c')
    g.fillStyle = gr
    g.fillRect(0, 0, W, H)
  }
  if (style === 'label' || style === 'brass' || style === 'plate' || style === 'sign') {
    g.strokeStyle = st.ink
    g.lineWidth = Math.max(4, H * 0.03)
    g.strokeRect(g.lineWidth, g.lineWidth, W - 2 * g.lineWidth, H - 2 * g.lineWidth)
  }
  if (style === 'cloth') {
    g.strokeStyle = '#8a8474'
    g.lineWidth = 5
    g.setLineDash([22, 14])
    g.strokeRect(18, 18, W - 36, H - 36)
    g.setLineDash([])
  }
  const inks = opt.inks || []
  const n = lines.length
  const pad = 60
  const lh = (H - pad * 0.9) / n
  lines.forEach((l, i) => {
    const size = Math.min(lh * 0.74, opt.size || 400)
    const y = pad * 0.45 + lh * (i + 0.72)
    const col = inks[i] || st.ink
    const o = { font: opt.fonts ? opt.fonts[i] || st.font : st.font, weight: opt.weights ? opt.weights[i] || '700' : '700', maxW: W - pad * 2, align: opt.align || 'center', rot: style === 'note' || style === 'hand' ? (i % 2 ? 0.012 : -0.014) : 0 }
    const x = o.align === 'left' ? pad : W / 2
    if (style === 'wood') T(g, l, x + 3, y + 4, size, 'rgba(30,20,10,0.75)', o)
    T(g, l, x, y, size, col, o)
  })
  if (bare) {
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }
  return done(c, g, { seed, specks: opt.specks ?? 120, edge: opt.edge ?? 0.18, bleach: 0.12, weather: opt.weather || 0, kind: opt.kind || 'paper' })
}
// [art name, style, lines, width m, height m, options]; sizes are reused by NameSpotsFable.jsx
export const EGG_ARTS = [
  ['eggRvPoster', 'tape', ["first one here. it's quiet. you'll like it.", '— Marguerite Dubois, ranger no. 1, 2043'], 0.3, 0.085],
  ['eggRangerLog', 'paper', ['RANGER LOG — sign when you leave', '2043  Marguerite D.', '2044  Kwame Mensah', '2044  Leilani Kahale', '2045  Astrid Nilsen', '2046  Ian C.', '2046  ____________'], 0.26, 0.2,
    { align: 'left', fonts: [SANS, HAND, HAND, HAND, HAND, HAND, HAND], inks: [INK, '#1f3f8a', '#2d5a3a', '#6b2d3a', '#1f1f1f', '#1f3f8a', '#8a8474'], weights: ['800'] }],
  ['eggVest', 'cloth', ['GROUNDS CREW · property of Hector Salazar'], 0.16, 0.03],
  ['eggBoothKey', 'label', ['B25 roof key — sign out with Farid Haidari'], 0.3, 0.07, { weather: 0.5, kind: 'paper' }],
  ['eggBench', 'wood', ['Deja & Imani missed the 5:15. again.'], 0.9, 0.13, { weather: 0.7, kind: 'wood' }],
  ['eggNorthBench', 'brass', ["Reserved for Abebe Girma's 3 pm nap.", 'est. 2014'], 0.34, 0.1, { weather: 0.6, kind: 'wood' }],
  ['eggWifi', 'hand', ['Wi-Fi questions → Siobhan Kelly, helpdesk.', '(the password has not changed. please stop.)'], 0.34, 0.1],
  ['eggTechJar', 'note', ['tech debt jar · IOU $5', '— Anjali Deshmukh'], 0.24, 0.14],
  ['eggSwim', 'hand', ['To Olu — lane 3 misses you. Coach Tatiana Petrova'], 0.3, 0.06],
  ['eggPrinter', 'label', ['PAPER JAM? call Dmitry. no, the other one.', 'Dmitry Sokolov, IT'], 0.32, 0.1],
  ['eggWarden', 'sign', ['FLOOR WARDEN: Yusuf Aydin'], 0.44, 0.11],
  ['eggHeight', 'wall', ['———  Anzhi 2024 (bring your kid to work day)', '', '———  Anzhi 2021', '', '', '———  Anzhi 2019'], 0.6, 0.5, { align: 'left', size: 46, specks: 20, edge: 0 }],
  ['eggCable', 'label', ['do not unplug. seriously. — Giulia Romano, netops'], 0.4, 0.07],
  ['eggRibbon', 'ribbon', ['for Nomvula Dlamini, who ran this loop every morning'], 0.62, 0.075, { weather: 0.6, kind: 'paper' }],
  ['eggFridge', 'note', ['whoever took my bento: I know.', '— Haruka Nishimura'], 0.22, 0.14],
  ['eggSnacks', 'paper', ['STANDUP SNACKS', 'Mon  Karthik Subramanian', 'Tue  Wenjing Zhao', 'Wed  Linh Pham', 'Thu  (nobody)', 'Fri  Kenji (sorry)'], 0.36, 0.42,
    { align: 'left', fonts: [SANS, HAND, HAND, HAND, HAND, HAND], inks: [RED, '#1f3f8a', '#2d5a3a', '#6b2d3a', '#8a8474', '#1f1f1f'], weights: ['800'], size: 62 }],
  ['eggPlant', 'tape', ['please water. Jiho Seo is on leave until', '(never mind)'], 0.26, 0.09],
  ['eggTabs', 'board', ['tabs. — Sneha Kulkarni', 'spaces. — Yu-ting Hsieh', "the agents don't care. — the agents"], 0.62, 0.26, { align: 'left', inks: ['#1f3f8a', '#b0302a', '#2d6a3a'], fonts: [HAND, SERIF, '"Courier New", monospace'], specks: 20, edge: 0 }],
  ['eggTrophy', 'brass', ['MOST LGTMs 2031', 'Haoran Sun'], 0.17, 0.08],
  ['eggHotpot', 'pink', ['Quang Huynh owes this team hotpot.', '— everyone'], 0.22, 0.12],
  ['eggBooked', 'plate', ['BOOKED: Divya Menon', 'recurring · forever'], 0.36, 0.13],
  ['eggMahjong', 'tape', ['Friday 5 pm. bring cash.', '— Jiayi Tang'], 0.28, 0.13],
  ['eggBadge', 'paper', ['SPARE BADGE', 'Minseo Kwon', '(lost: 4 times)'], 0.12, 0.16, { inks: ['#2f5f9a', INK, RED], weights: ['800', '800', '600'] }],
]
EGG_ARTS.forEach(([name, style, lines, w, h, opt], i) => { GAGS[name] = () => eggArt(style, lines, w, h, 500 + i, opt) })

// 33: stencilled on the asphalt of the old lot (transparent, so the paving shows through the worn paint)
GAGS.eggParking = () => {
  const c = document.createElement('canvas')
  c.width = 1200
  c.height = 380
  const g = c.getContext('2d')
  T(g, 'RESERVED · VANPOOL CAPTAIN', 600, 150, 76, 'rgba(238,232,214,0.85)', { weight: '800', maxW: 1120 })
  T(g, 'Lorenzo Ricci', 600, 300, 120, 'rgba(238,232,214,0.85)', { weight: '800', maxW: 1120 })
  g.globalCompositeOperation = 'destination-out'
  let s = 9
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${0.3 + rnd() * 0.6})`; g.fillRect(rnd() * 1200, rnd() * 380, 4 + rnd() * 26, 2 + rnd() * 7) }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// shared with feTextures.js
// B23 2F meeting-room plates (OfficeHallFable MEETING): name, room number, and the booking panel
// under it showing the last thing it knew
;[['LAVA', 'TREE', 'B23-2-01', 'Next: never (probably)'], ["FISHERMAN'S", 'WHARF', 'B23-2-02', 'Booked by 412 people'], ['404', 'ROOM NOT FOUND', 'B23-2-03', 'You are here anyway']].forEach(([a, b, no, note], i) => {
  GAGS['roomPlate' + (i + 1)] = () => {
    const [c, g] = sheet(400, 600, '#f1ede2')
    g.fillStyle = ['#3d6f9e', '#b5533c', '#d2a03c'][i]; g.fillRect(0, 0, 400, 26)
    T(g, a, 30, 110, a.length > 8 ? 46 : a.length > 5 ? 58 : 70, '#2a2d2f', { align: 'left', weight: '900', maxW: 340 })
    T(g, b, 30, 172, b.length > 8 ? 34 : 58, '#2a2d2f', { align: 'left', weight: '900', maxW: 340 })
    T(g, no + ' · seats 8', 30, 226, 24, '#6a665c', { align: 'left', weight: '600' })
    g.fillStyle = '#17191a'; g.fillRect(24, 270, 352, 300)
    T(g, 'AVAILABLE', 44, 330, 34, '#7fe0a0', { align: 'left', weight: '800' })
    T(g, 'since 08/28/2035', 44, 372, 22, '#9aa39c', { align: 'left', font: MONO })
    T(g, note, 44, 440, 22, '#d9d4c8', { align: 'left', maxW: 312 })
    T(g, 'Tap to book. Humans welcome.', 44, 540, 18, '#6f7772', { align: 'left', maxW: 312 })
    return done(c, g, { seed: 230 + i, specks: 60, edge: 0.12, bleach: 0.1 })
  }
})

// What is still on the three meeting-room whiteboards (user 12-19: more gags). Marker straight on the
// board: strokes only on a clear sheet, so the Decal lays them on the white panel (no backing patch).
const BOARD_HAND = '"LC Hand Latin", ' + HAND
const BLUE = '#2a4a8a'
const REDM = '#b8402f'
const GREENM = '#2f6a45'
const BLACKM = '#2a2d2f'
function board(draw) {
  const [c, g] = sheet(1000, 460, '#000')
  g.clearRect(0, 0, 1000, 460)
  // drawn three times a hair apart: a pen face fattened into a marker
  const w = (s, x, y, size, col, o = {}) => { for (const [dx, dy] of [[0, 0], [1.6, 0], [0.8, 1.4]]) T(g, s, x + dx, y + dy, size, col, { font: BOARD_HAND, weight: '400', align: 'left', ...o }) }
  const line = (x0, y0, x1, y1, col, lw = 4) => { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke() }
  const boxed = (x, y, bw, bh, col) => { g.strokeStyle = col; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeRect(x, y, bw, bh) }
  draw(g, w, line, boxed)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
// 1 Lava Tree: the last retro
GAGS.meetBoard1 = () => board((g, w, line, boxed) => {
  w('RETRO', 40, 62, 50, BLACKM)
  line(40, 76, 190, 78, BLACKM)
  w('went well', 40, 128, 34, GREENM)
  w('+ the agents shipped it', 50, 172, 30, GREENM)
  w('+ nobody got paged', 50, 212, 30, GREENM)
  w('+ snacks', 50, 252, 30, GREENM)
  w('went badly', 400, 128, 34, REDM)
  w('- nobody knows what shipped', 410, 172, 30, REDM)
  w('- the agents wrote this retro', 410, 212, 30, REDM)
  w('  (it was very positive)', 410, 252, 28, REDM)
  w('ACTION ITEMS', 40, 330, 34, BLUE)
  w('1. find an owner.  must be human.', 50, 374, 30, BLUE)
  w('2. see 1', 50, 414, 30, BLUE)
  boxed(690, 300, 280, 124, BLACKM)
  w('DO NOT ERASE', 708, 348, 32, BLACKM)
  w('(since 2031)', 742, 394, 28, BLACKM)
})
// 2 Fisherman's Wharf: the agenda
GAGS.meetBoard2 = () => board((g, w, line, boxed) => {
  w('AGENDA', 40, 62, 50, BLACKM)
  line(40, 76, 215, 78, BLACKM)
  w('1. could this meeting have been a prompt?', 50, 132, 32, BLUE)
  w('2. yes', 50, 178, 32, BLUE)
  w('3. adjourn', 50, 224, 32, BLUE)
  w('ran 55 min over.', 300, 224, 28, REDM, { rot: -0.03 })
  w('attendance', 40, 306, 34, BLACKM)
  w('humans', 50, 350, 30, BLACKM)
  for (let i = 0; i < 2; i++) line(190 + i * 16, 326, 190 + i * 16, 356, BLACKM)
  w('agents', 50, 398, 30, BLACKM)
  for (let i = 0; i < 23; i++) line(190 + i * 16 + Math.floor(i / 5) * 12, 374, 190 + i * 16 + Math.floor(i / 5) * 12, 404, BLACKM)
  for (let k = 0; k < 4; k++) line(184 + k * 92, 400, 262 + k * 92, 378, BLACKM)
  w('...', 652, 398, 30, BLACKM)
  w('who ordered', 730, 318, 28, GREENM)
  w('the crab?', 748, 354, 28, GREENM)
  w('not us. we are in', 706, 396, 24, REDM)
  w('Mountain Park.', 722, 426, 24, REDM)
})
// 3 404: the roadmap that isn't
GAGS.meetBoard3 = () => board((g, w, line, boxed) => {
  w('Q4 ROADMAP', 40, 62, 50, BLACKM)
  line(40, 76, 300, 78, BLACKM)
  boxed(50, 120, 170, 70, BLUE); w('idea', 100, 166, 32, BLUE)
  line(226, 155, 290, 155, BLUE); line(290, 155, 276, 145, BLUE); line(290, 155, 276, 165, BLUE)
  boxed(296, 120, 170, 70, BLUE); w('???', 350, 166, 34, BLUE)
  line(472, 155, 536, 155, BLUE); line(536, 155, 522, 145, BLUE); line(536, 155, 522, 165, BLUE)
  boxed(542, 120, 190, 70, BLUE); w('launch', 584, 166, 32, BLUE)
  w('ask the agents what ??? is', 300, 232, 26, REDM, { rot: -0.02 })
  w('they said "it depends"', 330, 266, 26, GREENM, { rot: -0.02 })
  w('PARKING LOT', 40, 340, 34, BLACKM)
  w('- why do we still have a parking lot', 50, 384, 30, BLACKM)
  w('- who booked this room. it is not on the map', 50, 424, 30, BLACKM)
  w('this meeting', 790, 100, 28, REDM)
  w('was not found.', 780, 134, 28, REDM)
})

export { sheet, T, done, rng, SANS, SERIF, HAND, MONO }

function calPage(m) {
  const [c, g] = sheet(300, 420, '#f6f0e0')
  const sky = { 6: ['#f0c27a', '#f6dca0', '#d99a5a', '#2f5e5a'], 7: ['#e9a36a', '#f6d08a', '#c97a4a', '#3a5a4a'], 8: ['#d9a07a', '#f0c890', '#b9704a', '#4a5a44'], 9: ['#c9b48a', '#f1dfae', '#b98a5a', '#3f5e58'] }[m]
  g.fillStyle = sky[0]; g.fillRect(0, 0, 300, 130)
  g.fillStyle = sky[1]; g.beginPath(); g.arc(210 - (m - 6) * 34, 62, 30, 0, 6.3); g.fill()
  g.fillStyle = sky[2]; g.beginPath(); g.moveTo(0, 96); g.bezierCurveTo(80, 60, 180, 110, 300, 78); g.lineTo(300, 130); g.lineTo(0, 130); g.fill()
  g.fillStyle = sky[3]; g.beginPath(); g.moveTo(0, 116); g.bezierCurveTo(100, 98, 200, 126, 300, 108); g.lineTo(300, 130); g.lineTo(0, 130); g.fill()
  g.fillStyle = '#c9503c'; g.fillRect(0, 130, 300, 44)
  T(g, ['JUNE', 'JULY', 'AUGUST', 'SEPTEMBER'][m - 6] + ' 2046', 150, 162, 30, '#f6f0e0', { weight: '800' })
  'SMTWTFS'.split('').forEach((d, i) => T(g, d, 36 + i * 38, 200, 16, '#8a8474', { weight: '800' }))
  const first = new Date(Date.UTC(2046, m - 1, 1)).getUTCDay()
  const days = new Date(Date.UTC(2046, m, 0)).getUTCDate()
  for (let d = 1; d <= days; d++) {
    const k = d + first - 1
    const x = 36 + (k % 7) * 38
    const y = 232 + Math.floor(k / 7) * 34
    T(g, String(d), x, y, 18, '#2a241c', { weight: '600' })
    if (m === 6 && d === 14) { g.strokeStyle = '#c9503c'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y - 7, 17, 15, 0, 0, 6.3); g.stroke() }
  }
  if (m === 6) T(g, 'day one', 222, 300, 19, '#c9503c', { font: HAND })
  g.fillStyle = '#8a8474'; g.beginPath(); g.arc(150, 12, 6, 0, 6.3); g.fill()
  return done(c, g, { seed: 303 + m })
}
