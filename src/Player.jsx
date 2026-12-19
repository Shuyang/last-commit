import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useKeyboardControls } from '@react-three/drei'
import * as THREE from 'three'
import { buildColliders, hitsCollider, ROOMS, WORLD_HALF } from './world/layout.js'
import { TREES } from './world/vegetation.js'
import { heightAt } from './world/terrain.js'
import { G, useGame } from './game/store.js'
import { movers, player } from './game/events.js'
import { isActive, isWanted, things } from './game/director.js'
import { sightBlocked } from './game/nav.js'
import { ROOM_COLLIDERS } from './world/Rooms.jsx'
import { step } from './game/audio.js'
import { IS_TOUCH, touch } from './game/touch.js'
import { B23_FLOORS, floorAt, inStair, stairBlocked, stairY } from './game/b23.js'

const euler = new THREE.Euler(0, 0, 0, 'YXZ')

const EYE = 1.7
const WALK = 3.2
const RUN = 6.0
const RADIUS = 0.35
// Jump (Space / the ⤒ button; playtester 12-08): outdoors only. While the feet are above
// HOP_CLEAR the player passes over colliders marked hop (railings, fences, benches, bins).
// Landing inside one pushes the player out to the nearest free side (unstick), so nobody
// ends up standing on a fence. Map bounds and story blockers always hold.
const JUMP_V = 4.4
const GRAVITY = 14
const HOP_CLEAR = 0.3
const jump = { y: 0, v: 0, held: false }
// Mouse look without the pointer lock (user 12-15: after closing the Prismbook the mouse stopped
// turning the view until Esc + click). The Esc that closes the lid can't take the lock back (browsers
// never count Esc as a gesture), so until the next key or click relocks it, plain mouse moves turn the view.
const free = { dx: 0, dy: 0 }
if (typeof document !== 'undefined' && !IS_TOUCH)
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement) return
    free.dx += e.movementX || 0
    free.dy += e.movementY || 0
  })

const up = new THREE.Vector3(0, 1, 0)
const fwd = new THREE.Vector3()
const right = new THREE.Vector3()
const move = new THREE.Vector3()
const toTarget = new THREE.Vector3()

// The RV roof is a small walkable box.
const ROOF = { minX: -46.0, maxX: -44.0, minZ: 22.3, maxZ: 29.7 }

function place(camera, x, y, z, yawDeg) {
  camera.position.set(x, y, z)
  const a = THREE.MathUtils.degToRad(yawDeg)
  camera.lookAt(x - Math.sin(a), y, z - Math.cos(a))
}

// First playthrough: after ~35 m of walking without ever running, say Shift runs; the line goes
// away the first time Shift is used (Shuyang 12-07)
const RUN_HINT = '按住 Shift 可以跑'
let walked = 0
let ranOnce = (() => { try { return localStorage.getItem('lastcommit.ran') === '1' } catch { return false } })()
function runHint(moving, run, d) {
  if (ranOnce) return
  if (moving && run) {
    ranOnce = true
    try { localStorage.setItem('lastcommit.ran', '1') } catch {}
    const h = G().hints
    if (h.includes(RUN_HINT)) G().set({ hints: h.filter((x) => x !== RUN_HINT) })
    return
  }
  if (!moving) return
  walked += d
  if (walked > 35 && G().where === 'outside' && !G().hints.includes(RUN_HINT)) {
    walked = -1e9 // once per session
    G().set({ hints: [...G().hints.slice(-4), RUN_HINT] })
  }
}

