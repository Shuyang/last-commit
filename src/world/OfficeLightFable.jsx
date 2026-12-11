import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { FLOOR_H, ROOMS } from './layout.js'
import { useGame } from '../game/store.js'
import { mulberry32 } from './random.js'
import { OFFICE_CUT, OutsideView } from './OutsideViewFable.jsx'
import { BRIDGE_DOOR, BridgeDoor } from './BridgeDoorFable.jsx'

// Daylight for the B23 2F office (room-local, sits inside <Shell>).
// The window band looks out of the real building's south face over Geek Square (user 12-10: by the
// way the stairs run the windows are the south ones; ch3 says so too). OutsideViewFable draws the
// campus from where the eye would be on B23's second floor, east of the entrance atrium: the room
// is turned half round there, so room -z (the window wall) is the real south and room +x the real
// west. Some bays have a white roller shade pulled all or part of the way down (user 12-09): fully
// on the two bays next to the entrance atrium, whose red side wall stands right outside them.
// Where the red footbridge to B22 lands on the wall (real x 15, room x -5) the bay is a glass door
// (user 12-11: "from inside it isn't a door"): BridgeDoorFable.jsx, chained shut; through it you
// look along the bridge deck.
// There are no fake sun shafts or bright shapes on the carpet (they read as white geometry, user
// 12-09). What follows the time of day and the smoke is the colour of the shades, the ceiling and
// the room's fill light.

const { w, d, h } = ROOMS.office
const X = w / 2
const Z = d / 2
const WIN = { y0: 1.0, y1: 2.6, z: -Z + 0.02 } // glass opening on the north wall
// eight bays between the mullions; drop = how far the shade is down (0 up .. 1 shut)
const BAYS = [-7, -5, -3, -1, 1, 3, 5, 7].map((x, i) => ({ x0: x - 0.95, x1: x + 0.95, drop: [0.42, 0, 0, 0, 0.58, 0, 1, 1][i] }))
// where the room stands in the real B23: second floor, east half, its window wall on the south face.
// Bays from room x -7 to 7 are at real x 17, 15 (the footbridge), 13, 11, 9, 7, 5, 3 (the atrium).
const B23 = { x: 0, z: -42, d: 14 }
const AT = [B23.x + 10, FLOOR_H, B23.z + B23.d / 2 - Z]
// the bay at room x -5 is the glass door to the B22 footbridge: its glass goes down to the floor
const PANES = [
  { id: 'north', p: [0, (WIN.y0 + WIN.y1) / 2, -Z + 0.01], s: [w - 2, WIN.y1 - WIN.y0], ry: 0 },
  { id: 'door', p: [BRIDGE_DOOR.x, WIN.y0 / 2, -Z + 0.01], s: [1.9, WIN.y0], ry: 0 },
]

// light per time of day: room/amb = the fill light, lit/shade = the shades (top/bottom), ceil = the tiles
const LOOK = {
  morning: { room: '#ffdcae', roomI: 7, amb: '#ffe0b8', ambI: 0.9, lit: '#f6ecd8', shade: '#e6d8bc', ceil: '#f4e4c6' },
  day: { room: '#ffe4bc', roomI: 7.5, amb: '#ffe6c4', ambI: 1.0, lit: '#f8f1e0', shade: '#e8dcc4', ceil: '#f5e8cc' },
  dusk: { room: '#ffc690', roomI: 6.5, amb: '#ffc898', ambI: 0.85, lit: '#f6d8b0', shade: '#e2bc92', ceil: '#f2cfa2' },
  night: { room: '#ffd29c', roomI: 4.5, amb: '#c9a888', ambI: 0.35, lit: '#343a4c', shade: '#2a2f3e', ceil: '#2a3040' },
}
LOOK.sunset = LOOK.dusk
LOOK.blue = LOOK.night
const SMOKE = { sun: new THREE.Color('#ff9a5a') }
const COLS = ['room', 'amb', 'lit', 'shade', 'ceil']

