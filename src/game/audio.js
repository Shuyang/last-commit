// All sound is synthesised with WebAudio: no audio files, in keeping with the code-only
// models. Wind, insects, birds, the basement fan, footsteps, the Prismbook lid, keys and
// IRC blips, the shuttle. Starts on the first click or key press (browsers require it).
import { G, useGame } from './store.js'
import { onPath } from '../world/layout.js'

let ctx = null
let master, amb, birdBus // master output, ambience bus, birds (with echo)
const beds = {} // name -> GainNode
let noiseBuf = null
let muted = localStorage.getItem('lastcommit.mute') === '1'

function noise() {
  const n = ctx.createBufferSource()
  n.buffer = noiseBuf
  n.loop = true
  n.start(0, Math.random() * 2)
  return n
}

function bed(name, build) {
  const g = ctx.createGain()
  g.gain.value = 0
  build(g)
  g.connect(amb)
  beds[name] = g
}

const set = (param, v, t = 1.2) => param.setTargetAtTime(v, ctx.currentTime, t / 3)

export function initAudio() {
  if (ctx) return
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  ctx = new AC()
  master = ctx.createGain()
  master.gain.value = muted ? 0 : 0.9
  master.connect(ctx.destination)
  amb = ctx.createGain()
  amb.connect(master)
  // birds go through a soft echo so they sound like they're out in the trees
  birdBus = ctx.createGain()
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 5200
  const dl = ctx.createDelay(1)
  dl.delayTime.value = 0.21
  const fb = ctx.createGain()
  fb.gain.value = 0.28
  birdBus.connect(lp).connect(master)
  lp.connect(dl).connect(fb).connect(dl)
  fb.connect(master)
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const d = noiseBuf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1

  // wind: band-passed noise whose level and colour drift
  bed('wind', (g) => {
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 420
    f.Q.value = 1.1
    noise().connect(f).connect(g)
    beds.windFilter = f
  })
  // basement fan: low rumble plus a mains hum
  bed('fan', (g) => {
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = 260
    noise().connect(f).connect(g)
    for (const [hz, v] of [[60, 0.18], [120, 0.1], [240, 0.03]]) {
      const o = ctx.createOscillator()
      o.frequency.value = hz
      const og = ctx.createGain()
      og.gain.value = v
      o.connect(og).connect(g)
      o.start()
    }
  })
  // quiet room tone for interiors
  bed('room', (g) => {
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = 180
    noise().connect(f).connect(g)
  })
  // the shuttle's electric motor
  bed('bus', (g) => {
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.value = 72
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = 300
    o.connect(f).connect(g)
    o.start()
    const n = ctx.createBiquadFilter()
    n.type = 'bandpass'
    n.frequency.value = 900
    noise().connect(n).connect(g)
    beds.busOsc = o
  })

  setInterval(critters, 120)
  window.addEventListener('keydown', (e) => {
    if (G().lid && (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter')) keyClick()
  })
  useGame.subscribe(onState)
  onState(G(), {})
}

let windT = 0
function update(s) {
  if (!ctx) return
  const out = s.where === 'outside' || s.where === 'roof'
  const ending = s.ending || s.rolling
  const smoke = s.smoke || 0
  // wind gusts: re-aim every few seconds
  if (ctx.currentTime > windT) {
    windT = ctx.currentTime + 2 + Math.random() * 4
    const base = out ? 0.05 + Math.random() * 0.06 : 0.01
    set(beds.wind.gain, ending ? 0 : base * (1 + smoke * 0.15), 3)
    set(beds.windFilter.frequency, (smoke > 1 ? 260 : 360) + Math.random() * 260, 3)
  }
  set(beds.fan.gain, s.where === 'basement' && s.ending !== 'fanoff' && !s.rolling ? 0.22 : out && near(12, -49.3, 8) ? 0.05 : 0, 0.8)
  set(beds.room.gain, !out && s.where !== 'basement' && !ending ? 0.05 : 0, 0.8)
  const bus = s.bus === 'here' ? 0.12 : 0
  set(beds.bus.gain, s.bus === 'leaving' ? 0 : bus, s.bus === 'leaving' ? 5 : 0.5)
  if (s.bus === 'leaving') set(beds.busOsc.frequency, 140, 3)
  set(master.gain, muted || s.rolling ? 0 : 0.9, 0.3)
  // credits music on (music.js): ambience drops well under it (user 12-07: 环境音盖住了音乐)
  const under = globalThis.__lcMusicOn ? 0.25 : 1
  set(amb.gain, under, 2)
  set(birdBus.gain, under, 2)
  if (window.__audioSolo) for (const k of ['wind', 'fan', 'room', 'bus']) beds[k].gain.value = 0
}

import { player } from './events.js'
const near = (x, z, r) => Math.hypot(player.x - x, player.z - z) < r

// insects at dusk and night, birds in the morning
function critters() {
  const s = G()
  update(s)
  if (!ctx || muted || s.phase !== 'play' || s.ending || s.rolling) return
  const out = s.where === 'outside' || s.where === 'roof'
  const vol = (out ? 1 : s.where === 'rv' ? 0.25 : 0) * (globalThis.__lcMusicOn ? 0.25 : 1)
  if (!vol || s.hush || s.smoke >= 3 || s.fade > 0.99 && !s.insectsInDark) return // hush: ch1's last seconds
  // insects fade in from dusk: a few chirps at dusk, a full chorus at night (user 12-06: 晚上加上虫鸣)
  const bugs = { dusk: 0.3, sunset: 0.4, blue: 0.6, night: 0.75 }[s.time]
  if (bugs && Math.random() < bugs) cricket(vol * (s.time === 'dusk' ? 0.6 : 1))
  if (bugs && s.time !== 'dusk' && Math.random() < bugs * 0.06) treeCricket(vol)
  // birds: every few seconds in the morning, now and then by day, rarely at dusk
  if (ctx.currentTime > nextBird) {
    const gap = { morning: [2, 6], day: [5, 14], dusk: [14, 30] }[s.time]
    if (gap) {
      nextBird = ctx.currentTime + gap[0] + Math.random() * (gap[1] - gap[0])
      bird(vol, s.time)
    } else nextBird = ctx.currentTime + 5
  }
}
let nextBird = 0

function blip({ freq, type = 'sine', dur = 0.05, vol = 0.1, pan = 0, at = 0, slide, attack = 0.004, vib = 0, vibRate = 30, out, filter }) {
  const t = ctx.currentTime + at
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur)
  if (vib) {
    // fast frequency wobble: turns a whistle into a trill
    const l = ctx.createOscillator()
    l.frequency.value = vibRate
    const lg = ctx.createGain()
    lg.gain.value = vib
    l.connect(lg).connect(o.frequency)
    l.start(t)
    l.stop(t + dur + 0.02)
  }
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vol, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  const p = ctx.createStereoPanner()
  p.pan.value = pan
  let src = o
  if (filter) {
    const f = ctx.createBiquadFilter()
    f.type = filter.type || 'bandpass'
    f.frequency.value = filter.freq
    f.Q.value = filter.q || 1
    src = o.connect(f)
  }
  src.connect(g).connect(p).connect(out || master)
  o.start(t)
  o.stop(t + dur + 0.02)
}

function burst({ freq = 1000, q = 1, dur = 0.05, vol = 0.2, type = 'bandpass', pan = 0, at = 0, attack = 0.003, sweep }) {
  const t = ctx.currentTime + at
  const n = ctx.createBufferSource()
  n.buffer = noiseBuf
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vol, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  const p = ctx.createStereoPanner()
  p.pan.value = pan
  n.connect(f).connect(g).connect(p).connect(master)
  n.start(t, Math.random() * 1.5)
  n.stop(t + dur + 0.02)
}

function cricket(vol) {
  const pan = Math.random() * 2 - 1
  const f = 4200 + Math.random() * 900
  const n = 2 + Math.floor(Math.random() * 3)
  for (let i = 0; i < n; i++) blip({ freq: f, dur: 0.03, vol: 0.03 * vol, pan, at: i * 0.055 })
}

// a long soft trill from somewhere in the grass (tree cricket): ~1–2 s of fast pulses
function treeCricket(vol) {
  const pan = Math.random() * 1.6 - 0.8
  const f = 2700 + Math.random() * 500
  const n = 30 + Math.floor(Math.random() * 40)
  for (let i = 0; i < n; i++) blip({ freq: f, dur: 0.018, vol: 0.016 * vol * Math.min(1, i / 8, (n - i) / 8), pan, at: i * 0.032 })
}

// A handful of made-up but familiar-sounding calls. Each comes from a random
// direction and distance.
const BIRDS = {
  // sparrow-ish: a run of quick falling chirps
  chirps(v, pan) {
    const f = 3400 + Math.random() * 1400
    const n = 3 + Math.floor(Math.random() * 5)
    for (let i = 0; i < n; i++) blip({ freq: f * (1 + Math.random() * 0.08), slide: f * 0.62, dur: 0.06, vol: 0.15 * v, pan, at: i * (0.09 + Math.random() * 0.04), out: birdBus })
  },
  // two clear whistled notes, the second lower ("fee-bee")
  whistle(v, pan) {
    const f = 3000 + Math.random() * 900
    blip({ freq: f, slide: f * 1.02, dur: 0.32, attack: 0.04, vol: 0.120 * v, pan, out: birdBus })
    blip({ freq: f * 0.84, slide: f * 0.82, dur: 0.36, attack: 0.04, vol: 0.105 * v, pan, at: 0.42, out: birdBus })
    if (Math.random() < 0.4) blip({ freq: f * 0.84, slide: f * 0.82, dur: 0.3, attack: 0.04, vol: 0.090 * v, pan, at: 0.86, out: birdBus })
  },
  // a fast warbling trill
  trill(v, pan) {
    const f = 4200 + Math.random() * 1200
    blip({ freq: f, slide: f * (0.85 + Math.random() * 0.3), dur: 0.5 + Math.random() * 0.5, attack: 0.05, vib: 500, vibRate: 22 + Math.random() * 10, vol: 0.090 * v, pan, out: birdBus })
  },
  // a dove somewhere far off: hoo-OO-hoo hoo
  dove(v, pan) {
    const f = 430 + Math.random() * 60
    const notes = [[0, 1, 0.3], [0.38, 1.18, 0.55], [1.05, 1, 0.35], [1.5, 0.98, 0.35]]
    for (const [at, m, d] of notes) blip({ freq: f * m, slide: f * m * 0.94, dur: d, attack: 0.08, vol: 0.15 * v, pan, at, out: birdBus })
  },
  // a crow, two or three hoarse caws
  crow(v, pan) {
    const n = 2 + Math.floor(Math.random() * 2)
    for (let i = 0; i < n; i++) {
      blip({ type: 'sawtooth', freq: 720, slide: 560, dur: 0.28, attack: 0.02, vol: 0.15 * v, pan, at: i * 0.42, out: birdBus, filter: { freq: 1300, q: 3 } })
      burst({ freq: 1500, q: 2, dur: 0.24, vol: 0.060 * v, pan, at: i * 0.42 })
    }
  },
}
const BIRD_MIX = {
  morning: ['chirps', 'chirps', 'whistle', 'trill', 'trill', 'dove', 'crow'],
  day: ['chirps', 'whistle', 'dove', 'dove', 'crow', 'crow', 'trill'],
  dusk: ['dove', 'whistle', 'crow'],
}
export function bird(vol = 1, time = 'morning', kind) {
  if (!ctx) return
  const list = BIRD_MIX[time] || BIRD_MIX.morning
  kind = kind || list[Math.floor(Math.random() * list.length)]
  const dist = 0.35 + Math.random() * 0.65 // nearer birds are louder
  BIRDS[kind](vol * dist, Math.random() * 1.6 - 0.8)
}

// ---- one-shots ----------------------------------------------------------------
// One footfall: a low heel thump plus a surface layer (grass swish, grit on
// concrete, a hollow ring on the RV roof). Running is louder, quicker and scuffier.
let foot = 1
export function step(x, z, where, run = false) {
  if (!ctx || muted) return
  foot = -foot
  const pan = foot * 0.12
  const k = (run ? 1.7 : 1) * 1.4
  const r = () => 0.85 + Math.random() * 0.3
  const thump = (freq, vol) => blip({ freq: freq * r(), slide: freq * 0.5, dur: run ? 0.07 : 0.09, vol: vol * k, pan })
  if (where === 'roof') {
    thump(110, 0.14)
    burst({ freq: 520 * r(), q: 9, dur: 0.22, vol: 0.05 * k, pan })
    return
  }
  if (where !== 'outside') {
    thump(95, 0.1)
    burst({ freq: 1500 * r(), q: 1.3, dur: run ? 0.04 : 0.05, vol: 0.07 * k, pan })
    return
  }
  if (onPath(x, z)) {
    thump(85, 0.11)
    burst({ freq: 2200 * r(), q: 0.9, dur: run ? 0.05 : 0.07, vol: 0.06 * k, pan })
    if (run) burst({ freq: 3800, q: 0.7, dur: 0.09, vol: 0.03, pan, at: 0.03 }) // scuff
  } else {
    thump(70, 0.07)
    burst({ freq: 3200 * r(), sweep: 1800, q: 0.5, dur: run ? 0.14 : 0.2, attack: 0.02, vol: 0.05 * k, type: 'bandpass', pan })
  }
}

// Doors, ladders and other things the player does.
export function sfx(name, kind) {
  if (!ctx || muted) return
  if (name === 'door') {
    // handle click, then the door itself
    burst({ freq: 2600, q: 6, dur: 0.03, vol: 0.16 })
    burst({ freq: 1800, q: 6, dur: 0.03, vol: 0.12, at: 0.07 })
    if (kind === 'rv') {
      // light aluminium door: a short squeak and a rattly slam
      blip({ type: 'triangle', freq: 900, slide: 1300, dur: 0.35, attack: 0.05, vib: 60, vibRate: 40, vol: 0.03, at: 0.12 })
      burst({ freq: 420, q: 3, dur: 0.18, vol: 0.2, at: 0.55 })
      for (let i = 0; i < 4; i++) burst({ freq: 3000, q: 4, dur: 0.03, vol: 0.05, at: 0.58 + i * 0.035 })
    } else if (kind === 'metal') {
      // heavy fire door: long low creak, push bar, deep boom
      blip({ type: 'sawtooth', freq: 140, slide: 95, dur: 0.8, attack: 0.15, vib: 8, vibRate: 13, vol: 0.05, at: 0.1, filter: { freq: 700, q: 4 } })
      blip({ freq: 70, slide: 45, dur: 0.5, vol: 0.25, at: 0.95 })
      burst({ freq: 300, q: 2, dur: 0.4, vol: 0.12, at: 0.95 })
    } else {
      // glass office door: a swish of air and a soft, heavy close
      burst({ freq: 900, sweep: 400, q: 0.7, dur: 0.6, attack: 0.15, vol: 0.06, at: 0.1 })
      blip({ freq: 90, slide: 55, dur: 0.25, vol: 0.16, at: 0.75 })
      burst({ freq: 2400, q: 8, dur: 0.12, vol: 0.05, at: 0.75 })
    }
  } else if (name === 'locked') {
    // try the handle: it rattles and doesn't give
    for (let i = 0; i < 3; i++) {
      burst({ freq: 2200, q: 5, dur: 0.035, vol: 0.4, at: i * 0.11 })
      burst({ freq: 500, q: 2, dur: 0.06, vol: 0.35, at: i * 0.11 + 0.02 })
    }
  } else if (name === 'ladder') {
    // hands and feet on metal rungs
    for (let i = 0; i < 4; i++) {
      blip({ freq: 1250 + (i % 2) * 180, dur: 0.25, vol: 0.08, at: i * 0.2 })
      burst({ freq: 700, q: 5, dur: 0.08, vol: 0.25, at: i * 0.2 })
    }
  } else if (name === 'foxcry') {
    foxCry()
  } else if (name === 'pickup') {
    burst({ freq: 1200, q: 1, dur: 0.12, attack: 0.03, vol: 0.06 })
  }
}

// ch1 1-10 (script eb368c2): one far-off fox scream in the dark, sharp and almost human. A red fox's
// scream is a hoarse, rising-then-falling shriek about a second long: two rough saw partials gliding
// ~900 → 1500 → 800 Hz, a wobble, breath noise, all low-passed and quiet (far away), with a faint
// echo off the buildings.
function foxCry() {
  const make = (at, vol, pan) => {
    const t = ctx.currentTime + at
    const dur = 1.15
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 2600
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + 0.12)
    g.gain.setValueAtTime(vol * 0.9, t + 0.55)
    g.gain.linearRampToValueAtTime(vol * 0.5, t + 0.85)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    const p = ctx.createStereoPanner()
    p.pan.value = pan
    lp.connect(g).connect(p).connect(master)
    for (const [mul, v] of [[1, 1], [2.02, 0.35]]) {
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(900 * mul, t)
      o.frequency.exponentialRampToValueAtTime(1500 * mul, t + 0.32)
      o.frequency.exponentialRampToValueAtTime(1250 * mul, t + 0.7)
      o.frequency.exponentialRampToValueAtTime(780 * mul, t + dur)
      const l = ctx.createOscillator() // the hoarse wobble
      l.frequency.value = 23
      const lg = ctx.createGain()
      lg.gain.value = 38 * mul
      l.connect(lg).connect(o.frequency)
      const og = ctx.createGain()
      og.gain.value = v
      o.connect(og).connect(lp)
      o.start(t); l.start(t)
      o.stop(t + dur + 0.05); l.stop(t + dur + 0.05)
    }
    burst({ freq: 1400, q: 1.2, dur: 0.9, attack: 0.1, vol: vol * 0.5, at, pan })
  }
  make(0, 0.05, -0.35)
  make(0.28, 0.012, 0.25) // the echo
}

