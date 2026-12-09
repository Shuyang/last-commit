import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { ROOMS } from './layout.js'
import { useGame } from '../game/store.js'
import { mulberry32 } from './random.js'

// Daylight for the B23 2F office (room-local, sits inside <Shell>).
// The office is a room far from the campus, so the window can't show the real
// campus without drawing the world twice. Instead it shows a flat, screen-print
// view (sky, far trees, the big oak right outside) and most bays have their blinds
// down, glowing with the oak's leaf shadows. Sun comes through the open bays as
// shafts of light (fake volumes, additive) and lies on the carpet as striped,
// dappled patches. Everything follows the time of day and wildfire smoke.
// Cost: five draw calls, two small canvas textures, no extra lights or shadow maps.

const { w, d, h } = ROOMS.office
const X = w / 2
const Z = d / 2
const WIN = { y0: 1.0, y1: 2.6, z: -Z + 0.02 } // glass opening on the north wall
// eight bays between the mullions; drop = how far the blind is down (0 up .. 1 shut)
const BAYS = [-7, -5, -3, -1, 1, 3, 5, 7].map((x, i) => ({ x0: x - 0.95, x1: x + 0.95, drop: [1, 0.55, 0.92, 0.3, 1, 0.8, 0.42, 1][i] }))

// light per time of day: dir = where the sunlight travels (into the room is +z)
const LOOK = {
  // soft and even, like a real emptied office on a bright afternoon: the blinds glow, the
  // ceiling is warm, the light from outside only faintly shows as shafts (user 12-09: the
  // first version's hard shafts felt abrupt)
  morning: {
    dir: [0.55, -0.62, 1], sun: '#ffd9a8', ray: 0.07, patch: 0.3, room: '#ffdcae', roomI: 7, amb: '#ffe0b8', ambI: 0.9,
    skyTop: '#c4d6da', skyBot: '#f6e4c4', far: '#b4bfa6', near: '#6f806a', lit: '#fbeacc', shade: '#e2cfae', ceil: '#f4e4c6',
  },
  day: {
    dir: [0.18, -1.0, 1], sun: '#ffeccc', ray: 0.06, patch: 0.3, room: '#ffe4bc', roomI: 7.5, amb: '#ffe6c4', ambI: 1.0,
    skyTop: '#c6d8dc', skyBot: '#f2ead6', far: '#aebda4', near: '#69806a', lit: '#fcf0d8', shade: '#e4d6ba', ceil: '#f5e8cc',
  },
  dusk: {
    dir: [-0.55, -0.3, 1], sun: '#ffb06a', ray: 0.1, patch: 0.38, room: '#ffc690', roomI: 6.5, amb: '#ffc898', ambI: 0.85,
    skyTop: '#e2aa82', skyBot: '#ffd9a0', far: '#c39478', near: '#7a5a4e', lit: '#ffd8a0', shade: '#e8b888', ceil: '#f2cfa2',
  },
  night: {
    dir: [-0.2, -0.75, 1], sun: '#7a8cb8', ray: 0.03, patch: 0.08, room: '#ffd29c', roomI: 4.5, amb: '#c9a888', ambI: 0.35,
    skyTop: '#1a2238', skyBot: '#33405e', far: '#242f48', near: '#141a26', lit: '#323e56', shade: '#2c374e', ceil: '#2a3040',
  },
}
LOOK.sunset = LOOK.dusk
LOOK.blue = LOOK.night
const SMOKE = { sun: new THREE.Color('#ff9a5a'), sky: new THREE.Color('#c99a72'), far: new THREE.Color('#a98468') }
const COLS = ['sun', 'room', 'amb', 'skyTop', 'skyBot', 'far', 'near', 'lit', 'shade', 'ceil']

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