export function Player() {
  const { camera, scene } = useThree()
  globalThis.__lcScene = scene // debugging handle (tester clipping reports)
  const [, get] = useKeyboardControls()
  const colliders = useMemo(() => buildColliders(TREES), [])
  // small props (posts, railings, benches) block walking but never hide an E prompt
  const sightWalls = useMemo(() => colliders.filter((c) => !c.thin), [colliders])
  const bob = useRef(0)
  const focus = useRef(null)
  const shotRef = useRef(null)
  const faceRef = useRef(null)

  useEffect(() => {
    // Only on the first mount of this page. The component can mount again later
    // (hot reload of a changed source file, a Suspense boundary re-showing): then keep
    // the player where they were instead of throwing them back to the south gate.
    const last = window.__lcLastPos
    if (last) {
      camera.position.set(last.x, last.y, last.z)
      camera.quaternion.copy(last.q)
      return
    }
    // ?cam=x,z,yawDegrees places the camera somewhere else (handy for screenshots)
    const cam = new URLSearchParams(location.search).get('cam')
    const [x, z, yaw, y = EYE] = cam ? cam.split(',').map(Number) : [0, 53, 0]
    place(camera, x, y, z, yaw)
  }, [camera])

  const blocked = (x, z, where, air = jump.y > HOP_CLEAR) => {
    if (where === 'roof') return x < ROOF.minX || x > ROOF.maxX || z < ROOF.minZ || z > ROOF.maxZ
    if (where !== 'outside') {
      const r = ROOMS[where]
      if (!r) return false
      // B23's stair between the two floors: only its own width, whichever floor's colliders
      if (B23_FLOORS[where] && inStair(x, z)) return stairBlocked(x)
      // r.south: the room runs on that far past its south wall line (the B23 office's hall of cleared desks)
      // the RV's aisle between the bed and the galley is 0.7 m: a 0.35 m body never fit down it to the
      // head of the bed (user 12-15). A slimmer body in the van only
      const R = where === 'rv' ? 0.2 : RADIUS
      if (Math.abs(x - r.x) > r.w / 2 - R || z - r.z < -(r.d / 2 - R) || z - r.z > r.d / 2 + (r.south || 0) - R) return true
      return [...(ROOM_COLLIDERS[where] || []), ...((G().roomBlockers || {})[where] || [])].some(
        (c) => x > c.minX - R && x < c.maxX + R && z > c.minZ - R && z < c.maxZ + R,
      )
    }
    const extra = G().blockers || []
    return (
      Math.abs(x) > WORLD_HALF ||
      Math.abs(z) > WORLD_HALF + 6 ||
      colliders.some((c) => !(air && c.hop) && hitsCollider(c, x, z, RADIUS)) ||
      extra.some((c) => x > c.minX - RADIUS && x < c.maxX + RADIUS && z > c.minZ - RADIUS && z < c.maxZ + RADIUS) ||
      // moving things: only a step towards one is refused, so nobody is ever held inside it
      movers.some((m) => m.on && Math.hypot(x - m.x, z - m.z) < m.r + RADIUS && Math.hypot(x - m.x, z - m.z) < Math.hypot(player.x - m.x, player.z - m.z))
    )
  }

  const unstick = (p, where) => {
    if (!blocked(p.x, p.z, where)) return
    for (let r = 0.1; r < 6; r += 0.1) {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2
        const x = p.x + Math.cos(a) * r
        const z = p.z + Math.sin(a) * r
        if (!blocked(x, z, where)) {
          p.x = x
          p.z = z
          return
        }
      }
    }
  }

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const s = G()
    // story zoom (ch6: the screen looked small from the fountain rim, 25 m away)
    const fov = s.zoom && !s.shot ? s.zoom : 70
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov += (fov - camera.fov) * Math.min(1, dt * 1.5)
      camera.updateProjectionMatrix()
    }

    // story-driven teleports (doors, ladders, chapter starts)
    if (s.teleport) {
      const { pos, yaw = 0 } = s.teleport
      const y = (s.floorY || 0) + EYE
      if (pos.length === 3) place(camera, pos[0], pos[1], pos[2], yaw)
      else place(camera, pos[0], y + (G().where === 'outside' ? heightAt(pos[0], pos[1]) : 0), pos[1], yaw)
      s.set({ teleport: null })
      if (faceRef.current) faceRef.current.t = 1
      unstick(camera.position, G().where)
    }
    // E on an item: turn (and maybe step) to face it over ~0.45 s
    if (s.face && s.face !== faceRef.current?.face) {
      const { at, stand, glide, dur } = s.face
      const from = camera.position.clone()
      const to = stand ? new THREE.Vector3(stand[0], 0, stand[1]) : from.clone()
      if (stand) to.y = (s.floorY || 0) + EYE + (s.where === 'outside' ? heightAt(stand[0], stand[1]) : 0)
      const look = new THREE.Vector3(...at)
      const m = new THREE.Matrix4().lookAt(to, look, up)
      const q = new THREE.Quaternion().setFromRotationMatrix(m)
      // keep the head fairly level unless the thing is right below
      // glide: a long, slow camera move to a story view (ch6: to the best spot, Shuyang 12-06: no jump cut)
      faceRef.current = { face: s.face, from, to, move: !!stand && (glide || from.distanceTo(to) < 6), q0: camera.quaternion.clone(), q, t: 0, far: to.distanceTo(look) > 0.9, dur: dur || 0.45 }
    }
    if (faceRef.current && faceRef.current.t < 1) {
      const f = faceRef.current
      f.t = Math.min(1, f.t + dt / f.dur)
      const k = f.t * f.t * (3 - 2 * f.t)
      if (f.move) camera.position.lerpVectors(f.from, f.to, k)
      if (f.far) {
        // yaw and pitch separately: a quaternion slerp rolled the horizon on long glides
        if (!f.e0) {
          f.e0 = new THREE.Euler().setFromQuaternion(f.q0, 'YXZ')
          f.e1 = new THREE.Euler().setFromQuaternion(f.q, 'YXZ')
          let dy = f.e1.y - f.e0.y
          while (dy > Math.PI) dy -= 2 * Math.PI
          while (dy < -Math.PI) dy += 2 * Math.PI
          f.dy = dy
        }
        camera.rotation.order = 'YXZ'
        camera.rotation.set(f.e0.x + (f.e1.x - f.e0.x) * k, f.e0.y + f.dy * k, 0)
      }
    }
    // story look-at on something that moves (ch1 supply drone): the view eases onto it every frame
    // (Shuyang 12-09: make sure the player actually sees it); mouse look is overridden while it lasts
    if (s.track && !s.shot && !(faceRef.current && faceRef.current.t < 1)) {
      const [tx, ty, tz] = s.track.at()
      const dx = tx - camera.position.x
      const dy = ty - camera.position.y
      const dz = tz - camera.position.z
      const wantYaw = Math.atan2(-dx, -dz)
      const wantPitch = Math.max(-1.2, Math.min(1.2, Math.atan2(dy, Math.hypot(dx, dz))))
      camera.rotation.order = 'YXZ'
      const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ')
      let dYaw = wantYaw - e.y
      while (dYaw > Math.PI) dYaw -= 2 * Math.PI
      while (dYaw < -Math.PI) dYaw += 2 * Math.PI
      const k = 1 - Math.exp(-dt * (s.track.speed || 2.5))
      camera.rotation.set(e.x + (wantPitch - e.x) * k, e.y + dYaw * k, 0)
    }
    // montage camera: jump to the shot, then drift slowly
    if (s.shot) {
      const { pos, look, drift = [0, 0, 0], path } = s.shot
      if (shotRef.current !== s.shot) {
        shotRef.current = s.shot
        if (pos) camera.position.set(...pos) // no pos: start from where the camera is (no jump)
        shotRef.t = 0
        shotRef.from = camera.position.toArray()
      }
      if (path) {
        // keyed camera move [[t, x, y, z], ...], Catmull-Rom through the keys; key 0 = where the camera was
        shotRef.t += dt
        const K = [[0, ...shotRef.from], ...path]
        // keys may carry a look-at point too [t, x, y, z, lx, ly, lz] (key 0 borrows key 1's); filled in
        // before the spline picks its four keys (user 12-19: the look went NaN on the first leg, ~2 s of fog)
        const looks = K[K.length - 1].length >= 7
        if (looks && K[0].length < 7) K[0] = [...K[0], ...K[1].slice(4, 7)]
        const t = Math.min(shotRef.t, K[K.length - 1][0])
        let i = 0
        while (i < K.length - 2 && t > K[i + 1][0]) i++
        const k = (t - K[i][0]) / Math.max(1e-6, K[i + 1][0] - K[i][0])
        const P = (j) => K[Math.max(0, Math.min(K.length - 1, j))]
        const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]
        const cr = (n) => 0.5 * (2 * b[n] + (-a[n] + c[n]) * k + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * k * k + (-a[n] + 3 * b[n] - 3 * c[n] + d[n]) * k * k * k)
        camera.position.set(cr(1), cr(2), cr(3))
        if (looks) camera.lookAt(cr(4), cr(5), cr(6))
      } else {
        camera.position.x += drift[0] * dt
        camera.position.y += drift[1] * dt
        camera.position.z += drift[2] * dt
      }
      if (look) camera.lookAt(...look)
      return
    }
    shotRef.current = null

    const frozen = s.phase !== 'play' || !s.locked || s.lid || s.popup || s.frozen || s.sitting
    const { forward, backward, left, rightKey, run: runKey, jump: jumpKey } = get()
    const wantJump = jumpKey || touch.jump
    touch.jump = false
    if (wantJump && !jump.held && !frozen && jump.y === 0 && jump.v === 0 && s.where === 'outside' && !s.lying && !s.montage && !s.cinema) {
      jump.v = JUMP_V
      step(camera.position.x, camera.position.z, s.where, true)
    }
    jump.held = !!jumpKey
    if (s.where !== 'outside' || s.teleport) jump.y = jump.v = 0
    if (jump.y > 0 || jump.v > 0) {
      jump.v -= GRAVITY * dt
      jump.y += jump.v * dt
      if (jump.y <= 0) {
        jump.y = jump.v = 0
        unstick(camera.position, s.where) // came down on a bench or a fence: step off it
        step(camera.position.x, camera.position.z, s.where, true)
      }
    }
    if (!IS_TOUCH) {
      const lookFree = s.phase === 'play' && !s.locked && !s.paused && !s.lid && !s.popup && !s.frozen && !s.sitting &&
        !s.shot && !s.card && !s.pick && !s.cinema && !s.montage && !document.pointerLockElement
      if (lookFree && (free.dx || free.dy)) {
        euler.setFromQuaternion(camera.quaternion)
        euler.y -= free.dx * 0.002 // PointerLockControls' rate
        euler.x = Math.max(-1.22, Math.min(1.22, euler.x - free.dy * 0.002))
        euler.z = 0
        camera.quaternion.setFromEuler(euler)
      }
      free.dx = free.dy = 0
    }
    // touch: drag to look, the stick to walk (pushed to the rim = run)
    let run = runKey
    if (IS_TOUCH) {
      if (!frozen && (touch.dx || touch.dy)) {
        euler.setFromQuaternion(camera.quaternion)
        euler.y -= touch.dx * 0.0042
        euler.x = Math.max(-1.2, Math.min(1.2, euler.x - touch.dy * 0.0042))
        euler.z = 0
        camera.quaternion.setFromEuler(euler)
      }
      touch.dx = touch.dy = 0
      if (Math.hypot(touch.mx, touch.my) > 0.92) run = true
    }

    camera.getWorldDirection(fwd)
    fwd.y = 0
    fwd.normalize()
    right.crossVectors(fwd, up)

    move.set(0, 0, 0)
    if (!frozen) {
      move.addScaledVector(fwd, (forward ? 1 : 0) - (backward ? 1 : 0))
      move.addScaledVector(right, (rightKey ? 1 : 0) - (left ? 1 : 0))
      if (IS_TOUCH) {
        move.addScaledVector(fwd, touch.my)
        move.addScaledVector(right, touch.mx)
      }
    }
    const moving = move.lengthSq() > 0
    const speed = (run ? RUN : WALK) * (s.where === 'outside' ? 1 : 0.6)
    runHint(moving, run, speed * dt)
    if (moving) {
      move.normalize().multiplyScalar(speed * dt)
      const p = camera.position
      // never leave the player inside a collider (a bad teleport target, a
      // blocker that appeared on top of them): step out to the nearest free spot
      unstick(p, s.where)
      const bx = blocked(p.x + move.x, p.z, s.where)
      const bz = blocked(p.x, p.z + move.z, s.where)
      if (!bx) p.x += move.x
      if (!bz) p.z += move.z
      // head-on into something round (a post, a turnstile) only one axis is blocked and the
      // other barely moves: veer round it as well
      const want = Math.abs(move.x) + Math.abs(move.z)
      const got = (bx ? 0 : Math.abs(move.x)) + (bz ? 0 : Math.abs(move.z))
      if ((bx && bz) || ((bx || bz) && got < 0.35 * want)) {
        // head-on into a trunk or a corner: try veering left or right so the
        // player slides round it instead of sticking
        for (const a of [0.6, -0.6, 1.1, -1.1, 1.5, -1.5]) {
          const c = Math.cos(a)
          const sn = Math.sin(a)
          const vx = (move.x * c - move.z * sn) * 0.8
          const vz = (move.x * sn + move.z * c) * 0.8
          if (!blocked(p.x + vx, p.z + vz, s.where)) {
            p.x += vx
            p.z += vz
            break
          }
        }
      }
      const before = Math.sin(bob.current)
      bob.current += dt * (run ? 13 : 9)
      // a footstep each time the head bob bottoms out
      if (jump.y === 0 && before < 0 !== Math.sin(bob.current) < 0) step(p.x, p.z, s.where, run)
    }
    // B23: walking the stair moves the floor height, and past half way the player is on the other floor
    if (B23_FLOORS[s.where] && !s.teleport) {
      const p = camera.position
      const fy = inStair(p.x, p.z) ? stairY(p.z) : s.where === 'b23f1' ? ROOMS.b23f1.y : 0
      const w = inStair(p.x, p.z) ? floorAt(fy) : s.where
      if (Math.abs(fy - (s.floorY || 0)) > 0.002 || w !== s.where) G().set({ floorY: fy, where: w })
    }
    const bobY = moving ? Math.sin(bob.current) * 0.045 : 0
    const ground = s.where === 'outside' ? heightAt(camera.position.x, camera.position.z) : 0
    const eye = (s.floorY || 0) + ground + (s.lying ? 0.72 : s.sitting ? 1.05 : s.where === 'roof' ? 1.4 : EYE) // crouched a little on the RV roof
    if (jump.y > 0) camera.position.y = eye + jump.y // the arc as it is: a lerp would flatten it
    else camera.position.y = THREE.MathUtils.lerp(camera.position.y, eye + bobY, 0.25)

    const lp = (window.__lcLastPos ||= { q: new THREE.Quaternion() })
    lp.x = camera.position.x
    lp.y = camera.position.y
    lp.z = camera.position.z
    lp.q.copy(camera.quaternion)
    player.x = camera.position.x
    player.y = camera.position.y
    player.z = camera.position.z

    // Which interactable (if any) is the player close to and looking at?
    camera.getWorldDirection(fwd)
    player.yaw = THREE.MathUtils.radToDeg(Math.atan2(-fwd.x, -fwd.z))
    let best = null
    let bestScore = 0
    if (!s.popup && !s.lid) {
      const walls = s.where === 'outside' ? [...sightWalls, ...(s.blockers || [])] : s.where === 'roof' ? [] : [...(ROOM_COLLIDERS[s.where] || []), ...((s.roomBlockers || {})[s.where] || [])].filter((c) => !c.low)
      for (const t of things.values()) {
        if ((t.where || 'outside') !== s.where || !isActive(t)) continue
        toTarget.set(t.pos[0] - camera.position.x, t.pos[1] - camera.position.y, t.pos[2] - camera.position.z)
        const dist = toTarget.length()
        const reach = t.range > 4 ? t.range : 2.6 // one reach for everything; only far views (the plaza screen) differ
        if (dist > reach + 1.5) continue
        // no prompts through walls (the B23 printer behind the stairwell partition)
        // doors sit in their wall: the wall itself doesn't hide them (playtest: B23 door prompt only from 3 m back)
        // things flat on a wall (papers, plaques, screens) only from in front of them (Shuyang 12-07: the
        // on-call sheet on the side wall of the stairwell showed while walking past it). The front is
        // t.normal [x, z], or the direction to t.stand for things above the ground.
        const nrm = t.normal || (t.stand && t.pos[1] > 0.6 ? [t.stand[0] - t.pos[0], t.stand[1] - t.pos[2]] : null)
        if (nrm) {
          const vx = camera.position.x - t.pos[0]
          const vz = camera.position.z - t.pos[2]
          if ((vx * nrm[0] + vz * nrm[1]) / ((Math.hypot(vx, vz) || 1) * (Math.hypot(nrm[0], nrm[1]) || 1)) < 0) continue // never from behind; oblique is fine if the crosshair is on it
        }
        if (!t.door && sightBlocked(camera.position.x, camera.position.z, t.pos[0], t.pos[2], walls)) continue
        // Crosshair ray against the thing's (padded) box, like most first-person games (Shuyang 12-07:
        // "物品在屏幕的像素范围是不是在屏幕中心附近"). Size and facing come for free: a sheet seen edge-on
        // is a thin sliver that the crosshair hardly touches. Boxes: t.size [w, h, d] or by range
        // (small 0.35 m, medium 0.6 m, big 1 m); wall things are 8 cm thick along their normal.
        const w = isWanted(t.id) || t.easy
        const sz = t.size || (t.range <= 1.7 ? [0.35, 0.35, 0.35] : t.range <= 2.5 ? [0.6, 0.6, 0.6] : [1, 1.2, 1])
        const pad = 0.12 + (w ? 0.16 : 0) + (focus.current === t.id ? 0.1 : 0) // story targets easier; sticky (0.25 reached the next post over, zh run 12-15)
        let ax
        if (nrm) {
          const l = Math.hypot(nrm[0], nrm[1]) || 1
          const nx = nrm[0] / l
          const nz = nrm[1] / l
          ax = [[nx, 0, nz, 0.05], [-nz, 0, nx, sz[0] / 2 + pad], [0, 1, 0, sz[1] / 2 + pad]]
        } else if (t.yaw != null) {
          // a box turned about y (the fallen lamp post lies at an angle): its depth runs along the yaw
          const c = Math.cos(t.yaw)
          const sn = Math.sin(t.yaw)
          ax = [[c, 0, -sn, sz[0] / 2 + pad], [0, 1, 0, sz[1] / 2 + pad], [sn, 0, c, sz[2] / 2 + pad]]
        } else ax = [[1, 0, 0, sz[0] / 2 + pad], [0, 1, 0, sz[1] / 2 + pad], [0, 0, 1, sz[2] / 2 + pad]]
        const ox = camera.position.x - t.pos[0]
        const oy = camera.position.y - t.pos[1]
        const oz = camera.position.z - t.pos[2]
        let t0 = -Infinity
        let t1 = Infinity
        for (const [x, y, z, e] of ax) {
          const o = ox * x + oy * y + oz * z
          const dd = fwd.x * x + fwd.y * y + fwd.z * z
          if (Math.abs(dd) < 1e-6) {
            if (Math.abs(o) > e) { t0 = Infinity; break }
            continue
          }
          const a1 = (-e - o) / dd
          const a2 = (e - o) / dd
          t0 = Math.max(t0, Math.min(a1, a2))
          t1 = Math.min(t1, Math.max(a1, a2))
        }
        let hit = t1 >= Math.max(t0, 0) ? Math.max(t0, 0) : Infinity
        // is the crosshair on the thing itself, not just its padding? (zh run 12-15: on the pink card the
        // keyboard's padded box won; on the ivy beside the fuse hatch it still offered the fuse)
        let core = false
        if (hit < Infinity) {
          let c0 = -Infinity
          let c1 = Infinity
          for (const [x, y, z, e] of ax) {
            const ee = Math.max(0.04, e - pad)
            const o = ox * x + oy * y + oz * z
            const dd = fwd.x * x + fwd.y * y + fwd.z * z
            if (Math.abs(dd) < 1e-6) { if (Math.abs(o) > ee) { c0 = Infinity; break } continue }
            const a1 = (-ee - o) / dd
            const a2 = (ee - o) / dd
            c0 = Math.max(c0, Math.min(a1, a2))
            c1 = Math.min(c1, Math.max(a1, a2))
          }
          core = c1 >= Math.max(c0, 0)
        }
        // sky: looking up anywhere near it is the aim (EN tester 12-14: "Look up" took the crosshair off a box at eye height)
        if (t.sky && fwd.y > 0.42 && Math.hypot(t.pos[0] - camera.position.x, t.pos[2] - camera.position.z) < (t.range || 3)) hit = 0
        // easy: the right heading is enough up close (the roof ladder: "下去" only showed aimed at the rail top)
        if (hit === Infinity && t.easy && dist < 3) {
          const hx = t.pos[0] - camera.position.x
          const hz = t.pos[2] - camera.position.z
          if ((hx * fwd.x + hz * fwd.z) / ((Math.hypot(hx, hz) || 1) * (Math.hypot(fwd.x, fwd.z) || 1)) > 0.8) hit = dist
        }
        if (hit > reach) continue
        // among the boxes the crosshair is on, the one whose centre it is closest to wins (neighbours on a
        // shelf or a wall overlap a little), then the nearer one; what the story waits on wins ties
        const along = ox * -fwd.x + oy * -fwd.y + oz * -fwd.z
        const perp = Math.sqrt(Math.max(0, ox * ox + oy * oy + oz * oz - along * along))
        const score = 100 - perp / Math.max(0.15, Math.min(sz[0], sz[1]) / 2 + 0.12) - hit * 0.05 + (w ? 0.5 : 0) + (core ? 3 : 0)
        if (score > bestScore) {
          bestScore = score
          best = t.id
        }
      }
    }
    if (best !== focus.current) {
      focus.current = best
      useGame.setState({ focus: best })
    }
  })

  return null
}
