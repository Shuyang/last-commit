import { useFrame } from '@react-three/fiber'
import { chargeWhere, plugged } from './store.js'
import { G } from './store.js'
import { emit, player } from './events.js'
import { APS, ROOMS } from '../world/layout.js'

// Ticks the game clock: Wi-Fi signal from where the player stands, battery drain and
// charge, and a 'tick' event ten times a second that the story awaits on.
let acc = 0
let drain = 0

export function signalAt(x, z, where) {
  const s = G()
  if (where && where !== 'outside' && where !== 'roof') {
    const r = ROOMS[where]
    if (where === 'basement') return s.flags.basementWired ? 4 : 0
    if (r) ;[x, z] = r.outside
  }
  let best = 0
  for (const ap of APS) {
    const st = s.aps[ap.id]
    if (!st || st === 'off') continue
    const range = st === 'yellow' ? ap.range * 0.55 : ap.range
    const d = Math.hypot(x - ap.x, z - ap.z)
    if (d > range) continue
    best = Math.max(best, Math.min(4, Math.ceil(4 * (1 - d / range) + 0.4)))
  }
  if (s.signalCap != null) best = Math.min(best, s.signalCap)
  return best
}

// Which AP the Prismbook is on: the one with the most bars (the nearer one on a tie).
export function apAt(x, z, where) {
  const s = G()
  if (where && where !== 'outside' && where !== 'roof') {
    const r = ROOMS[where]
    if (!r || where === 'basement') return null
    ;[x, z] = r.outside
  }
  let best = null
  let bars = 0
  let dist = Infinity
  for (const ap of APS) {
    const st = s.aps[ap.id]
    if (!st || st === 'off') continue
    const range = st === 'yellow' ? ap.range * 0.55 : ap.range
    const d = Math.hypot(x - ap.x, z - ap.z)
    if (d > range) continue
    const b = Math.min(4, Math.ceil(4 * (1 - d / range) + 0.4))
    if (b > bars || (b === bars && d < dist)) [best, bars, dist] = [ap.id, b, d]
  }
  return best
}

export function Systems() {
  useFrame((_, dt) => {
    acc += dt
    if (acc < 0.1) return
    const step = acc
    acc = 0
    const s = G()
    if (s.phase !== 'play') {
      emit('tick')
      return
    }
    const signal = signalAt(player.x, player.z, s.where)
    const patch = {}
    if (signal !== s.signal) patch.signal = signal
    // battery: drains while the lid is open, charges in the RV once the panel is fixed
    const ff = s.fastForward ? 6 : 1
    // Shuyang 12-06/07: charging a little slower (was 1%/0.8 s); drain clearly faster (12-07: still too slow), and a 2013
    // laptop loses charge in standby too (a day of walking used to end at 100%)
    // user 12-09: charging three times slower again (1%/3 s); ch1's first boot only needs 5%
    if (plugged(s)) drain -= step * ff / 3.0
    else if (s.prismOn && !s.batteryFrozen && !s.montage && !s.shot && !s.cinema && !s.frozen) drain += step * ff / (s.lid ? 6 : 24)
    if (Math.abs(drain) >= 1) {
      const d = Math.trunc(drain)
      drain -= d
      // user 12-09: it really runs flat. Never while it's open, though: a scene could be waiting on
      // the chat or the terminal, so it holds at 1% until it's closed, then dies in standby.
      // ch1 is the tutorial day and boots at 5%: it can't go flat there (it would die on the first walk)
      const low = s.chapter === 1 ? 3 : s.lid ? 1 : 0
      const b = d > 0 ? Math.max(Math.min(s.battery, low), s.battery - d) : Math.min(100, s.battery - d)
      if (b !== s.battery) {
        patch.battery = b
        // warnings on the way down
        if (s.chapter > 1) for (const w of [15, 5]) if (s.battery > w && b <= w) patch.toast = `电量 ${w}%：记得${chargeWhere(s)}`
        if (b <= 0 && s.prismOn && !s.flat) Object.assign(patch, { flat: true, toast: `Prismbook 没电了：${chargeWhere(s)}` })
      }
    }
    if (s.flat && (patch.battery ?? s.battery) >= 5) patch.flat = false
    if (Object.keys(patch).length) s.set(patch)
    if (patch.toast) setTimeout(() => G().toast === patch.toast && G().set({ toast: null }), 4500)
    emit('tick')
  })
  return null
}
