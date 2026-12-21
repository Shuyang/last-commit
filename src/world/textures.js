import * as THREE from 'three'
import { mulberry32 } from './random.js'

function canvas(size) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  return [c, c.getContext('2d')]
}

function finish(c, repeat = 1) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat, repeat)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export function groundTexture() {
  const [c, g] = canvas(512)
  const rnd = mulberry32(7)
  g.fillStyle = '#9a7f3e'
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 9000; i++) {
    const l = 30 + rnd() * 25
    g.fillStyle = `hsla(${32 + rnd() * 30}, ${35 + rnd() * 25}%, ${l}%, 0.35)`
    g.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 5, 2 + rnd() * 5)
  }
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(90, 75, 50, ${0.08 + rnd() * 0.1})`
    g.beginPath()
    g.arc(rnd() * 512, rnd() * 512, 10 + rnd() * 40, 0, Math.PI * 2)
    g.fill()
  }
  return finish(c, 50)
}

// Path slabs (one repeat = 6 m, four slabs a side). User 12-21: the first cracks were zigzag scribbles with
// square green patches and hard round stains, "too abstract". Now: hairline cracks that wander and fork the
// way slabs really break (mostly from a joint or a corner), dry dirt gathered in the cracks and
// joints (no moss: California), damp stains as soft irregular clouds. Everything is drawn wrapped so the texture still tiles.
export function concreteTexture() {
  const S = 1024
  const [c, g] = canvas(S)
  const rnd = mulberry32(11)
  g.fillStyle = '#b3a48e'
  g.fillRect(0, 0, S, S)
  for (let i = 0; i < 16000; i++) {
    const v = 120 + rnd() * 60
    g.fillStyle = `rgba(${v},${v - 3},${v - 8},0.22)`
    g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 3, 1 + rnd() * 3)
  }
  // run a drawing at every wrap offset it could reach
  const wrapped = (fn) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.save(); g.translate(ox, oy); fn(); g.restore() } }
  // damp stains: a few overlapping soft blobs each, no outline
  for (let i = 0; i < 16; i++) {
    const x = rnd() * S, y = rnd() * S, n = 3 + Math.floor(rnd() * 4), a = 0.05 + rnd() * 0.05
    const blobs = Array.from({ length: n }, () => [x + (rnd() - 0.5) * 110, y + (rnd() - 0.5) * 110, 35 + rnd() * 70])
    wrapped(() => {
      for (const [bx, by, r] of blobs) {
        const gr = g.createRadialGradient(bx, by, r * 0.15, bx, by, r)
        gr.addColorStop(0, `rgba(84,72,52,${a})`)
        gr.addColorStop(1, 'rgba(84,72,52,0)')
        g.fillStyle = gr
        g.fillRect(bx - r, by - r, r * 2, r * 2)
      }
    })
  }
  // slab joints, with a little dirt settled along them
  for (let i = 0; i <= S; i += S / 4) {
    g.strokeStyle = 'rgba(84,72,52,0.12)'
    g.lineWidth = 9
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.moveTo(0, i); g.lineTo(S, i); g.stroke()
    g.strokeStyle = 'rgba(60,58,50,0.55)'
    g.lineWidth = 3
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.moveTo(0, i); g.lineTo(S, i); g.stroke()
  }
  // a pocket of dirt (the helper keeps its first name): a handful of small soft ovals
  // (its own seeded stream, so every wrapped copy of a clump is the same clump)
  const moss = (x, y, size, seed) => {
    const rnd = mulberry32(seed)
    const n = 5 + Math.floor(rnd() * 6)
    for (let k = 0; k < n; k++) {
      const r = size * (0.35 + rnd() * 0.65)
      const mx = x + (rnd() - 0.5) * size * 1.6, my = y + (rnd() - 0.5) * size * 1.6
      // dry dirt and straw dust, not moss: nothing stays green on paving through a California summer (user 12-21)
      g.fillStyle = `hsla(${30 + rnd() * 14}, ${22 + rnd() * 14}%, ${30 + rnd() * 16}%, ${0.16 + rnd() * 0.18})`
      g.beginPath()
      g.ellipse(mx, my, r, r * (0.55 + rnd() * 0.4), rnd() * Math.PI, 0, Math.PI * 2)
      g.fill()
    }
  }
  // cracks: start on a joint, wander with a slowly turning heading, thin towards the end, sometimes fork
  const crack = (x, y, dir, len, w, depth) => {
    const pts = [[x, y]]
    // (user 12-21: the first redraw curved like a vine; concrete breaks in straight runs with sharp kinks)
    const steps = Math.max(4, Math.round(len / 9))
    let run = 0
    for (let s = 0; s < steps; s++) {
      if (run-- <= 0) { dir += (rnd() - 0.5) * (s ? 1.0 : 0); run = 3 + Math.floor(rnd() * 7) }
      const wob = (rnd() - 0.5) * 0.12
      x += Math.cos(dir + wob) * 9; y += Math.sin(dir + wob) * 9
      pts.push([x, y])
    }
    const forks = []
    wrapped(() => {
      for (let s = 1; s < pts.length; s++) {
        const k = 1 - s / pts.length
        g.strokeStyle = `rgba(42,38,30,${0.35 + k * 0.4})`
        g.lineWidth = Math.max(0.7, w * (0.35 + k * 0.65))
        g.beginPath(); g.moveTo(pts[s - 1][0], pts[s - 1][1]); g.lineTo(pts[s][0], pts[s][1]); g.stroke()
      }
    })
    const mossAt = pts.filter(() => rnd() < 0.1).map(([mx, my]) => [mx, my, 3 + rnd() * 5, Math.floor(rnd() * 1e6)])
    wrapped(() => { for (const [mx, my, ms, sd] of mossAt) moss(mx, my, ms, sd) })
    if (depth < 2) for (let s = 2; s < pts.length - 2; s++) if (rnd() < 0.09) forks.push([pts[s][0], pts[s][1], Math.atan2(pts[s][1] - pts[s - 1][1], pts[s][0] - pts[s - 1][0]) + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.6), len * (0.25 + rnd() * 0.3)])
    for (const [fx, fy, fd, fl] of forks) crack(fx, fy, fd, fl, w * 0.7, depth + 1)
  }
  const Q = S / 4
  for (let k = 0; k < 11; k++) {
    // from a point on a joint, heading into the slab
    const onX = rnd() < 0.5
    const j = Math.floor(rnd() * 4) * Q
    const u = rnd() * S
    const side = rnd() < 0.5 ? 1 : -1
    const dir = (onX ? (side > 0 ? 0 : Math.PI) : (side > 0 ? Math.PI / 2 : -Math.PI / 2)) + (rnd() - 0.5) * 1.2
    crack(onX ? j : u, onX ? u : j, dir, 70 + rnd() * 170, 1.6 + rnd() * 1.2, 0)
  }
  // dirt gathered in stretches of the joints
  for (let k = 0; k < 18; k++) {
    const onX = rnd() < 0.5
    const j = Math.floor(rnd() * 4) * Q
    let u = rnd() * S
    const n = 3 + Math.floor(rnd() * 8)
    const spots = Array.from({ length: n }, () => { u += 5 + rnd() * 9; return [onX ? j + (rnd() - 0.5) * 3 : u, onX ? u : j + (rnd() - 0.5) * 3, 2.5 + rnd() * 4, Math.floor(rnd() * 1e6)] })
    wrapped(() => { for (const [mx, my, ms, sd] of spots) moss(mx, my, ms, sd) })
  }
  return finish(c, 1)
}

export function wallTexture() {
  const [c, g] = canvas(256)
  const rnd = mulberry32(3)
  g.fillStyle = '#e6d8bf'
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2500; i++) {
    const v = 180 + rnd() * 50
    g.fillStyle = `rgba(${v},${v - 4},${v - 14},0.3)`
    g.fillRect(rnd() * 256, rnd() * 256, 2, 2)
  }
  // rain streaks
  for (let i = 0; i < 40; i++) {
    const x = rnd() * 256
    const grad = g.createLinearGradient(0, 0, 0, 256)
    grad.addColorStop(0, 'rgba(70,65,50,0.25)')
    grad.addColorStop(1, 'rgba(70,65,50,0)')
    g.fillStyle = grad
    g.fillRect(x, 0, 1 + rnd() * 3, 80 + rnd() * 170)
  }
  return finish(c, 1)
}

export function vineTexture(seed = 1) {
  const [c, g] = canvas(256)
  const rnd = mulberry32(seed)
  g.clearRect(0, 0, 256, 256)
  for (let s = 0; s < 9; s++) {
    let x = rnd() * 256
    let y = 0
    const len = 120 + rnd() * 136
    while (y < len) {
      x += (rnd() - 0.5) * 6
      y += 2
      const r = 3 + rnd() * 7 * (1 - y / 300)
      g.fillStyle = `hsl(${85 + rnd() * 35}, ${35 + rnd() * 25}%, ${16 + rnd() * 18}%)`
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
    }
  }
  const t = finish(c, 1)
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
  return t
}

export function signTexture() {
  const [c, g] = canvas(1024)
  c.height = 384
  g.fillStyle = '#e9e5da'
  g.fillRect(0, 0, 1024, 384)
  g.fillStyle = '#2b2b2b'
  g.font = '600 150px "Helvetica Neue", Arial, sans-serif'
  g.textBaseline = 'middle'
  // One of the o's fell off long ago; only a cleaner patch and two screw holes remain.
  g.fillText('Logo', 80, 150)
  const goW = g.measureText('Logo').width
  const oW = g.measureText('o').width
  g.fillStyle = 'rgba(255,255,255,0.35)'
  g.beginPath(); g.ellipse(80 + goW + oW / 2, 160, oW / 2.2, 48, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#5b574e'
  g.beginPath(); g.arc(80 + goW + oW / 2, 118, 4, 0, 6.3); g.arc(80 + goW + oW / 2, 200, 4, 0, 6.3); g.fill()
  g.fillStyle = '#2b2b2b'
  g.fillText('g', 80 + goW + oW, 150)
  g.fillStyle = '#6b6b66'
  g.font = '400 48px "Helvetica Neue", Arial, sans-serif'
  g.fillText('Bayside Campus  ·  Mountain Park, CA', 86, 280)
  // weathering
  const rnd = mulberry32(21)
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(90,80,60,${rnd() * 0.25})`
    g.fillRect(rnd() * 1024, rnd() * 384, 2 + rnd() * 10, 2 + rnd() * 10)
  }
  g.fillStyle = 'rgba(120,90,50,0.35)'
  g.fillRect(0, 330, 1024, 54)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// Signatures and doodles on the back of the dinosaur's plinth.