// ---------------------------------------------------------------- textures
function canvas(cw, ch, draw) {
  const c = document.createElement('canvas')
  c.width = cw
  c.height = ch
  draw(c.getContext('2d'), cw, ch)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

// leaf shadow: white = light, dark blobs = leaf clusters (soft; the shader cuts them to flat shapes)
export const leafTex = () =>
  canvas(256, 256, (g, cw, ch) => {
    const r = mulberry32(23)
    g.fillStyle = '#fff'
    g.fillRect(0, 0, cw, ch)
    const blob = (x, y, s) => {
      for (const ox of [-cw, 0, cw]) for (const oy of [-ch, 0, ch]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, s)
        gr.addColorStop(0, 'rgba(0,0,0,0.9)')
        gr.addColorStop(1, 'rgba(0,0,0,0)')
        g.fillStyle = gr
        g.beginPath()
        g.arc(x + ox, y + oy, s, 0, Math.PI * 2)
        g.fill()
      }
    }
    // clusters of leaves along a few branches
    for (let b = 0; b < 16; b++) {
      let x = r() * cw
      let y = r() * ch
      const a = r() * Math.PI * 2
      for (let i = 0; i < 10; i++) {
        // a twig of small leaves either side of the branch
        blob(x, y, 5 + r() * 7)
        blob(x + Math.sin(a) * 9, y - Math.cos(a) * 9, 3 + r() * 5)
        x += Math.cos(a + (r() - 0.5) * 0.8) * 9
        y += Math.sin(a + (r() - 0.5) * 0.8) * 9
      }
    }
  })