// The ch1 supply drone (SupplyDrone.jsx): a soft, steady rotor hum the scene steers by distance and side.
// Two detuned saws under a low-pass, plus a breath of noise. Returns { set(vol, pan, pitch), stop() }.
export function droneHum() {
  if (!ctx) return { set() {}, stop() {} }
  const g = ctx.createGain()
  g.gain.value = 0
  const p = ctx.createStereoPanner()
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 820
  lp.Q.value = 0.7
  const oscs = [158, 163.5, 316].map((f, i) => {
    const o = ctx.createOscillator()
    o.type = i === 2 ? 'triangle' : 'sawtooth'
    o.frequency.value = f
    const og = ctx.createGain()
    og.gain.value = i === 2 ? 0.25 : 0.5
    o.connect(og).connect(lp)
    o.start()
    return o
  })
  const n = noise()
  const nf = ctx.createBiquadFilter()
  nf.type = 'bandpass'
  nf.frequency.value = 520
  nf.Q.value = 0.8
  const ng = ctx.createGain()
  ng.gain.value = 0.9
  n.connect(nf).connect(ng).connect(g)
  lp.connect(g)
  g.connect(p).connect(master)
  return {
    set(vol, pan = 0, pitch = 1) {
      set(g.gain, muted ? 0 : vol, 0.25)
      set(p.pan, Math.max(-1, Math.min(1, pan)), 0.25)
      oscs.forEach((o, i) => set(o.frequency, [158, 163.5, 316][i] * pitch, 0.4))
    },
    stop() {
      set(g.gain, 0, 0.6)
      setTimeout(() => { oscs.forEach((o) => o.stop()); n.stop(); g.disconnect() }, 900)
    },
  }
}

