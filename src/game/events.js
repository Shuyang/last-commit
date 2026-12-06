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

export function waitFor(type, pred = () => true) {
  return new Promise((resolve) => {
    const off = on((t, d) => {
      if (t === type && pred(d)) {
        off()
        resolve(d)
      }
    })
  })
}

// Live player position, written by the Player every frame (not React state).
export const player = (globalThis.__lcPlayer ||= { x: 0, y: 1.7, z: 0, yaw: 0 })