export function signaturesTexture() {
  const [c, g] = canvas(1024)
  c.height = 256
  g.fillStyle = '#a7a397'
  g.fillRect(0, 0, 1024, 256)
  const rnd = mulberry32(46)
  const names = ['Asha ☺', 'D. Volkov', 'mei', 'J.R. was here', 'Sam K', 'ana', 'tomás', 'Zhou', 'Kofi', 'yuki 2026', 'Ravi', 'L.', 'happy bday Dan', 'oncall forever', 'Nadia', 'Ben + Ollie', 'Jay', 'wip', 'Hana', 'M.', 'Theo', 'rest well']
  const inks = ['#2d3a6b', '#1f1f1f', '#6b2d3a', '#2d5a3a', '#3a3a3a']
  for (let i = 0; i < 60; i++) {
    const n = names[i % names.length]
    g.save()
    g.translate(20 + rnd() * 940, 30 + rnd() * 210)
    g.rotate((rnd() - 0.5) * 0.4)
    g.fillStyle = inks[Math.floor(rnd() * inks.length)]
    g.globalAlpha = 0.35 + rnd() * 0.55
    g.font = `${rnd() < 0.5 ? 'italic ' : ''}${18 + rnd() * 18}px "Bradley Hand", "Comic Sans MS", cursive`
    g.fillText(n, 0, 0)
    g.restore()
  }
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(80,75,60,${rnd() * 0.2})`
    g.fillRect(rnd() * 1024, rnd() * 256, 2 + rnd() * 8, 2 + rnd() * 8)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function plaqueTexture() {
  const [c, g] = canvas(512)
  c.height = 320
  g.fillStyle = '#6d5a3a'
  g.fillRect(0, 0, 512, 320)
  g.strokeStyle = '#b8a070'
  g.lineWidth = 6
  g.strokeRect(14, 14, 484, 292)
  g.fillStyle = '#e8d7a8'
  g.textAlign = 'center'
  g.font = '700 64px Georgia, serif'
  g.fillText('OLD DAN', 256, 110)
  g.font = '28px "Helvetica Neue", "PingFang SC", sans-serif'
  g.fillText('Logoog Bayside Campus · Senior Staff', 256, 175)
  g.fillText('Start date: Late Cretaceous', 256, 220)
  g.fillText('Please do not climb', 256, 265)
  const rnd = mulberry32(8)
  for (let i = 0; i < 400; i++) {
    g.fillStyle = `rgba(60,110,90,${rnd() * 0.35})` // verdigris
    g.fillRect(rnd() * 512, rnd() * 320, 2 + rnd() * 10, 2 + rnd() * 10)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function stripesTexture() {
  const [c, g] = canvas(128)
  const cols = ['#d9a640', '#4e8fa0', '#c9567a']
  for (let i = 0; i < 8; i++) {
    g.fillStyle = cols[i % 3]
    g.fillRect(0, i * 16, 128, 16)
  }
  for (let i = 0; i < 30; i++) {
    g.fillStyle = 'rgba(240,230,210,0.9)'
    g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 3, 0, 6.3); g.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function labelTexture(text) {
  const [c, g] = canvas(256)
  c.height = 128
  g.fillStyle = '#3a3a36'
  g.fillRect(0, 0, 256, 128)
  g.fillStyle = '#e0dccf'
  g.font = '700 84px "Helvetica Neue", Arial, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, 128, 68)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function chainTexture() {
  const [c, g] = canvas(128)
  g.clearRect(0, 0, 128, 128)
  g.strokeStyle = '#ffffff'
  g.lineWidth = 2
  for (let i = -128; i < 256; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke()
    g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke()
  }
  const t = finish(c, 1)
  t.repeat.set(6, 4)
  return t
}

// Standing-seam metal roofing: faint parallel ribs and streaks.
export function seamTexture() {
  const [c, g] = canvas(64)
  const rnd = mulberry32(64)
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, 64, 64)
  g.fillStyle = '#9a9a9a'
  g.fillRect(0, 0, 4, 64)
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(120,90,60,${rnd() * 0.15})`
    g.fillRect(rnd() * 64, rnd() * 64, 1 + rnd() * 3, 6 + rnd() * 20)
  }
  const t = finish(c, 1)
  return t
}

// Generic text panel: screens, notes, whiteboards.
export function textTexture(lines, { w = 512, h = 256, bg = '#111', fg = '#ddd', size = 28, font = 'Helvetica Neue, PingFang SC, sans-serif', align = 'left', pad = 24, mono = false } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  if (bg) {
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
  }
  g.fillStyle = fg
  g.font = `${size}px ${mono ? 'Menlo, Consolas, monospace' : font}`
  g.textAlign = align
  g.textBaseline = 'top'
  const x = align === 'center' ? w / 2 : pad
  ;(Array.isArray(lines) ? lines : [lines]).forEach((l, i) => g.fillText(l, x, pad + i * size * 1.35))
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
