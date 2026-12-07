// Credits music (Shuyang 12-07: "加一个背景音乐吧… 放字幕的时候加就好了"): only while the names
// roll at the end, nowhere else. Synthesised like the rest of the sound: a warm pad, a slow
// fingerpicked arpeggio and a few high notes, through a generated room reverb. No files.
import { audioOut } from './audio.js'
import { G } from './store.js'

const BPM = 66
const BEAT = 60 / BPM
// D major, a little open: Dmaj9 – Bm7(11) – Gmaj7(#11) – A6sus, two bars each
const CHORDS = [
  { bass: 38, pad: [62, 66, 69, 76], arp: [50, 57, 62, 66, 69, 64] },
  { bass: 35, pad: [62, 66, 69, 76], arp: [47, 54, 59, 62, 66, 64] },
  { bass: 31, pad: [62, 66, 71, 73], arp: [43, 50, 55, 59, 62, 66] },
  { bass: 33, pad: [61, 64, 66, 71], arp: [45, 52, 57, 59, 64, 62] },
]
const MELODY = [78, 76, 74, 73, 71, 69, 66] // high, falling, sparse
const hz = (m) => 440 * 2 ** ((m - 69) / 12)

let run = null

function reverb(ctx, sec = 3.2) {
  const c = ctx.createConvolver()
  const len = Math.floor(ctx.sampleRate * sec)
  const buf = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6
  }
  c.buffer = buf
  return c
}

function voice(ctx, out, { freq, t, dur, vol, type = 'triangle', attack = 0.006, cutoff = 2400, detune = 0, pan = 0 }) {
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.value = freq
  o.detune.value = detune
  const f = ctx.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.setValueAtTime(cutoff, t)
  f.frequency.exponentialRampToValueAtTime(Math.max(300, cutoff * 0.25), t + dur)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(vol, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null
  o.connect(f).connect(g)
  if (p) { p.pan.value = pan; g.connect(p).connect(out) } else g.connect(out)
  o.start(t)
  o.stop(t + dur + 0.05)
}

// a plucked string: bright triangle + a soft octave sine, quick decay
function pluck(ctx, out, m, t, vol, pan) {
  voice(ctx, out, { freq: hz(m), t, dur: 2.6, vol, cutoff: 2600, pan })
  voice(ctx, out, { freq: hz(m + 12), t, dur: 0.9, vol: vol * 0.25, type: 'sine', pan })
}

function pad(ctx, out, notes, t, dur) {
  for (const m of notes) for (const d of [-7, 6]) {
    voice(ctx, out, { freq: hz(m), t, dur: dur + 1.6, vol: 0.018, type: 'sawtooth', attack: 1.6, cutoff: 900, detune: d })
  }
}

export function startCreditsMusic() {
  const a = audioOut()
  if (!a || run) return
  const { ctx, master } = a
  const bus = ctx.createGain()
  bus.gain.value = 0.0001
  bus.gain.exponentialRampToValueAtTime(0.55, ctx.currentTime + 6) // fade in under the first names
  const wet = ctx.createGain()
  wet.gain.value = 0.45
  const rv = reverb(ctx)
  bus.connect(master)
  bus.connect(rv).connect(wet).connect(master)
  const duck = ctx.createGain() // dips a little while Dimitri's lines are on screen
  duck.connect(bus)
  globalThis.__lcMusicOn = true
  run = { ctx, bus, duck, next: ctx.currentTime + 0.3, bar: 0, timer: null }
  const sched = () => {
    const r = run
    if (!r) return
    r.duck.gain.setTargetAtTime(G().caption ? 0.6 : 1, ctx.currentTime, 0.4)
    while (r.next < ctx.currentTime + 1.5) {
      const ch = CHORDS[Math.floor(r.bar / 2) % CHORDS.length]
      const t = r.next
      const second = r.bar % 2 === 1
      if (!second) {
        pad(ctx, r.duck, ch.pad, t, BEAT * 8)
        voice(ctx, r.duck, { freq: hz(ch.bass), t, dur: BEAT * 7, vol: 0.09, type: 'sine', attack: 0.04, cutoff: 500 })
      }
      // eighth-note fingerpicking, a few notes left out so it breathes
      for (let i = 0; i < 8; i++) {
        if (i > 0 && Math.random() < 0.28) continue
        const m = ch.arp[(i + (second ? 2 : 0)) % ch.arp.length]
        const swing = i % 2 ? 0.035 : 0
        pluck(ctx, r.duck, m, t + i * BEAT / 2 + swing, i === 0 ? 0.075 : 0.05, i % 2 ? 0.25 : -0.2)
      }
      // now and then a high note, like someone humming along
      if (r.bar >= 4 && r.bar % 4 === 3 && Math.random() < 0.8) {
        const m = MELODY[(r.bar / 4 | 0) % MELODY.length]
        voice(ctx, r.duck, { freq: hz(m), t: t + BEAT * 2, dur: BEAT * 5, vol: 0.035, type: 'sine', attack: 0.25, cutoff: 3000 })
      }
      r.bar++
      r.next += BEAT * 4
    }
  }
  sched()
  run.timer = setInterval(sched, 250)
}

export function stopCreditsMusic(sec = 6) {
  const r = run
  globalThis.__lcMusicOn = false
  if (!r) return
  run = null
  const now = r.ctx.currentTime
  r.bus.gain.cancelScheduledValues(now)
  r.bus.gain.setValueAtTime(Math.max(0.0001, r.bus.gain.value), now)
  r.bus.gain.exponentialRampToValueAtTime(0.0001, now + sec)
  setTimeout(() => { clearInterval(r.timer); r.bus.disconnect() }, sec * 1000 + 3000)
}

if (typeof window !== 'undefined') window.__music = { startCreditsMusic, stopCreditsMusic }
