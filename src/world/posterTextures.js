import * as THREE from 'three'
import { GAGS } from './gagTextures.js'
import { FE_ARTS } from './feTextures.js'
import { mulberry32 } from './random.js'

// Hand-drawn (well, canvas-drawn) art for the things people left behind: the
// group photo, the whiteboard, sticky notes, rosters, the plaque, posters.
// Flat shapes, few colours, bold silhouettes, like the rest of the game.
// Every drawing is a function in ART; posterTexture(name) builds it once.
// What they say follows docs/script. Old plain-text versions: ?oldmodels.

const INK = '#2a241c'
const CREAM = '#f1e6cf'
const PAPER = '#ece3cc'
const ORANGE = '#e9824a'
const GOLD = '#e9b44c'
const TEAL = '#3f7f8a'
const DEEP = '#22424a'
const PINK = '#e0609a'
const RED = '#c9503c'
const GREEN = '#5f8a4e'
const G4 = ['#3d7fc0', '#d2523c', '#e8b030', '#4f9a5a'] // the four Logoog colours

const HAND = '"Bradley Hand", "Segoe Print", "Hannotate SC", "HanziPen SC", "Kaiti SC", "KaiTi", "Comic Sans MS", cursive'
const MARKER = '"Marker Felt", "Chalkboard SE", "Hannotate SC", "Kaiti SC", "Comic Sans MS", sans-serif'
const PRINT = '"Helvetica Neue", "PingFang SC", "Noto Sans CJK SC", Arial, sans-serif'
const SERIF = 'Georgia, "Times New Roman", "Songti SC", "STSong", "Noto Serif CJK SC", serif'
const MONO = 'Menlo, Consolas, "Courier New", monospace'

function make(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

// ---------------------------------------------------------------- drawing kit

function fill(g, color, x, y, w, h) {
  g.fillStyle = color
  g.fillRect(x, y, w, h)
}

function poly(g, pts, color) {
  g.fillStyle = color
  g.beginPath()
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.closePath()
  g.fill()
}

function rrect(g, x, y, w, h, r) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}

function disc(g, x, y, r, color) {
  g.fillStyle = color
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fill()
}

function text(g, s, x, y, { size = 24, font = PRINT, color = INK, align = 'left', weight = '', rot = 0, alpha = 1, base = 'alphabetic' } = {}) {
  g.save()
  g.translate(x, y)
  if (rot) g.rotate(rot)
  g.globalAlpha *= alpha
  g.fillStyle = color
  g.font = `${weight} ${size}px ${font}`
  g.textAlign = align
  g.textBaseline = base
  g.fillText(s, 0, 0)
  g.restore()
}

// A wobbly marker or pen line through points.
function stroke(g, pts, color, width, rnd, wobble = 1.2) {
  g.save()
  g.strokeStyle = color
  g.lineWidth = width
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.beginPath()
  pts.forEach(([x, y], i) => {
    const px = x + (rnd() - 0.5) * wobble * 2
    const py = y + (rnd() - 0.5) * wobble * 2
    if (i) g.lineTo(px, py)
    else g.moveTo(px, py)
  })
  g.stroke()
  g.restore()
}

function arrow(g, x0, y0, x1, y1, color, width, rnd) {
  stroke(g, [[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2], [x1, y1]], color, width, rnd)
  const a = Math.atan2(y1 - y0, x1 - x0)
  const h = width * 4
  stroke(g, [[x1 - Math.cos(a - 0.5) * h, y1 - Math.sin(a - 0.5) * h], [x1, y1], [x1 - Math.cos(a + 0.5) * h, y1 - Math.sin(a + 0.5) * h]], color, width, rnd)
}

function markerBox(g, x, y, w, h, color, width, rnd) {
  stroke(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y - 2]], color, width, rnd, 2)
}

// A line of illegible handwriting.
function scribble(g, x, y, w, color, rnd, size = 8, width = 1.6) {
  const pts = []
  for (let px = 0; px < w; px += size * 0.55) {
    if (rnd() < 0.14) {
      if (pts.length > 1) stroke(g, pts.splice(0), color, width, rnd, 0)
      pts.length = 0
      px += size * 0.7
      continue
    }
    pts.push([x + px, y + (rnd() - 0.5) * size])
  }
  if (pts.length > 1) stroke(g, pts, color, width, rnd, 0)
}

// Paper grain, a darker edge, and optional sun bleaching from one corner.
function age(g, w, h, rnd, { specks = 200, tone = '90,75,50', edge = 0.18, bleach = 0 } = {}) {
  for (let i = 0; i < specks; i++) {
    g.fillStyle = `rgba(${tone},${rnd() * 0.12})`
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 5, 1 + rnd() * 5)
  }
  if (edge) {
    const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75)
    v.addColorStop(0, 'rgba(0,0,0,0)')
    v.addColorStop(1, `rgba(70,50,25,${edge})`)
    g.fillStyle = v
    g.fillRect(0, 0, w, h)
  }
  if (bleach) {
    const b = g.createLinearGradient(w, 0, 0, h)
    b.addColorStop(0, `rgba(255,248,225,${bleach})`)
    b.addColorStop(1, `rgba(255,248,225,${bleach * 0.25})`)
    g.fillStyle = b
    g.fillRect(0, 0, w, h)
  }
}

function tape(g, x, y, w, h, rot) {
  g.save()
  g.translate(x, y)
  g.rotate(rot)
  g.fillStyle = 'rgba(232,220,170,0.85)'
  g.fillRect(-w / 2, -h / 2, w, h)
  g.fillStyle = 'rgba(255,255,255,0.25)'
  g.fillRect(-w / 2, -h / 2, w, h * 0.3)
  g.restore()
}

function pin(g, x, y, color = RED) {
  disc(g, x + 2, y + 3, 7, 'rgba(0,0,0,0.25)')
  disc(g, x, y, 7, color)
  disc(g, x - 2, y - 2, 2.5, 'rgba(255,255,255,0.6)')
}

function googolDots(g, x, y, r, gap = r * 2.6) {
  G4.forEach((c, i) => disc(g, x + i * gap, y, r, c))
}

// 老丹 in silhouette, facing left, hat on. (x, y) = feet, s = overall scale.
function dino(g, x, y, s, color, { hat = true, bones = false } = {}) {
  g.save()
  g.translate(x, y)
  g.scale(s, s)
  g.fillStyle = color
  g.strokeStyle = color
  g.lineCap = 'round'
  g.lineJoin = 'round'
  // tail to neck
  g.lineWidth = 9
  g.beginPath()
  g.moveTo(150, -66)
  g.quadraticCurveTo(90, -76, 30, -86)
  g.quadraticCurveTo(-30, -92, -62, -84)
  g.quadraticCurveTo(-82, -96, -86, -124)
  g.stroke()
  // skull and jaw
  poly(g, [[-80, -140], [-92, -146], [-128, -134], [-140, -122], [-112, -118], [-88, -120]], color)
  poly(g, [[-88, -118], [-132, -104], [-134, -110], [-90, -124]], color)
  if (bones) {
    g.lineWidth = 3
    for (let i = 0; i < 8; i++) {
      const bx = -56 + i * 10
      g.beginPath()
      g.moveTo(bx, -86)
      g.quadraticCurveTo(bx - 12, -56, bx + 2, -46 - Math.sin((i / 7) * 3.14) * 10)
      g.stroke()
    }
    for (let i = 0; i < 12; i++) {
      g.beginPath()
      g.moveTo(40 + i * 9, -84 + i * 1.6)
      g.lineTo(40 + i * 9, -96 + i * 2.6)
      g.stroke()
    }
  } else {
    poly(g, [[-64, -86], [-50, -44], [-10, -40], [34, -84]], color)
  }
  // legs, arms
  g.lineWidth = 8
  g.beginPath(); g.moveTo(22, -84); g.lineTo(2, -46); g.lineTo(16, -14); g.lineTo(-6, 0); g.stroke()
  g.beginPath(); g.moveTo(30, -84); g.lineTo(34, -44); g.lineTo(52, -18); g.lineTo(36, 0); g.stroke()
  g.lineWidth = 4
  g.beginPath(); g.moveTo(-58, -76); g.lineTo(-64, -62); g.lineTo(-74, -60); g.stroke()
  g.restore()
  if (hat) {
    g.save()
    g.translate(x - 98 * s, y - 146 * s)
    g.rotate(0.25)
    poly(g, [[-9 * s, 0], [9 * s, 0], [0, -24 * s]], PINK)
    poly(g, [[-6 * s, -8 * s], [6 * s, -8 * s], [4 * s, -13 * s], [-4 * s, -13 * s]], GOLD)
    disc(g, 0, -25 * s, 3 * s, CREAM)
    g.restore()
  }
}