// the view: R = far treeline, G = the near oak (trunk, limbs, canopy), B = lawn
const viewTex = () =>
  canvas(1024, 128, (g, cw, ch) => {
    const r = mulberry32(7)
    g.fillStyle = '#000'
    g.fillRect(0, 0, cw, ch)
    g.globalCompositeOperation = 'lighter'
    // lawn strip at the bottom
    g.fillStyle = '#0000ff'
    g.fillRect(0, ch * 0.86, cw, ch)
    // far treeline: rounded crowns in a band
    g.fillStyle = '#ff0000'
    g.fillRect(0, ch * 0.62, cw, ch * 0.3)
    for (let x = 0; x < cw; x += 14 + r() * 18) {
      g.beginPath()
      g.ellipse(x, ch * 0.62, 14 + r() * 16, 10 + r() * 22, 0, 0, Math.PI * 2)
      g.fill()
    }
    // near oaks: trunks, limbs and big canopy masses, mostly in the upper half
    g.fillStyle = '#00ff00'
    g.strokeStyle = '#00ff00'
    for (const tx of [150, 470, 610, 880]) {
      g.beginPath()
      g.moveTo(tx - 9, ch)
      g.lineTo(tx - 5, ch * 0.3)
      g.lineTo(tx + 5, ch * 0.3)
      g.lineTo(tx + 11, ch)
      g.fill()
      g.lineWidth = 6
      for (let k = 0; k < 3; k++) {
        g.beginPath()
        g.moveTo(tx, ch * (0.7 - k * 0.12))
        g.lineTo(tx + (k % 2 ? 1 : -1) * (40 + r() * 50), ch * (0.25 - k * 0.05))
        g.stroke()
      }
      for (let k = 0; k < 40; k++) {
        const u = r() - 0.5
        g.beginPath()
        g.ellipse(tx + u * 260, ch * (0.02 + r() * 0.4 + Math.abs(u) * 0.25), 10 + r() * 22, 8 + r() * 14, r() * 0.6 - 0.3, 0, Math.PI * 2)
        g.fill()
      }
    }
  })

// ---------------------------------------------------------------- shaders
const common = /* glsl */ `
  uniform vec3 uDir; uniform vec3 uSun; uniform float uRay; uniform float uPatch; uniform float uTime;
  uniform sampler2D uLeaf;
  // leaf light at window-plane point (x along the wall, y up), swaying a little
  float leafAt(vec2 p) {
    vec2 sway = vec2(sin(uTime * 0.45 + p.y) * 0.012, cos(uTime * 0.37) * 0.01);
    // two samples at unrelated scales so the bays don't repeat each other
    float a = texture2D(uLeaf, p * vec2(0.42, 0.5) + sway).r;
    float b = texture2D(uLeaf, vec2(p.x * 0.23 + p.y * 0.07, p.y * 0.31 - p.x * 0.05) + vec2(0.37, 0.61) + sway * 0.7).r;
    return smoothstep(0.25, 0.65, min(a, b + 0.25));
  }
  // light let through at window point (x, y) for a bay with its blind down to 'drop'
  float through(vec2 p, float drop) {
    float v = (p.y - ${WIN.y0.toFixed(2)}) / ${(WIN.y1 - WIN.y0).toFixed(2)};
    float open = step(v, 1.0 - drop);
    float slats = (0.5 + 0.5 * smoothstep(0.3, 0.7, fract(p.y / 0.09))) * 0.35; // light between tilted slats
    return mix(slats, 1.0, open) * (0.6 + 0.4 * leafAt(p));
  }
  // where a ray from window point p ends after travelling t (0..1 of the way to the floor)
  vec3 project(vec2 p, float t) {
    float len = p.y / -uDir.y;
    return vec3(p.x, p.y, ${WIN.z.toFixed(3)}) + uDir * len * t;
  }
`