// ---------------------------------------------------------------- shades
// White roller shades: plain backlit cloth, a touch brighter where the daylight is behind it
// (the upper part), with the faint shadow of the window's transom bar. No pattern on it.
const shadeMat = () =>
  new THREE.ShaderMaterial({
    uniforms: { uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() } },
    vertexShader: /* glsl */ `
      varying vec2 vP; varying vec2 vUv;
      void main() { vP = position.xy; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uLit; uniform vec3 uShade;
      varying vec2 vP; varying vec2 vUv;
      void main() {
        float v = smoothstep(${WIN.y0.toFixed(2)}, ${WIN.y1.toFixed(2)}, vP.y);
        vec3 c = mix(uShade, uLit, 0.35 + 0.65 * v);
        c *= 1.0 - 0.07 * (1.0 - smoothstep(0.0, 0.035, abs(vP.y - 2.02))); // the transom outside, as a soft shadow
        c *= 1.0 - 0.05 * (1.0 - smoothstep(0.0, 0.05, min(vUv.x, 1.0 - vUv.x))); // cloth curling a little at the edges
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    fog: false,
  })

function shadeGeometry() {
  const parts = []
  for (const b of BAYS) {
    const hh = (WIN.y1 - WIN.y0) * b.drop
    if (hh < 0.01) continue
    const g = new THREE.PlaneGeometry(b.x1 - b.x0 - 0.04, hh)
    g.translate((b.x0 + b.x1) / 2, WIN.y1 - hh / 2, -Z + 0.13)
    parts.push(g)
  }
  return mergeGeoms(parts)
}

function ceilingGeometry() {
  // the tiles of the dropped ceiling, brighter near the windows (light bouncing up off the sills)
  const parts = []
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 6; j++) {
      if (i === 5 && j === 5) continue // the fallen tile
      const g = new THREE.PlaneGeometry(1.94, 1.94)
      g.rotateX(Math.PI / 2)
      g.translate(-X + 1 + i * 2, h - 0.032, -Z + 1 + j * 2)
      parts.push(g)
    }
  const g = mergeGeoms(parts)
  const p = g.attributes.position
  const col = new Float32Array(p.count * 3)
  for (let k = 0; k < p.count; k++) {
    const z = p.getZ(k)
    const x = p.getX(k)
    const v = 0.84 + 0.16 * Math.pow(1 - (z + Z) / d, 1.4) - Math.max(0, Math.abs(x) - 6) * 0.015
    col.set([v, v, v * 0.98], k * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return g
}

function mergeGeoms(list) {
  // tiny merge for plain planes (position, normal, uv), avoids pulling in BufferGeometryUtils twice
  const g = new THREE.BufferGeometry()
  const pos = []
  const nrm = []
  const uv = []
  for (const p of list) {
    const q = p.index ? p.toNonIndexed() : p
    pos.push(...q.attributes.position.array)
    nrm.push(...q.attributes.normal.array)
    uv.push(...q.attributes.uv.array)
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  return g
}

// ---------------------------------------------------------------- the rig
const cur = { ambI: 0, ceilA: 1, ...Object.fromEntries(COLS.map((k) => [k, new THREE.Color(LOOK.day[k])])) }
let snap = true
const tmp = new THREE.Color()

export function OfficeLight({ pointLight }) {
  const time = useGame((s) => s.time)
  const where = useGame((s) => s.where)
  const r = useMemo(() => ({
    shades: shadeGeometry(), ceiling: ceilingGeometry(), shadeM: shadeMat(),
    ceilM: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, toneMapped: false }),
  }), [])
  const ceilRef = useRef()
  const amb = useRef()

  useFrame((state, dt) => {
    const st = useGame.getState()
    const L = LOOK[st.time] || LOOK.dusk
    const smoke = Math.min(1, (st.smoke || 0) / 4)
    // ease like the sky does; snap when the player walks in
    const k = snap ? 1 : 1 - Math.exp(-dt * (st.timeEase || 0.8))
    snap = st.where !== 'office'
    cur.ceilA += ((L === LOOK.night ? 0 : 1) - cur.ceilA) * k
    for (const c of COLS) cur[c].lerp(tmp.set(L[c]), k)
    r.shadeM.uniforms.uLit.value.copy(cur.lit).lerp(SMOKE.sun, smoke * 0.3)
    r.shadeM.uniforms.uShade.value.copy(cur.shade).lerp(SMOKE.sun, smoke * 0.2)
    r.ceilM.color.copy(cur.ceil)
    r.ceilM.opacity = cur.ceilA
    if (ceilRef.current) ceilRef.current.visible = cur.ceilA > 0.02
    // the room light: warm daylight bounce by day, low orange at dusk, the old ceiling panels at night
    // a warm, even fill for the whole room (kept at 0 elsewhere so the light count never changes)
    if (amb.current) {
      amb.current.color.copy(cur.amb)
      amb.current.intensity = st.where === 'office' ? (cur.ambI = cur.ambI + ((L.ambI ?? 0) - cur.ambI) * k) : 0
    }
    const pl = pointLight?.current
    if (pl) {
      pl.color.copy(cur.room)
      pl.intensity += (L.roomI - pl.intensity) * k
    }
  })

  const lit = time !== 'night' && time !== 'blue'
  return (
    <group>
      <ambientLight ref={amb} intensity={0} />
      <OutsideView where="office" at={AT} rotY={Math.PI} panes={PANES} leaf={0} film={0.06} cut={OFFICE_CUT} />
      <BridgeDoor />
      <mesh geometry={r.shades} material={r.shadeM} />
      {/* each shade's roller cassette, weighted hem bar and bead chain */}
      {BAYS.filter((b) => b.drop > 0.01).map((b) => {
        const cx = (b.x0 + b.x1) / 2
        const bottom = WIN.y1 - (WIN.y1 - WIN.y0) * b.drop
        return (
          <group key={cx}>
            <mesh position={[cx, WIN.y1 + 0.03, -Z + 0.13]}>
              <boxGeometry args={[b.x1 - b.x0, 0.075, 0.08]} />
              <meshStandardMaterial color="#e9e2d0" roughness={0.85} />
            </mesh>
            <mesh position={[cx, bottom + 0.012, -Z + 0.135]}>
              <boxGeometry args={[b.x1 - b.x0 - 0.03, 0.028, 0.018]} />
              <meshStandardMaterial color="#cfc6b0" roughness={0.8} />
            </mesh>
            <mesh position={[b.x1 - 0.03, WIN.y1 - 0.5, -Z + 0.15]}>
              <boxGeometry args={[0.006, 1.0, 0.006]} />
              <meshStandardMaterial color="#bdb5a2" roughness={0.8} />
            </mesh>
          </group>
        )
      })}
      <mesh ref={ceilRef} geometry={r.ceiling} material={r.ceilM} />
      {where === 'office' && lit && (
        <Sparkles count={30} scale={[14, 1.8, 5]} position={[0, 1.2, -3.2]} size={1.1} speed={0.05} opacity={0.2} color="#ffe2b0" />
      )}
    </group>
  )
}