// A flat poster person. (x, y) = feet.
function person(g, x, y, h, shirt, { skin = '#e8c9a6', hair = '#4a3a2e', wave = false, w = 1 } = {}) {
  const head = h * 0.13
  const sh = h * 0.2 * w
  g.fillStyle = '#5b5560'
  g.fillRect(x - sh * 0.8, y - h * 0.45, sh * 0.7, h * 0.45)
  g.fillRect(x + sh * 0.1, y - h * 0.45, sh * 0.7, h * 0.45)
  poly(g, [[x - sh, y - h * 0.78], [x + sh, y - h * 0.78], [x + sh * 0.9, y - h * 0.42], [x - sh * 0.9, y - h * 0.42]], shirt)
  // arms
  g.strokeStyle = shirt
  g.lineWidth = h * 0.07
  g.lineCap = 'round'
  g.beginPath(); g.moveTo(x - sh, y - h * 0.74); g.lineTo(x - sh * 1.25, y - h * 0.48); g.stroke()
  if (wave) {
    g.beginPath(); g.moveTo(x + sh, y - h * 0.74); g.lineTo(x + sh * 1.6, y - h * 0.92); g.stroke()
    // the V
    g.strokeStyle = skin
    g.lineWidth = h * 0.028
    g.beginPath(); g.moveTo(x + sh * 1.62, y - h * 0.94); g.lineTo(x + sh * 1.5, y - h * 1.04); g.stroke()
    g.beginPath(); g.moveTo(x + sh * 1.66, y - h * 0.94); g.lineTo(x + sh * 1.86, y - h * 1.03); g.stroke()
    disc(g, x + sh * 1.63, y - h * 0.93, h * 0.03, skin)
  } else {
    g.beginPath(); g.moveTo(x + sh, y - h * 0.74); g.lineTo(x + sh * 1.25, y - h * 0.48); g.stroke()
  }
  disc(g, x, y - h * 0.87, head, skin)
  g.fillStyle = hair
  g.beginPath()
  g.arc(x, y - h * 0.89, head * 1.02, Math.PI, 0)
  g.fill()
}

function tex(c) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// ---------------------------------------------------------------- the pictures