export function keyClick() {
  if (!ctx || muted) return
  burst({ freq: 3500, q: 2, dur: 0.018, vol: 0.06 + Math.random() * 0.03, type: 'bandpass', pan: (Math.random() - 0.5) * 0.3 })
}

function lidSound(open) {
  burst({ freq: open ? 1400 : 900, q: 3, dur: 0.04, vol: 0.25 })
  burst({ freq: open ? 2200 : 700, q: 4, dur: 0.05, vol: 0.18, at: 0.06 })
}

function notify() {
  blip({ freq: 880, dur: 0.08, vol: 0.035 })
  blip({ freq: 1320, dur: 0.1, vol: 0.03, at: 0.07 })
}

// a message is waiting and the lid is shut: the Prismbook chimes (repeats every 25 s)
export function chime() {
  if (muted || !ctx) return
  blip({ freq: 1175, dur: 0.16, vol: 0.07 })
  blip({ freq: 1568, dur: 0.22, vol: 0.06, at: 0.13 })
  blip({ freq: 2349, dur: 0.3, vol: 0.035, at: 0.13 })
}
let chimeTimer = null

function paper() {
  burst({ freq: 3000, q: 0.4, dur: 0.18, vol: 0.05, type: 'highpass' })
}

let last = {}
function onState(s) {
  if (!ctx) return
  if (s.lid !== last.lid && last.lid !== undefined && !s.montage) lidSound(s.lid)
  if (s.messages.length > (last.msgCount ?? s.messages.length)) {
    const m = s.messages[s.messages.length - 1]
    if (m && !m.mine && s.lid) notify()
  }
  if (s.popup && !last.popup) paper()
  const waiting = (s.lidCue === 'msg' || s.lidCue === 'open') && !s.lid
  if (waiting && !last.waiting) {
    if (s.lidCue === 'msg') chime()
    clearInterval(chimeTimer)
    chimeTimer = setInterval(() => { const g = G(); if (g.lidCue === 'msg' && !g.lid && !muted) chime() }, 25000)
  }
  if (!waiting && last.waiting) clearInterval(chimeTimer)
  if (s.hasPrism && last.hasPrism === false) sfx('pickup')
  // the ending: the screen goes black, the fan keeps going for three seconds, then stops
  if (s.ending && !last.ending) {
    set(beds.wind.gain, 0, 0.1)
    setTimeout(() => G().set({ ending: 'fanoff' }), 3000)
  }
  last = { hasPrism: s.hasPrism, lid: s.lid, msgCount: s.messages.length, popup: s.popup, ending: s.ending, waiting }
}

