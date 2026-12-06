import { useFrame } from '@react-three/fiber'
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
    if (s.charging && (s.where === 'rv' || (s.where === 'basement' && s.flags.basementWired))) drain -= step * ff / 0.8
    else if (s.lid && s.prismOn && !s.batteryFrozen) drain += step * ff / 22
    if (Math.abs(drain) >= 1) {
      const d = Math.trunc(drain)
      drain -= d
      const b = Math.max(s.batteryFloor ?? 4, Math.min(100, s.battery - d))
      if (b !== s.battery) patch.battery = b
    }
    if (Object.keys(patch).length) s.set(patch)
    emit('tick')
  })
  return null
}