const ART = {
  // 3-1: six people in front of 老丹, bleached by years of afternoon sun
  photo() {
    const [c, g] = make(640, 448)
    const rnd = mulberry32(5)
    fill(g, '#f4efe2', 0, 0, 640, 448)
    g.save()
    g.beginPath()
    g.rect(26, 26, 588, 356)
    g.clip()
    const sky = g.createLinearGradient(0, 26, 0, 300)
    sky.addColorStop(0, '#9cc0c8')
    sky.addColorStop(0.6, '#f0c890')
    sky.addColorStop(1, '#f2a268')
    g.fillStyle = sky
    g.fillRect(0, 0, 640, 448)
    disc(g, 500, 120, 44, '#fbe6b4')
    poly(g, [[0, 250], [120, 200], [260, 236], [420, 190], [640, 240], [640, 448], [0, 448]], '#d9a37a')
    // B22 and B23 either side
    fill(g, '#8d7f78', 26, 120, 120, 200)
    fill(g, '#756a68', 520, 100, 120, 220)
    for (let i = 0; i < 3; i++) {
      fill(g, '#5c5560', 40, 140 + i * 50, 92, 22)
      fill(g, '#4e4856', 534, 122 + i * 54, 92, 24)
    }
    fill(g, '#c9a86a', 0, 300, 640, 150)
    fill(g, '#a9a391', 190, 262, 300, 52)
    dino(g, 330, 264, 1.25, '#efe4c8', { bones: true })
    const crew = [
      [150, 318, '#3f7f8a', '#3a2c22', '#e3c2a0'], [222, 290, '#c9503c', '#2a2420', '#c99a72'], [292, 330, '#e9b44c', '#6a4a30', '#efd3b4'],
      [366, 300, '#5f8a4e', '#1f1c1c', '#8a5f42'], [436, 276, '#d8d2c2', '#3a3432', '#e6c7a4'], [508, 312, '#7a5a8a', '#2a2420', '#d6b08a'],
    ]
    crew.forEach(([x, h, shirt, hair, skin], i) => person(g, x, 372, h * 0.52, shirt, { hair, skin, wave: i === 5 }))
    // bleaching: faces and colour mostly gone
    g.fillStyle = 'rgba(250,240,214,0.44)'
    g.fillRect(0, 0, 640, 448)
    const b = g.createLinearGradient(640, 0, 100, 448)
    b.addColorStop(0, 'rgba(255,250,232,0.55)')
    b.addColorStop(1, 'rgba(255,250,232,0)')
    g.fillStyle = b
    g.fillRect(0, 0, 640, 448)
    g.restore()
    text(g, 'B23 2F · 2035.8', 40, 424, { font: HAND, size: 26, color: '#6a6258', rot: -0.02 })
    age(g, 640, 448, rnd, { specks: 160, edge: 0.14 })
    tape(g, 320, 14, 110, 30, -0.04)
    return tex(c)
  },

  // 3-1: the architecture diagram, the dinosaur, the countdown
  whiteboard() {
    const [c, g] = make(1280, 600)
    const rnd = mulberry32(9)
    fill(g, '#b9bcba', 0, 0, 1280, 600)
    fill(g, '#f5f5f0', 14, 14, 1252, 548)
    // old eraser smears
    for (let i = 0; i < 14; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '60,90,150' : '150,70,60'},${0.03 + rnd() * 0.04})`
      g.save()
      g.translate(rnd() * 1280, rnd() * 560)
      g.rotate((rnd() - 0.5) * 1.2)
      g.fillRect(-120, -30, 240 + rnd() * 160, 60)
      g.restore()
    }
    const blue = '#2a4a8a'
    const red = '#b8432f'
    const green = '#3f7a4a'
    // the pipeline
    const boxes = [[90, 210, 220, 96, 'directory'], [450, 190, 250, 130, 'credits'], [850, 210, 260, 96, 'B21 screen']]
    for (const [x, y, w, h, label] of boxes) {
      markerBox(g, x, y, w, h, blue, 10, rnd)
      text(g, label, x + w / 2, y + h / 2 + 14, { font: MARKER, size: label === 'credits' ? 60 : 46, color: blue, align: 'center', weight: '700' })
    }
    markerBox(g, 444, 184, 262, 142, blue, 7, rnd)
    arrow(g, 322, 258, 436, 258, blue, 10, rnd)
    arrow(g, 716, 258, 838, 258, blue, 10, rnd)
    // the directory is gone; where the names really come from
    stroke(g, [[96, 216], [304, 300]], red, 10, rnd)
    stroke(g, [[304, 216], [96, 300]], red, 10, rnd)
    markerBox(g, 150, 410, 190, 70, green, 9, rnd)
    text(g, 'humans.txt', 245, 458, { font: MARKER, size: 36, color: green, weight: '700', align: 'center' })
    arrow(g, 345, 440, 520, 336, green, 9, rnd)
    text(g, 'names ← ???', 150, 392, { font: MARKER, size: 34, color: red, weight: '700' })
    markerBox(g, 880, 400, 150, 60, blue, 7, rnd)
    text(g, 'cron', 955, 442, { font: MARKER, size: 34, color: blue, weight: '700', align: 'center' })
    arrow(g, 950, 396, 960, 314, blue, 7, rnd)
    // the dinosaur next to credits
    dino(g, 640, 176, 0.85, green, { bones: true })
    text(g, 'rawr', 520, 70, { font: MARKER, size: 28, color: green, rot: -0.15 })
    // the countdown in the corner: 12, 7, 5, 3, 2 wiped, 1 written over them (it stopped at 1: the
    // site closed a day early and nobody got to write 0)
    text(g, 'DAY TO SHUTDOWN', 900, 82, { font: MARKER, size: 31, color: INK })
    ;[['12', 800, 146], ['7', 838, 150], ['5', 868, 142], ['3', 898, 150], ['2', 928, 144]].forEach(([n, x, y]) => {
      text(g, n, x, y, { font: MARKER, size: 34, color: '#7d8087', alpha: 0.5, align: 'center' })
      stroke(g, [[x - 18, y - 4], [x + 18, y - 18]], '#7d8087', 3, rnd)
    })
    g.fillStyle = 'rgba(245,245,240,0.8)'
    g.fillRect(814, 38, 70, 62)
    text(g, '1', 850, 92, { font: MARKER, size: 76, color: red, align: 'center' })
    g.strokeStyle = red
    g.lineWidth = 4
    g.beginPath()
    g.ellipse(850, 66, 42, 40, 0.2, 0, 6.1)
    g.stroke()
    // the headcount line, wiped and rewritten a few times
    g.fillStyle = 'rgba(120,125,135,0.13)'
    g.fillRect(746, 486, 350, 46)
    text(g, 'team: humans', 560, 522, { font: MARKER, size: 28, color: INK })
    ;[['40', 778], ['22', 846], ['11', 914], ['5', 978]].forEach(([n, x]) => {
      text(g, n, x, 522, { font: MARKER, size: 28, color: '#7d8087', alpha: 0.6, align: 'center' })
      stroke(g, [[x - 20, 518], [x + 20, 506]], '#7d8087', 3, rnd)
      text(g, '→', x + 34, 521, { font: PRINT, size: 24, color: '#7d8087', alpha: 0.7, align: 'center' })
    })
    text(g, '6', 1040, 524, { font: MARKER, size: 40, color: red, align: 'center' })
    // the smiley somebody added the day the intern showed up
    g.strokeStyle = red
    g.lineWidth = 3
    g.beginPath(); g.arc(1078, 508, 13, 0, Math.PI * 2); g.stroke()
    g.beginPath(); g.arc(1078, 509, 7, 0.25, Math.PI - 0.25); g.stroke()
    g.fillStyle = red
    g.fillRect(1072.5, 502, 3, 3); g.fillRect(1080.5, 502, 3, 3)
    text(g, 'agents 4,000+', 1104, 522, { font: MARKER, size: 24, color: blue })
    // magnets, a printout, the tray
    disc(g, 60, 60, 16, G4[0]); disc(g, 100, 64, 16, G4[2])
    fill(g, '#fbf7ea', 40, 440, 90, 110)
    for (let i = 0; i < 6; i++) scribble(g, 50, 462 + i * 14, 70, '#8a8478', rnd, 5, 1.2)
    disc(g, 84, 444, 12, G4[1])
    fill(g, '#9c9f9d', 300, 562, 680, 24)
    ;[[380, blue], [470, red], [560, green], [650, INK]].forEach(([x, col]) => {
      fill(g, '#e6e6e0', x, 556, 70, 14)
      fill(g, col, x + 54, 556, 16, 14)
    })
    fill(g, '#6f6a60', 820, 550, 90, 22)
    return tex(c)
  },

  // 2-x: "DON'T UNPLUG — Rustam, electrical" on the big screen's plug, bleached
  stickyPlug() {
    // Rustam Karimov's, the campus electrician (script 785cd2a): not Asha's hand, so square capitals
    // in a fat permanent marker, underlined twice, the name small underneath
    const [c, g] = make(320, 320)
    const rnd = mulberry32(3)
    fill(g, '#f3e27a', 0, 0, 320, 320)
    fill(g, 'rgba(0,0,0,0.06)', 0, 0, 320, 44)
    text(g, "DON'T", 26, 110, { size: 70, weight: '900', color: '#1f1d1a', rot: 0.015 })
    text(g, 'UNPLUG', 26, 178, { size: 64, weight: '900', color: '#1f1d1a', rot: 0.015 })
    g.strokeStyle = '#1f1d1a'; g.lineWidth = 6; g.lineCap = 'round'
    for (const y of [192, 205]) { g.beginPath(); g.moveTo(28, y); g.lineTo(286, y + 5); g.stroke() }
    text(g, '— Rustam, electrical', 30, 242, { size: 24, weight: '700', color: '#2a2722', rot: 0.015 })
    poly(g, [[320, 320], [250, 320], [320, 250]], 'rgba(0,0,0,0.14)')
    poly(g, [[320, 250], [262, 262], [250, 320]], '#fbf1a6')
    age(g, 320, 320, rnd, { specks: 50, tone: '120,100,30', edge: 0.1, bleach: 0.35 })
    return tex(c)
  },
  // 3-1: the sixth desk
  stickyTodo() {
    return sticky(['// TODO:', 'learn to', 'cook'], { seed: 4, size: 50, font: MONO, color: '#f6e58a' })
  },

  // lobby breaker box: the cleaning roster
  roster() {
    const [c, g] = make(400, 520)
    const rnd = mulberry32(14)
    fill(g, PAPER, 0, 0, 400, 520)
    fill(g, TEAL, 0, 0, 400, 78)
    text(g, 'CLEANING', 24, 52, { size: 40, weight: '700', color: CREAM })
    text(g, 'B23 · WEEKLY', 376, 50, { size: 18, color: '#cfe3e0', align: 'right' })
    const days = ['M', 'T', 'W', 'T', 'F']
    days.forEach((d, i) => text(g, d, 176 + i * 44, 124, { size: 26, weight: '700', color: DEEP, align: 'center' }))
    g.strokeStyle = '#8a8f86'
    g.lineWidth = 2
    for (let r = 0; r < 6; r++) {
      const y = 140 + r * 58
      g.beginPath(); g.moveTo(20, y); g.lineTo(380, y); g.stroke()
    }
    for (let i = 0; i <= 5; i++) {
      g.beginPath(); g.moveTo(154 + i * 44, 100); g.lineTo(154 + i * 44, 430); g.stroke()
    }
    text(g, 'Julian Morales', 24, 177, { size: 20, weight: '600', color: INK })
    ;[0, 2, 4].forEach((i) => {
      stroke(g, [[164 + i * 44, 170], [174 + i * 44, 184], [192 + i * 44, 154]], '#2a4a8a', 4, rnd)
    })
    for (let r = 1; r < 5; r++) scribble(g, 30, 198 + r * 58 - 22, 100, '#9a927f', rnd, 9, 1.5)
    text(g, '…', 200, 480, { font: HAND, size: 44, color: '#6a6258', align: 'center' })
    age(g, 400, 520, rnd, { bleach: 0.2 })
    return tex(c)
  },

  // 2-8: the last on-call sheet by the basement door
  oncall() {
    const [c, g] = make(420, 560)
    const rnd = mulberry32(18)
    fill(g, '#eadfbf', 0, 0, 420, 560)
    fill(g, RED, 0, 0, 420, 86)
    text(g, 'HUMAN COMPATIBILITY ENGINEERING', 24, 38, { size: 14, weight: '800', color: '#f6d8c8' })
    text(g, 'HUMAN ESCALATION · 2035', 24, 62, { size: 25, weight: '800', color: CREAM })
    text(g, 'primary: oncall-agent · humans paged only if it gives up', 24, 79, { size: 12, color: '#f6d8c8' })
    const rows = [['08/03 – 08/09', 'Kenji W. / Lan S.'], ['08/10 – 08/16', 'Olu A. / Asha R.'], ['08/17 – 08/23', 'Lan S. / Kenji W.'], ['08/24 – 08/30', 'Dimitri V. / ']]
    rows.forEach(([d, n], i) => {
      const y = 152 + i * 84
      if (i === 3) {
        g.fillStyle = 'rgba(240,210,60,0.55)'
        g.fillRect(14, y - 50, 392, 72)
      }
      text(g, d, 24, y - 24, { font: MONO, size: 20, color: DEEP, weight: '700' })
      text(g, n, 24, y + 8, { size: 27, color: INK })
      if (i === 3) {
        // printed for Dimitri alone ("(solo)"); Asha struck that out and wrote herself in (script 2-8:
        // "她自己划了换进来的。说最后一班不能让我一个人值"). Her own name is never struck (Shuyang 12-14).
        g.font = `27px ${PRINT}`
        const x0 = 24 + g.measureText(n).width
        text(g, '(solo)', x0, y + 8, { size: 27, color: '#6f6a5e' })
        const w = g.measureText('(solo)').width
        g.strokeStyle = '#2a4a8a'
        g.lineWidth = 3
        g.beginPath(); g.moveTo(x0 - 4, y + 1); g.lineTo(x0 + w + 6, y - 3); g.stroke()
        text(g, 'Asha R.', x0 + w + 14, y + 6, { font: HAND, size: 30, color: '#2a4a8a', rot: -0.04 })
      }
      g.strokeStyle = '#b9ad8c'
      g.lineWidth = 2
      g.beginPath(); g.moveTo(20, y + 26); g.lineTo(400, y + 26); g.stroke()
    })
    // pencilled in under the last week
    text(g, '+ shadow: Yiming ☺', 40, 452, { font: HAND, size: 23, color: '#7d7b76', rot: -0.02, alpha: 0.9 })
    text(g, '08/31  —', 24, 500, { font: MONO, size: 24, color: '#a59a80' })
    text(g, 'last one!', 250, 532, { font: HAND, size: 30, color: '#2a4a8a', rot: -0.08 })
    // coffee ring
    g.strokeStyle = 'rgba(110,70,30,0.3)'
    g.lineWidth = 7
    g.beginPath(); g.arc(330, 300, 44, 0.4, 5.6); g.stroke()
    age(g, 420, 560, rnd, { bleach: 0.12 })
    pin(g, 210, 20, G4[0])
    return tex(c)
  },

  // enamel plate over the basement door
  basementSign() {
    const [c, g] = make(800, 200)
    const rnd = mulberry32(22)
    fill(g, '#b53a2c', 0, 0, 800, 200)
    g.strokeStyle = CREAM
    g.lineWidth = 6
    rrect(g, 14, 14, 772, 172, 16)
    g.stroke()
    // little rack icon
    fill(g, CREAM, 44, 52, 86, 96)
    for (let i = 0; i < 4; i++) {
      fill(g, '#b53a2c', 54, 62 + i * 22, 66, 12)
      disc(g, 112, 68 + i * 22, 3, '#7fe0a0')
    }
    text(g, 'B23 · LEVEL B1 · SERVER ROOM', 160, 92, { size: 36, weight: '700', color: CREAM })
    text(g, 'AUTHORIZED PERSONNEL ONLY', 160, 152, { size: 34, weight: '700', color: '#f6d8a0' })
    for (const [x, y] of [[30, 30], [770, 30], [30, 170], [770, 170]]) disc(g, x, y, 5, '#6a2a20')
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(80,40,20,${0.08 + rnd() * 0.14})`
      g.fillRect(rnd() * 800, rnd() * 60, 3 + rnd() * 5, 60 + rnd() * 140)
    }
    age(g, 800, 200, rnd, { specks: 120, tone: '60,30,20', edge: 0.25 })
    return tex(c)
  },

  // 1-1: the faded A4 in the guard booth window
  boothNotice() {
    const [c, g] = make(320, 448)
    const rnd = mulberry32(26)
    fill(g, '#f2ead0', 0, 0, 320, 448)
    googolDots(g, 116, 46, 10)
    // a visitor badge on a lanyard
    stroke(g, [[136, 74], [160, 112], [184, 74]], '#7a7466', 6, rnd, 0)
    g.fillStyle = '#7a7466'
    rrect(g, 118, 108, 84, 104, 10); g.fill()
    fill(g, '#f2ead0', 128, 120, 64, 22)
    text(g, 'VISITOR', 160, 137, { size: 14, weight: '800', color: '#7a7466', align: 'center' })
    disc(g, 160, 168, 13, '#f2ead0')
    g.fillStyle = '#f2ead0'
    g.beginPath(); g.ellipse(160, 204, 24, 18, 0, Math.PI, 0); g.fill()
    text(g, 'VISITORS', 160, 262, { size: 46, weight: '700', color: '#6a6458', align: 'center' })
    text(g, 'must be escorted by', 160, 294, { size: 24, weight: '700', color: '#6a6458', align: 'center' })
    text(g, 'a badged employee', 160, 322, { size: 24, weight: '700', color: '#6a6458', align: 'center' })
    text(g, 'at all times.', 160, 350, { size: 24, weight: '700', color: '#6a6458', align: 'center' })
    text(g, 'Agents do not count as escorts.', 160, 386, { size: 18, weight: '700', color: '#a0503c', align: 'center' })
    text(g, 'Logoog Security · South Gate', 160, 418, { size: 15, color: '#a39c8a', align: 'center' })
    age(g, 320, 448, rnd, { bleach: 0.5, edge: 0.2 })
    tape(g, 60, 12, 70, 24, 0.5)
    tape(g, 262, 12, 70, 24, -0.5)
    return tex(c)
  },

  // the sticker on every lobby door: one badge, one person
  tailgate() {
    const [c, g] = make(360, 360)
    const rnd = mulberry32(61)
    g.fillStyle = '#f4efe2'
    rrect(g, 0, 0, 360, 360, 34); g.fill()
    g.fillStyle = '#e9b44c'
    rrect(g, 12, 12, 336, 336, 26); g.fill()
    disc(g, 180, 142, 104, '#f4efe2')
    // a door frame, one person badging in, a second one right behind
    fill(g, '#2f5e5a', 222, 70, 12, 140)
    fill(g, '#2f5e5a', 204, 124, 14, 22)
    const person = (x, col) => {
      disc(g, x, 100, 17, col)
      g.fillStyle = col
      rrect(g, x - 20, 122, 40, 62, 14); g.fill()
      fill(g, col, x - 15, 178, 12, 34)
      fill(g, col, x + 3, 178, 12, 34)
    }
    person(168, '#2f5e5a')
    person(118, '#7b8a86')
    g.strokeStyle = '#b8432f'
    g.lineWidth = 17
    g.beginPath(); g.arc(180, 142, 104, 0, 6.3); g.stroke()
    g.beginPath(); g.moveTo(108, 70); g.lineTo(252, 214); g.stroke()
    text(g, 'NO TAILGATING', 180, 294, { size: 37, weight: '800', color: '#2f2c27', align: 'center' })
    text(g, 'One badge. One person.', 180, 326, { size: 21, weight: '700', color: '#5a4a1e', align: 'center' })
    age(g, 360, 360, rnd, { specks: 70, bleach: 0.22, edge: 0.12 })
    return tex(c)
  },

  // 1-7 / 4: the plant guide. Everything that names the tree is in the lower
  // half, which stays under the vines until chapter 4.
  plantSign() {
    const [c, g] = make(640, 640)
    const rnd = mulberry32(30)
    fill(g, '#2f4a3a', 0, 0, 640, 640)
    fill(g, '#3a5a46', 0, 0, 640, 150)
    // leaf mark
    g.fillStyle = '#9fc27a'
    g.beginPath(); g.ellipse(72, 76, 38, 20, -0.7, 0, 6.3); g.fill()
    stroke(g, [[48, 100], [96, 52]], '#2f4a3a', 3, rnd, 0)
    text(g, 'CAMPUS TREE WALK', 130, 72, { size: 44, weight: '700', color: '#eee6cc' })
    text(g, 'STOP 1', 132, 114, { size: 24, weight: '700', color: '#b9c9a8' })
    g.strokeStyle = '#6f8a62'
    g.lineWidth = 3
    g.beginPath(); g.moveTo(40, 190); g.lineTo(600, 190); g.stroke()
    text(g, 'The tree in front of you is a…', 40, 250, { size: 28, color: '#b9c9a8' })
    // the sprig: smooth pale twig, leaves, a panicle of crinkled pink flowers
    stroke(g, [[70, 610], [110, 520], [150, 450], [170, 380]], '#c9b49c', 9, rnd, 0)
    ;[[100, 548, -0.9], [138, 500, 0.5], [128, 470, -1.0], [170, 430, 0.4]].forEach(([x, y, a]) => {
      g.fillStyle = '#7fa856'
      g.beginPath(); g.ellipse(x + Math.cos(a) * 26, y + Math.sin(a) * 26, 30, 13, a, 0, 6.3); g.fill()
    })
    for (let i = 0; i < 26; i++) {
      const t = rnd()
      const px = 172 + (rnd() - 0.5) * 90 * (1 - t * 0.6)
      const py = 392 - t * 70
      disc(g, px, py, 10 + rnd() * 8, ['#f08ab8', '#e0609a', '#f7b6d2', '#d2508c'][Math.floor(rnd() * 4)])
    }
    for (let i = 0; i < 8; i++) disc(g, 150 + rnd() * 50, 340 + rnd() * 50, 3, '#f6dc6a')
    text(g, 'Crape', 280, 352, { size: 72, weight: '700', color: '#f6e9c8', font: SERIF })
    text(g, 'Myrtle', 280, 422, { size: 72, weight: '700', color: '#f6e9c8', font: SERIF })
    text(g, 'Lagerstroemia indica', 284, 468, { size: 26, color: '#b9c9a8', font: SERIF, weight: 'italic' })
    text(g, 'Blooms all summer,', 284, 508, { size: 23, color: '#dfe6cc' })
    text(g, 'up to a hundred days.', 284, 536, { size: 23, color: '#dfe6cc' })
    text(g, 'Smooth bark. Scratch the trunk', 284, 570, { size: 23, color: '#dfe6cc' })
    text(g, 'gently and the leaves seem', 284, 598, { size: 23, color: '#dfe6cc' })
    text(g, 'to shiver.', 284, 626, { size: 23, color: '#dfe6cc' })
    age(g, 640, 640, rnd, { specks: 260, tone: '20,30,20', edge: 0.3 })
    return tex(c)
  },

  // 2-3: the bronze plate in front of 老丹
  plaque() {
    const [c, g] = make(640, 400)
    const rnd = mulberry32(8)
    fill(g, '#6d5a3a', 0, 0, 640, 400)
    const sheen = g.createLinearGradient(0, 0, 640, 400)
    sheen.addColorStop(0, 'rgba(255,220,150,0.18)')
    sheen.addColorStop(0.5, 'rgba(255,220,150,0)')
    sheen.addColorStop(1, 'rgba(0,0,0,0.2)')
    g.fillStyle = sheen
    g.fillRect(0, 0, 640, 400)
    g.strokeStyle = '#b8a070'
    g.lineWidth = 6
    g.strokeRect(16, 16, 608, 368)
    g.lineWidth = 2
    g.strokeRect(28, 28, 584, 344)
    dino(g, 520, 158, 0.5, '#b8a070', { hat: false })
    text(g, "DON'T FEED", 56, 112, { font: SERIF, size: 60, weight: '700', color: '#ecdba8' })
    text(g, 'THE DINOSAUR.', 56, 180, { font: SERIF, size: 60, weight: '700', color: '#ecdba8' })
    text(g, "He's here to remind us:", 56, 296, { font: SERIF, size: 27, color: '#dccb9c' })
    text(g, 'the world changes faster than you think.', 56, 340, { font: SERIF, size: 27, color: '#dccb9c' })
    for (let i = 0; i < 380; i++) {
      g.fillStyle = `rgba(70,130,105,${rnd() * 0.32})`
      g.fillRect(rnd() * 640, rnd() * 400, 2 + rnd() * 10, 2 + rnd() * 10)
    }
    for (let i = 0; i < 16; i++) {
      g.fillStyle = `rgba(80,150,120,${0.1 + rnd() * 0.15})`
      g.fillRect(rnd() * 640, 0, 4 + rnd() * 8, 80 + rnd() * 300)
    }
    for (const [x, y] of [[40, 40], [600, 40], [40, 360], [600, 360]]) disc(g, x, y, 6, '#4a3d28')
    return tex(c)
  },

  // 2-3: the back of the plinth, layer on layer of marker
  signatures() {
    const [c, g] = make(1280, 500)
    const rnd = mulberry32(46)
    fill(g, '#a7a397', 0, 0, 1280, 500)
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '80,75,60' : '200,195,180'},${rnd() * 0.16})`
      g.fillRect(rnd() * 1280, rnd() * 500, 2 + rnd() * 9, 2 + rnd() * 9)
    }
    const inks = ['#2d3a6b', '#1f1f1f', '#6b2d3a', '#2d5a3a', '#3a3a3a', '#7a3a8a']
    const crowd = ['Asha ☺', 'D. Volkov', 'mei', 'J.R. was here', 'Sam K', 'ana', 'tomás', 'Kofi', 'yuki', 'Ravi', 'L.', 'happy bday Dan', 'oncall forever', 'Nadia', 'Ben + Ollie', 'Jay', 'wip', 'Hana', 'M.', 'Theo', 'rest well', 'Marcus', 'Zhou', 'rm -rf regrets', 'B23 ♥', 'ship it']
    // the washed-out layers
    for (let i = 0; i < 110; i++) {
      text(g, crowd[i % crowd.length], 20 + rnd() * 1180, 40 + rnd() * 440, {
        font: HAND, size: 22 + rnd() * 26, color: inks[Math.floor(rnd() * inks.length)], rot: (rnd() - 0.5) * 0.5, alpha: 0.12 + rnd() * 0.3, weight: rnd() < 0.4 ? 'italic' : '',
      })
    }
    // doodles
    g.globalAlpha = 0.45
    dino(g, 1090, 440, 0.55, '#2d5a3a', { bones: true })
    stroke(g, [[150, 420], [130, 396], [150, 384], [170, 396], [150, 420]], '#6b2d3a', 4, rnd)
    g.strokeStyle = '#2d3a6b'
    g.lineWidth = 4
    g.beginPath(); g.arc(700, 420, 26, 0, 6.3); g.stroke()
    g.beginPath(); g.arc(700, 424, 14, 0.3, 2.8); g.stroke()
    disc(g, 691, 412, 3, '#2d3a6b'); disc(g, 709, 412, 3, '#2d3a6b')
    g.globalAlpha = 1
    // the ones you can still read
    const clear = [['Olu Adeyemi', 150, 190, 46, 0, -0.06], ['Kenji Watanabe', 430, 300, 42, 1, 0.05], ['Fatima Al-Sayed', 820, 210, 44, 2, -0.04], ['沈岚', 330, 420, 54, 3, 0.03], ['Tom "Tommy" Brandt', 760, 370, 40, 4, -0.07]]
    for (const [n, x, y, s, k, r] of clear) text(g, n, x, y, { font: HAND, size: s, color: inks[k], rot: r, alpha: 0.72, weight: '700' })
    // The earliest signatures share this concrete face with every other name.
    // Low on the east face (y ~0.17–0.23), hidden by the soil until it is scraped away.
    const oldest = [['Marisol Vega 2003', 125, 435, 27, 3, -0.03], ['T. Hughes 2003', 385, 423, 28, 2, 0.03], ['Dimitri V. 2004', 570, 438, 25, 0, -0.04]]
    for (const [n, x, y, size, k, rot] of oldest) text(g, n, x, y, { font: HAND, size, color: inks[k], rot, alpha: 0.8, weight: '700' })
    // newest, on top
    text(g, 'Yiming Chen 2035.8.24 ☺', 400, 110, { font: HAND, size: 60, color: '#101010', rot: -0.03, weight: '700' })
    // rain streaks
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `rgba(167,163,151,${0.15 + rnd() * 0.2})`
      g.fillRect(rnd() * 1280, 120 + rnd() * 100, 4 + rnd() * 10, 300)
    }
    fill(g, 'rgba(90,75,50,0.35)', 0, 462, 1280, 38)
    return tex(c)
  },

  // 3-1: Dimitri's 57th
  birthdayCard() {
    const [c, g] = make(400, 280)
    const rnd = mulberry32(57)
    fill(g, '#f0c1d2', 0, 0, 400, 280)
    fill(g, '#e9a9c0', 0, 0, 400, 14)
    // cake
    fill(g, CREAM, 36, 96, 96, 54)
    fill(g, PINK, 36, 96, 96, 14)
    fill(g, '#b8742f', 28, 150, 112, 10)
    ;[58, 84, 110].forEach((x) => {
      fill(g, G4[0], x - 3, 70, 6, 26)
      g.fillStyle = GOLD
      g.beginPath(); g.ellipse(x, 62, 5, 9, 0, 0, 6.3); g.fill()
    })
    text(g, '57', 84, 140, { font: MARKER, size: 34, color: RED, align: 'center' })
    text(g, 'Happy 57th,', 160, 70, { font: MARKER, size: 28, color: '#7a2a4a' })
    text(g, 'Dimitri!', 160, 106, { font: MARKER, size: 32, color: '#7a2a4a' })
    const inks = ['#2d3a6b', '#1f1f1f', '#2d5a3a', '#6b2d3a']
    // Lan's line is the one you can read
    text(g, '— 2 years without a single page.', 150, 138, { font: HAND, size: 15, color: inks[0], rot: -0.01 })
    text(g, 'Congrats, dinosaur.', 162, 157, { font: HAND, size: 15, color: inks[0], rot: -0.01 })
    ;['Lan', 'Kenji', 'Olu', 'Yiming Chen'].forEach((n, i) => {
      const y = i === 0 ? 158 : 162 + i * 25
      if (i > 0) scribble(g, 160, y - 6, 120 + rnd() * 40, inks[i], rnd, 7, 1.6)
      text(g, n, 380, y, { font: HAND, size: 20, color: inks[i], align: 'right', rot: (rnd() - 0.5) * 0.08 })
    })
    scribble(g, 36, 256, 250, '#2a4a8a', rnd, 8, 1.8)
    text(g, '—Asha', 380, 268, { font: HAND, size: 28, color: '#2a4a8a', align: 'right', weight: '700' })
    age(g, 400, 280, rnd, { specks: 60, edge: 0.1 })
    return tex(c)
  },

  // 3-1: the front of the folded birthday card (the inside spread is `birthdayCard`)
  birthdayCover() {
    const [c, g] = make(300, 420)
    const rnd = mulberry32(58)
    fill(g, '#f3c64e', 0, 0, 300, 420)
    // sunburst behind the dinosaur
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2
      poly(g, [[150, 235], [150 + Math.cos(a) * 330, 235 + Math.sin(a) * 330], [150 + Math.cos(a + 0.22) * 330, 235 + Math.sin(a + 0.22) * 330]], i % 2 ? '#f0b63a' : '#f7d570')
    }
    fill(g, TEAL, 0, 0, 300, 86)
    fill(g, DEEP, 0, 86, 300, 6)
    text(g, 'HAPPY', 150, 40, { size: 34, color: CREAM, align: 'center', weight: '800' })
    text(g, 'BIRTHDAY', 150, 76, { size: 34, color: '#f7d570', align: 'center', weight: '800' })
    // confetti
    for (let i = 0; i < 46; i++) {
      g.save()
      g.translate(rnd() * 300, 96 + rnd() * 250)
      g.rotate(rnd() * 3)
      g.fillStyle = [RED, TEAL, PINK, CREAM, G4[0]][i % 5]
      g.fillRect(-5, -2, 10, 4)
      g.restore()
    }
    disc(g, 150, 250, 92, CREAM)
    dino(g, 148, 296, 0.56, DEEP, { hat: true })
    fill(g, RED, 0, 352, 300, 68)
    text(g, 'you dinosaur.', 150, 396, { font: MARKER, size: 34, color: CREAM, align: 'center' })
    g.strokeStyle = CREAM
    g.lineWidth = 5
    g.strokeRect(9, 9, 282, 402)
    age(g, 300, 420, rnd, { specks: 70, edge: 0.14, bleach: 0.16 })
    return tex(c)
  },

  // the mover's mark on the white cartons nobody came back for
  moveBox() {
    const [c, g] = make(512, 384)
    const rnd = mulberry32(31)
    fill(g, '#efe9da', 0, 0, 512, 384)
    fill(g, G4[0], 0, 40, 512, 96)
    poly(g, [[36, 88], [66, 58], [96, 88], [66, 118]], '#efe9da')
    text(g, 'carryovan', 112, 108, { size: 62, color: '#efe9da', weight: '800' })
    text(g, 'moving humans out since 2031', 256, 172, { size: 22, color: G4[0], align: 'center', weight: '600' })
    g.strokeStyle = INK
    g.lineWidth = 3
    g.strokeRect(40, 204, 432, 132)
    text(g, 'NAME', 52, 228, { size: 15, color: INK, weight: '700' })
    text(g, 'DESK', 52, 272, { size: 15, color: INK, weight: '700' })
    text(g, 'MOVE TO', 52, 316, { size: 15, color: INK, weight: '700' })
    fill(g, INK, 40, 246, 432, 2)
    fill(g, INK, 40, 290, 432, 2)
    text(g, 'B23-2F', 140, 276, { font: MARKER, size: 26, color: '#2a4a8a', rot: -0.02 })
    text(g, 'TBD', 150, 320, { font: MARKER, size: 26, color: '#2a4a8a', rot: 0.02 })
    // an orange move sticker
    fill(g, ORANGE, 380, 300, 100, 60)
    text(g, '0829', 430, 340, { size: 30, color: INK, align: 'center', weight: '800' })
    age(g, 512, 384, rnd, { specks: 160, edge: 0.2, bleach: 0.1 })
    return tex(c)
  },

  // 3-2: the intern's badge, still in its plastic
  badge() {
    const [c, g] = make(256, 384)
    const rnd = mulberry32(25)
    fill(g, '#f4f1e8', 0, 0, 256, 384)
    fill(g, G4[0], 0, 0, 256, 70)
    googolDots(g, 30, 36, 9, 22)
    text(g, 'Logoog', 236, 46, { size: 26, weight: '700', color: '#fff', align: 'right' })
    g.fillStyle = '#d9d4c6'
    rrect(g, 104, 82, 48, 12, 6)
    g.fill()
    fill(g, '#cfe0e6', 68, 112, 120, 130)
    disc(g, 128, 160, 28, '#e3c2a0')
    g.fillStyle = '#2a2420'
    g.beginPath(); g.arc(128, 154, 29, Math.PI, 0); g.fill()
    poly(g, [[82, 242], [96, 204], [160, 204], [174, 242]], G4[3])
    text(g, 'Yiming Chen', 128, 282, { size: 28, weight: '700', align: 'center' })
    fill(g, G4[2], 78, 298, 100, 30)
    text(g, 'INTERN', 128, 321, { size: 20, weight: '800', align: 'center', color: INK })
    text(g, '2035-08-24', 128, 358, { font: MONO, size: 18, align: 'center', color: '#6a6458' })
    // the plastic film nobody peeled
    g.fillStyle = 'rgba(255,255,255,0.28)'
    poly(g, [[0, 250], [256, 60], [256, 130], [0, 320]], 'rgba(255,255,255,0.28)')
    poly(g, [[0, 120], [150, 0], [190, 0], [0, 150]], 'rgba(255,255,255,0.2)')
    g.strokeStyle = 'rgba(120,160,190,0.6)'
    g.lineWidth = 3
    g.strokeRect(3, 3, 250, 378)
    poly(g, [[256, 384], [214, 384], [256, 342]], 'rgba(160,200,225,0.7)')
    age(g, 256, 384, rnd, { specks: 30, edge: 0.06 })
    return tex(c)
  },

  // 3-2: Dimitri's keyboard, a few caps short
  keyboard() {
    const [c, g] = make(540, 180)
    const rnd = mulberry32(88)
    fill(g, '#2e2f31', 0, 0, 540, 180)
    const missing = new Set([7, 19, 33, 34, 52])
    let k = 0
    for (let r = 0; r < 5; r++) {
      for (let i = 0; i < 15; i++) {
        const x = 12 + i * 34.6 + (r % 2) * 6
        const y = 12 + r * 32
        if (r === 4 && i > 3 && i < 10) {
          if (i === 4) {
            g.fillStyle = '#4a4c50'
            rrect(g, x, y, 34.6 * 6 - 5, 27, 5)
            g.fill()
          }
          continue
        }
        if (missing.has(k++)) {
          fill(g, '#1a1b1c', x, y, 29, 27)
          fill(g, ['#3d7fc0', '#b8432f'][k % 2], x + 10, y + 9, 9, 9)
        } else {
          g.fillStyle = (r === 0 && i === 0) || (r === 2 && i === 13) ? ORANGE : '#4a4c50'
          rrect(g, x, y, 29, 27, 5)
          g.fill()
          g.fillStyle = 'rgba(255,255,255,0.1)'
          g.fillRect(x + 3, y + 2, 23, 6)
        }
      }
    }
    age(g, 540, 180, rnd, { specks: 90, tone: '200,190,170', edge: 0 })
    return tex(c)
  },

  // 3-2: Olu's book
  // the same book lying open: a spread from the middle, the left page a diagram, the right page text
  swimBookOpen() {
    const [c, g] = make(600, 372)
    const rnd = mulberry32(62)
    fill(g, '#efe7d2', 0, 0, 600, 372)
    const gr = g.createLinearGradient(250, 0, 350, 0)
    gr.addColorStop(0, 'rgba(90,70,40,0)'); gr.addColorStop(0.5, 'rgba(90,70,40,0.35)'); gr.addColorStop(1, 'rgba(90,70,40,0)')
    g.fillStyle = gr; g.fillRect(250, 0, 100, 372)
    text(g, 'LESSON 4', 40, 50, { size: 16, weight: '800', color: '#2f6ea8' })
    text(g, 'Floating', 40, 86, { size: 34, weight: '800', color: INK })
    fill(g, '#cfe0ee', 40, 110, 220, 120)
    for (let i = 0; i < 3; i++) stroke(g, [[40, 190 + i * 14], [110, 184 + i * 14], [190, 194 + i * 14], [260, 188 + i * 14]], '#5a9fd0', 3, rnd, 0)
    disc(g, 100, 168, 10, '#8a5f42')
    stroke(g, [[110, 172], [160, 176], [204, 172]], '#8a5f42', 9, rnd, 0)
    text(g, 'Fig. 4.1  Let the water hold you.', 40, 254, { size: 13, color: '#6a6458' })
    for (let i = 0; i < 5; i++) fill(g, 'rgba(60,54,44,0.5)', 40, 276 + i * 16, i === 4 ? 120 : 220, 4)
    text(g, 'You will not sink.', 330, 60, { size: 24, weight: '800', color: INK })
    for (let i = 0; i < 15; i++) fill(g, 'rgba(60,54,44,0.5)', 330, 84 + i * 17, i % 5 === 4 ? 130 : 230, 4)
    text(g, '42', 40, 356, { size: 13, color: '#6a6458' })
    text(g, '43', 548, 356, { size: 13, color: '#6a6458' })
    age(g, 600, 372, rnd, { specks: 60, edge: 0.15 })
    return tex(c)
  },

  swimBook() {
    const [c, g] = make(300, 384)
    const rnd = mulberry32(61)
    fill(g, '#2f6ea8', 0, 0, 300, 384)
    fill(g, '#f2c14e', 0, 0, 300, 150)
    disc(g, 226, 82, 40, '#f7e3a0')
    for (let i = 0; i < 5; i++) {
      g.fillStyle = ['#3f86c0', '#2f6ea8', '#5a9fd0', '#2a5f94', '#4a90c8'][i]
      g.beginPath()
      g.moveTo(0, 150 + i * 38)
      for (let x = 0; x <= 300; x += 50) g.quadraticCurveTo(x + 25, 132 + i * 38 + (i % 2 ? 14 : -4), x + 50, 150 + i * 38)
      g.lineTo(300, 384); g.lineTo(0, 384)
      g.fill()
    }
    // swimmer
    disc(g, 104, 176, 13, '#8a5f42')
    stroke(g, [[116, 184], [170, 196], [214, 186]], '#8a5f42', 12, rnd, 0)
    stroke(g, [[122, 180], [150, 150], [176, 158]], '#8a5f42', 9, rnd, 0)
    fill(g, 'rgba(20,40,70,0.55)', 0, 290, 300, 94)
    text(g, 'SWIMMING', 150, 332, { size: 40, weight: '800', color: CREAM, align: 'center' })
    text(g, 'for Adult Beginners', 150, 364, { size: 22, color: '#cfe0ee', align: 'center' })
    age(g, 300, 384, rnd, { specks: 80, edge: 0.2 })
    return tex(c)
  },

  // 5-3: the visitor book, open at the last page
  guestbook() {
    const [c, g] = make(520, 390)
    const rnd = mulberry32(72)
    fill(g, '#7a2e2a', 0, 0, 520, 390)
    fill(g, '#f3ead2', 12, 12, 244, 366)
    fill(g, '#efe5cb', 264, 12, 244, 366)
    fill(g, 'rgba(0,0,0,0.12)', 250, 12, 20, 366)
    for (const x0 of [12, 264]) {
      text(g, x0 === 12 ? 'VISITORS' : '2035', x0 + 16, 44, { size: 17, weight: '700', color: '#8a7f66' })
      for (let r = 0; r < 12; r++) {
        const y = 66 + r * 26
        g.strokeStyle = '#cfc4a6'
        g.lineWidth = 1.5
        g.beginPath(); g.moveTo(x0 + 12, y + 8); g.lineTo(x0 + 232, y + 8); g.stroke()
        const last = x0 === 264 && r === 7
        if (x0 === 12 || r < 7) scribble(g, x0 + 16, y, 120 + rnd() * 90, ['#2d3a6b', '#1f1f1f', '#3a3a3a'][r % 3], rnd, 6, 1.3)
        if (last) {
          text(g, '2035-08-28 · Visitors: none', x0 + 14, y + 4, { font: HAND, size: 19, color: '#1f2f6b', weight: '700' })
          text(g, 'Note: last day', x0 + 14, y + 30, { font: HAND, size: 19, color: '#1f2f6b', weight: '700' })
        }
      }
    }
    age(g, 520, 390, rnd, { specks: 100, edge: 0.12 })
    return tex(c)
  },

  // 1-3: Ian's note under the pebble
  benchNote() {
    const [c, g] = make(300, 410)
    const rnd = mulberry32(529)
    fill(g, '#efe8d2', 0, 0, 300, 410)
    for (let y = 60; y < 400; y += 30) {
      g.strokeStyle = 'rgba(110,150,190,0.3)'
      g.lineWidth = 1.5
      g.beginPath(); g.moveTo(0, y); g.lineTo(300, y); g.stroke()
    }
    text(g, 'To the next ranger:', 20, 46, { font: HAND, size: 28, color: '#1f2f6b', weight: '700' })
    let y = 82
    ;[3, 2, 1, 1].forEach((n, k) => {
      text(g, `${k + 1}.`, 14, y + 6, { font: HAND, size: 20, color: '#1f2f6b' })
      for (let i = 0; i < n; i++) {
        scribble(g, 40, y, 200 + rnd() * 40, '#1f2f6b', rnd, 7, 1.5)
        y += 30
      }
      y += 8
    })
    text(g, '— Ian C., 2046.5.29', 282, 356, { font: HAND, size: 22, color: '#1f2f6b', align: 'right' })
    scribble(g, 20, 386, 220, '#1f2f6b', rnd, 6, 1.3)
    age(g, 300, 410, rnd, { specks: 70, edge: 0.14 })
    return tex(c)
  },

  // RV: the ranger's vest
  vest() {
    const [c, g] = make(360, 480)
    fill(g, '#d8f03a', 0, 0, 360, 480)
    poly(g, [[0, 0], [70, 0], [40, 130], [0, 150]], '#c4dc30')
    poly(g, [[360, 0], [290, 0], [320, 130], [360, 150]], '#c4dc30')
    fill(g, '#d9dcd6', 0, 250, 360, 44)
    fill(g, '#d9dcd6', 0, 350, 360, 44)
    fill(g, 'rgba(255,255,255,0.5)', 0, 262, 360, 8)
    fill(g, 'rgba(255,255,255,0.5)', 0, 362, 360, 8)
    text(g, 'HISTORIC SITE', 180, 150, { size: 40, weight: '800', color: '#3a4a10', align: 'center' })
    text(g, 'RANGER', 180, 200, { size: 50, weight: '800', color: '#3a4a10', align: 'center' })
    text(g, 'VOLUNTEER', 180, 236, { size: 24, weight: '700', color: '#5a6a20', align: 'center' })
    return tex(c)
  },

  // basement: the mug
  mug() {
    const [c, g] = make(512, 128)
    fill(g, '#e8e4da', 0, 0, 512, 128)
    // a plain white mug, no print (script 12-14: the #coffee-incident mug lives only in the 2F kitchenette)
    return tex(c)
  },

  // lobby: the campus poster, behind cracked glass
  posterCampus() {
    const [c, g] = make(520, 740)
    const rnd = mulberry32(101)
    fill(g, CREAM, 0, 0, 520, 740)
    g.save()
    g.beginPath(); g.rect(30, 30, 460, 560); g.clip()
    const sky = g.createLinearGradient(0, 30, 0, 420)
    sky.addColorStop(0, '#5f8fa6')
    sky.addColorStop(0.55, '#d9b48a')
    sky.addColorStop(1, '#f0a565')
    g.fillStyle = sky
    g.fillRect(0, 0, 520, 740)
    disc(g, 360, 250, 70, '#ffd59a')
    poly(g, [[0, 330], [90, 270], [200, 320], [310, 262], [420, 310], [520, 280], [520, 600], [0, 600]], '#e2b493')
    poly(g, [[0, 380], [120, 330], [260, 372], [380, 326], [520, 370], [520, 600], [0, 600]], '#c29090')
    poly(g, [[0, 430], [160, 392], [330, 430], [520, 400], [520, 600], [0, 600]], '#d4a071')
    // pines and the barrel-roofed buildings
    for (const [x, h] of [[60, 190], [100, 150], [440, 210], [476, 160]]) {
      fill(g, '#5a3a2a', x - 3, 470 - h * 0.3, 6, h * 0.3 + 40)
      for (let i = 0; i < 4; i++) poly(g, [[x, 470 - h + i * h * 0.16], [x - 16 - i * 7, 470 - h * 0.62 + i * h * 0.16], [x + 16 + i * 7, 470 - h * 0.62 + i * h * 0.16]], ['#2f4a3a', '#36543f'][i % 2])
    }
    fill(g, '#e4d6bd', 140, 420, 250, 90)
    g.fillStyle = '#7d6f62'
    g.beginPath(); g.ellipse(265, 420, 125, 34, 0, Math.PI, 0); g.fill()
    for (let i = 0; i < 7; i++) fill(g, DEEP, 152 + i * 34, 440, 24, 44)
    fill(g, '#a2853f', 0, 510, 520, 90)
    dino(g, 262, 580, 0.9, DEEP, { bones: true })
    g.restore()
    text(g, 'Logoog', 34, 656, { size: 64, weight: '800', color: DEEP })
    googolDots(g, 292, 636, 11)
    text(g, 'BAYSIDE CAMPUS · B21–B25', 36, 700, { size: 24, weight: '700', color: ORANGE })
    age(g, 520, 740, rnd, { specks: 180, bleach: 0.22, edge: 0.2 })
    return tex(c)
  },

  // lobby: ride a campus bike
  posterBike() {
    const [c, g] = make(520, 740)
    const rnd = mulberry32(102)
    fill(g, '#22424a', 0, 0, 520, 740)
    disc(g, 260, 300, 190, '#e9b44c')
    poly(g, [[0, 420], [520, 380], [520, 520], [0, 520]], '#3f7f8a')
    // the bike, four colours
    const ring = (x, col) => {
      g.strokeStyle = INK; g.lineWidth = 16
      g.beginPath(); g.arc(x, 400, 82, 0, 6.3); g.stroke()
      g.strokeStyle = col; g.lineWidth = 6
      g.beginPath(); g.arc(x, 400, 68, 0, 6.3); g.stroke()
    }
    ring(150, G4[3]); ring(380, G4[3])
    stroke(g, [[150, 400], [240, 400], [330, 270], [380, 400]], G4[2], 14, rnd, 0)
    stroke(g, [[240, 400], [210, 280], [330, 270]], G4[2], 14, rnd, 0)
    stroke(g, [[210, 280], [200, 250]], '#8d8a84', 8, rnd, 0)
    fill(g, INK, 172, 238, 64, 14)
    stroke(g, [[330, 270], [322, 220], [290, 212]], '#8d8a84', 8, rnd, 0)
    fill(g, G4[1], 330, 196, 78, 56)
    g.strokeStyle = G4[0]; g.lineWidth = 10
    g.beginPath(); g.arc(150, 400, 96, 3.5, 5.6); g.stroke()
    g.beginPath(); g.arc(380, 400, 96, 3.9, 5.9); g.stroke()
    text(g, 'TAKE ONE.', 260, 590, { size: 68, weight: '800', color: CREAM, align: 'center' })
    text(g, 'LEAVE IT ANYWHERE.', 260, 650, { size: 38, weight: '800', color: '#e9b44c', align: 'center' })
    text(g, 'Logoog campus bikes', 260, 700, { size: 20, color: '#9cc0c8', align: 'center' })
    age(g, 520, 740, rnd, { specks: 180, bleach: 0.18, edge: 0.25 })
    return tex(c)
  },
}

function sticky(lines, { seed = 1, color = '#f3e27a', bleach = 0, size = 60, font = MARKER } = {}) {
  const [c, g] = make(320, 320)
  const rnd = mulberry32(seed)
  fill(g, color, 0, 0, 320, 320)
  fill(g, 'rgba(0,0,0,0.06)', 0, 0, 320, 44)
  lines.forEach((l, i) => text(g, l, 28, 120 + i * size * 1.15, { font, size, color: '#3a342c', rot: -0.03 }))
  // the curl at the bottom corner
  poly(g, [[320, 320], [250, 320], [320, 250]], 'rgba(0,0,0,0.14)')
  poly(g, [[320, 250], [262, 262], [250, 320]], '#fbf1a6')
  age(g, 320, 320, rnd, { specks: 50, tone: '120,100,30', edge: 0.1, bleach })
  return tex(c)
}

// office wallpaper with jokes lives in its own file
Object.assign(ART, GAGS, FE_ARTS)

// The spare badge on the hook by the office door (name egg 43): the same card as Yiming's
// (`badge`), but a loaner has no photo, it has the dinosaur (user 12-09).
ART.eggBadge = () => {
  const [c, g] = make(300, 400)
  const rnd = mulberry32(543)
  fill(g, '#f4f1e8', 0, 0, 300, 400)
  fill(g, G4[1], 0, 0, 300, 74)
  googolDots(g, 34, 38, 10, 24)
  text(g, 'Logoog', 280, 49, { size: 30, weight: '700', color: '#fff', align: 'right' })
  g.fillStyle = '#b9b3a4'
  rrect(g, 122, 84, 56, 13, 6)
  g.fill()
  // where the photo would be: Old Dan on a pale field
  fill(g, '#e6dcc0', 78, 110, 144, 132)
  g.strokeStyle = '#b9b3a4'
  g.lineWidth = 3
  g.strokeRect(78, 110, 144, 132)
  dino(g, 149, 232, 0.44, DEEP, { hat: false })
  text(g, 'Minseo Kwon', 150, 280, { size: 30, weight: '700', align: 'center' })
  fill(g, G4[2], 60, 294, 180, 34)
  text(g, 'SPARE BADGE', 150, 319, { size: 22, weight: '800', align: 'center', color: INK })
  text(g, '(lost: 4 times)', 150, 366, { font: MARKER, size: 26, align: 'center', color: RED, rot: -0.03 })
  g.strokeStyle = 'rgba(90,80,60,0.5)'
  g.lineWidth = 4
  g.strokeRect(3, 3, 294, 394)
  age(g, 300, 400, rnd, { specks: 70, edge: 0.12, bleach: 0.1 })
  return tex(c)
}

const cache = new Map()
export function posterTexture(name) {
  if (!ART[name]) return null
  if (!cache.has(name)) cache.set(name, ART[name]())
  return cache.get(name)
}

export const POSTER_NAMES = Object.keys(ART)