// for music.js (the credits music shares the context and the master volume / mute)
export const audioOut = () => (ctx ? { ctx, master } : null)

export const isMuted = () => muted
export function toggleMute() {
  muted = !muted
  localStorage.setItem('lastcommit.mute', muted ? '1' : '0')
  if (ctx) set(master.gain, muted ? 0 : 0.9, 0.2)
  return muted
}

// start on the first gesture. Phones (user 12-07: no sound on the phone): iOS only lets audio start
// from touchend/click and suspends it in the background, and Web Audio follows the silent switch
// unless the page says it plays media (audioSession 'playback', or a silent <audio> element playing)
let silent = null
function silentWav() {
  const n = 800 // 0.1 s at 8 kHz, 8-bit mono, value 128 = silence
  const b = new DataView(new ArrayBuffer(44 + n))
  const str = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)))
  str(0, 'RIFF'); b.setUint32(4, 36 + n, true); str(8, 'WAVE'); str(12, 'fmt ')
  b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true)
  b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true)
  str(36, 'data'); b.setUint32(40, n, true)
  for (let i = 0; i < n; i++) b.setUint8(44 + i, 128)
  return new Blob([b], { type: 'audio/wav' })
}
function unlock() {
  initAudio()
  if (!ctx) return
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch {}
  if (ctx.state !== 'running') ctx.resume?.().catch(() => {})
  if (!silent && /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document) {
    // 0.1 s of silence, looped: keeps iOS in "media playback" so the ring/silent switch doesn't mute the game
    silent = new Audio(URL.createObjectURL(silentWav()))
    silent.loop = true
    silent.setAttribute('playsinline', '')
    silent.play().catch(() => { silent = null })
  }
}
for (const ev of ['pointerdown', 'keydown', 'touchstart', 'touchend', 'click']) window.addEventListener(ev, unlock, { capture: true, passive: true })
document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx && ctx.state !== 'running') ctx.resume?.().catch(() => {}) })
if (typeof window !== 'undefined') window.__audio = { sfx, bird, step, initAudio }