const rayMat = (leaf) =>
  new THREE.ShaderMaterial({
    uniforms: { uDir: { value: new THREE.Vector3() }, uSun: { value: new THREE.Color() }, uRay: { value: 0 }, uPatch: { value: 0 }, uTime: { value: 0 }, uLeaf: { value: leaf } },
    vertexShader: common + /* glsl */ `
      attribute vec2 aWin; attribute float aT; attribute float aDrop;
      varying vec2 vWin; varying float vT; varying float vDrop; varying vec3 vN; varying vec3 vView;
      void main() {
        vec3 p = project(aWin, aT);
        vWin = aWin; vT = aT; vDrop = aDrop;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vView = normalize(cameraPosition - wp.xyz);
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: common + /* glsl */ `
      varying vec2 vWin; varying float vT; varying float vDrop; varying vec3 vN; varying vec3 vView;
      void main() {
        float face = abs(dot(normalize(vN), vView)); // fade faces seen edge-on: soft sides
        float fall = (1.0 - vT) * (0.4 + 0.6 * smoothstep(0.0, 0.12, vT));
        float shimmer = 0.85 + 0.15 * sin(vWin.x * 3.1 + vT * 6.0 + uTime * 0.6);
        float a = through(vWin, vDrop) * fall * face * shimmer * uRay;
        gl_FragColor = vec4(uSun * a, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
  })

const patchMat = (leaf) =>
  new THREE.ShaderMaterial({
    uniforms: { uDir: { value: new THREE.Vector3() }, uSun: { value: new THREE.Color() }, uRay: { value: 0 }, uPatch: { value: 0 }, uTime: { value: 0 }, uLeaf: { value: leaf } },
    vertexShader: common + /* glsl */ `
      attribute vec2 aWin; attribute float aDrop;
      varying vec2 vWin; varying float vDrop;
      void main() {
        vec3 p = project(aWin, 1.0);
        p.y = 0.012;
        vWin = aWin; vDrop = aDrop;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: common + /* glsl */ `
      varying vec2 vWin; varying float vDrop;
      void main() {
        gl_FragColor = vec4(uSun * through(vWin, vDrop) * uPatch, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    polygonOffset: true, polygonOffsetFactor: -2,
  })

// blinds: backlit fabric with the oak's shadow and slat lines; bays of the view below them
const blindMat = (leaf) =>
  new THREE.ShaderMaterial({
    uniforms: { uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uTime: { value: 0 }, uLeaf: { value: leaf } },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uLit; uniform vec3 uShade; uniform float uTime; uniform sampler2D uLeaf;
      varying vec2 vP;
      void main() {
        vec2 sway = vec2(sin(uTime * 0.45 + vP.y) * 0.012, cos(uTime * 0.37) * 0.01);
        float a = texture2D(uLeaf, vP * vec2(0.42, 0.5) + sway).r;
        float b = texture2D(uLeaf, vec2(vP.x * 0.23 + vP.y * 0.07, vP.y * 0.31 - vP.x * 0.05) + vec2(0.37, 0.61) + sway * 0.7).r;
        float leaf = smoothstep(0.25, 0.65, min(a, b + 0.25));
        float slat = smoothstep(0.0, 0.12, fract(vP.y / 0.09)) * 0.12 + 0.88;
        gl_FragColor = vec4(mix(uShade, uLit, leaf) * slat, 1.0);
      }`,
    toneMapped: false, fog: false,
  })

const viewMat = (tex) =>
  new THREE.ShaderMaterial({
    uniforms: Object.fromEntries(['skyTop', 'skyBot', 'far', 'near', 'lawn'].map((k) => [k, { value: new THREE.Color() }]).concat([['uTex', { value: tex }]])),
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 skyTop; uniform vec3 skyBot; uniform vec3 far; uniform vec3 near; uniform vec3 lawn; uniform sampler2D uTex;
      varying vec2 vUv;
      void main() {
        vec4 m = texture2D(uTex, vUv);
        vec3 c = mix(skyBot, skyTop, smoothstep(0.2, 1.0, vUv.y));
        c = mix(c, lawn, step(0.5, m.b));
        c = mix(c, far, step(0.5, m.r));
        c = mix(c, near, step(0.5, m.g));
        gl_FragColor = vec4(c, 1.0);
      }`,
    toneMapped: false, fog: false,
  })

// ---------------------------------------------------------------- geometry
function rayGeometry(withSides) {
  const pos = []
  const win = []
  const t = []
  const drop = []
  const push = (x, y, tt, dr) => {
    pos.push(x, y, WIN.z)
    win.push(x, y)
    t.push(tt)
    drop.push(dr)
  }
  for (const b of BAYS) {
    const c = [[b.x0, WIN.y0], [b.x1, WIN.y0], [b.x1, WIN.y1], [b.x0, WIN.y1]]
    if (withSides) {
      // four sides of the shaft: each edge of the opening swept to the floor
      for (let i = 0; i < 4; i++) {
        const [ax, ay] = c[i]
        const [bx, by] = c[(i + 1) % 4]
        for (const [x, y, tt] of [[ax, ay, 0], [bx, by, 0], [bx, by, 1], [ax, ay, 0], [bx, by, 1], [ax, ay, 1]]) push(x, y, tt, b.drop)
      }
      // plus a middle sheet through the shaft so it reads from straight on
      const my = (WIN.y0 + WIN.y1) / 2
      for (const [x, y, tt] of [[b.x0, my, 0], [b.x1, my, 0], [b.x1, my, 1], [b.x0, my, 0], [b.x1, my, 1], [b.x0, my, 1]]) push(x, y, tt, b.drop)
    } else {
      // the opening itself, a quad subdivided along y so stripes and leaves follow the projection
      const n = 8
      for (let k = 0; k < n; k++) {
        const ya = WIN.y0 + ((WIN.y1 - WIN.y0) * k) / n
        const yb = WIN.y0 + ((WIN.y1 - WIN.y0) * (k + 1)) / n
        for (const [x, y] of [[b.x0, ya], [b.x1, ya], [b.x1, yb], [b.x0, ya], [b.x1, yb], [b.x0, yb]]) push(x, y, 1, b.drop)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aWin', new THREE.Float32BufferAttribute(win, 2))
  g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1))
  g.setAttribute('aDrop', new THREE.Float32BufferAttribute(drop, 1))
  g.computeVertexNormals() // flat normals of the window-plane triangles: fixed up in the shader below
  return g
}

// the shaft's real face normals depend on the light direction; recompute them when it moves
function shaftNormals(g, dir) {
  const win = g.attributes.aWin.array
  const t = g.attributes.aT.array
  const nrm = g.attributes.normal.array
  const P = (i) => {
    const len = win[i * 2 + 1] / -dir.y
    return new THREE.Vector3(win[i * 2] + dir.x * len * t[i], win[i * 2 + 1] + dir.y * len * t[i], WIN.z + dir.z * len * t[i])
  }
  for (let i = 0; i < t.length; i += 3) {
    const a = P(i)
    const n = P(i + 1).sub(a).cross(P(i + 2).sub(a)).normalize()
    for (let k = 0; k < 3; k++) nrm.set([n.x, n.y, n.z], (i + k) * 3)
  }
  g.attributes.normal.needsUpdate = true
}

function blindGeometry() {
  const parts = []
  for (const b of BAYS) {
    const hh = (WIN.y1 - WIN.y0) * b.drop
    if (hh < 0.01) continue
    const g = new THREE.PlaneGeometry(b.x1 - b.x0, hh)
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
const cur = { ambI: 0, dir: new THREE.Vector3(...LOOK.day.dir).normalize(), ray: 0, patch: 0, ceilA: 1, ...Object.fromEntries(COLS.map((k) => [k, new THREE.Color(LOOK.day[k])])) }
let snap = true

export function OfficeLight({ pointLight }) {
  const time = useGame((s) => s.time)
  const where = useGame((s) => s.where)
  const r = useMemo(() => {
    const leaf = leafTex()
    const rays = rayGeometry(true)
    return {
      rays, patches: rayGeometry(false), blinds: blindGeometry(), ceiling: ceilingGeometry(),
      rayM: rayMat(leaf), patchM: patchMat(leaf), blindM: blindMat(leaf), viewM: viewMat(viewTex()),
      ceilM: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, toneMapped: false }),
      lastDir: new THREE.Vector3(),
    }
  }, [])
  const ceilRef = useRef()
  const amb = useRef()

  useFrame((state, dt) => {
    const st = useGame.getState()
    const L = LOOK[st.time] || LOOK.dusk
    const smoke = Math.min(1, (st.smoke || 0) / 4)
    // ease like the sky does; snap when the player walks in
    const k = snap ? 1 : 1 - Math.exp(-dt * (st.timeEase || 0.8))
    snap = st.where !== 'office'
    cur.dir.lerp(new THREE.Vector3(...L.dir).normalize(), k).normalize()
    // smoke: the sun goes amber and the shafts thicken (dust in the air makes them visible)
    cur.ray += (L.ray * (1 + smoke * 1.4) - cur.ray) * k
    cur.patch += (L.patch * (1 - smoke * 0.45) - cur.patch) * k
    cur.ceilA += ((L === LOOK.night ? 0 : 1) - cur.ceilA) * k
    for (const c of COLS) cur[c].lerp(new THREE.Color(L[c]), k)
    const sun = cur.sun.clone().lerp(SMOKE.sun, smoke * 0.5)
    const t = state.clock.elapsedTime
    for (const m of [r.rayM, r.patchM]) {
      m.uniforms.uDir.value.copy(cur.dir)
      m.uniforms.uSun.value.copy(sun)
      m.uniforms.uRay.value = cur.ray
      m.uniforms.uPatch.value = cur.patch
      m.uniforms.uTime.value = t
    }
    if (r.lastDir.distanceToSquared(cur.dir) > 1e-6) {
      r.lastDir.copy(cur.dir)
      shaftNormals(r.rays, cur.dir)
    }
    r.blindM.uniforms.uTime.value = t
    r.blindM.uniforms.uLit.value.copy(cur.lit).lerp(SMOKE.sun, smoke * 0.35)
    r.blindM.uniforms.uShade.value.copy(cur.shade)
    const v = r.viewM.uniforms
    v.skyTop.value.copy(cur.skyTop).lerp(SMOKE.sky, smoke * 0.7)
    v.skyBot.value.copy(cur.skyBot).lerp(SMOKE.sky, smoke * 0.6)
    v.far.value.copy(cur.far).lerp(SMOKE.far, smoke * 0.6)
    v.near.value.copy(cur.near)
    v.lawn.value.copy(cur.far).multiplyScalar(0.85).lerp(cur.near, 0.3)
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
      <mesh position={[0, (WIN.y0 + WIN.y1) / 2, -Z + 0.01]} material={r.viewM}>
        <planeGeometry args={[w - 2, WIN.y1 - WIN.y0]} />
      </mesh>
      <mesh geometry={r.blinds} material={r.blindM} />
      {/* head rails for the blinds */}
      <mesh position={[0, WIN.y1 + 0.02, -Z + 0.14]}>
        <boxGeometry args={[w - 2, 0.05, 0.06]} />
        <meshStandardMaterial color="#efe6d0" roughness={0.9} />
      </mesh>
      <mesh ref={ceilRef} geometry={r.ceiling} material={r.ceilM} />
      <mesh geometry={r.patches} material={r.patchM} frustumCulled={false} renderOrder={2} />
      <mesh geometry={r.rays} material={r.rayM} frustumCulled={false} renderOrder={3} />
      {where === 'office' && lit && (
        <Sparkles count={50} scale={[14, 1.8, 5]} position={[0, 1.2, -3.2]} size={1.3} speed={0.06} opacity={0.3} color="#ffe2b0" />
      )}
    </group>
  )
}
