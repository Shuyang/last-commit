// Tiny event bus. The story awaits events; the world and UI emit them.
// Kept on globalThis so a hot reload of this module (dev server) doesn't split the
// story and the UI onto two different buses.
const listeners = (globalThis.__lcListeners ||= new Set())

export function emit(type, data) {
  for (const l of [...listeners]) l(type, data)
}

export function on(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

// Quitting to the title without a page reload (Shuyang 12-07: "为什么每次返回主界面都要重新
// loading"): the running story is cancelled by bumping run.gen. Every waitFor and sleep of the
// old run then rejects with ABORT, which unwinds the chapter scripts; startGame swallows it.
export const run = (globalThis.__lcRun ||= { gen: 0 })
export const ABORT = (globalThis.__lcAbort ||= Object.assign(new Error('run aborted'), { name: 'LcAbort' }))
if (typeof window !== 'undefined' && !globalThis.__lcAbortHook) {
  globalThis.__lcAbortHook = true
  window.addEventListener('unhandledrejection', (e) => { if (e.reason === ABORT) e.preventDefault() })
}
export function abortRun() {
  run.gen++
  emit('abort')
}

export function waitFor(type, pred = () => true) {
  const g = run.gen
  return new Promise((resolve, reject) => {
    if (g !== run.gen) return reject(ABORT)
    const off = on((t, d) => {
      if (t === 'abort') {
        off()
        reject(ABORT)
      } else if (t === type && pred(d)) {
        off()
        resolve(d)
      }
    })
  })
}

export function sleep(ms) {
  const g = run.gen
  return new Promise((resolve, reject) => setTimeout(() => (g === run.gen ? resolve() : reject(ABORT)), ms))
}

// Live player position, written by the Player every frame (not React state).
export const player = (globalThis.__lcPlayer ||= { x: 0, y: 1.7, z: 0, yaw: 0 })

// Things that move and must not be walked through (the groundskeeper outside the gate): circles
// { on, x, z, r } that their owners update every frame; the Player treats them as colliders.
export const movers = (globalThis.__lcMovers ||= [])
