import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import { StarSky } from './world/StarSky.jsx'
import { useGame } from './game/store.js'
import * as THREE from 'three'
import { PALETTE, SUN_DIR } from './palette.js'
import { mulberry32 } from './world/random.js'

const sunDir = new THREE.Vector3(...SUN_DIR).normalize()

// Painted gradient sky with a soft sun glow (unaffected by fog).
function SkyDome() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color(PALETTE.skyTop) },
          mid: { value: new THREE.Color(PALETTE.skyMid) },
          horizon: { value: new THREE.Color(PALETTE.horizon) },
          glow: { value: new THREE.Color(PALETTE.sunGlow) },
          sunDir: { value: sunDir },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            gl_Position = p.xyww;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 top, mid, horizon, glow, sunDir;
          varying vec3 vDir;
          void main() {
            float h = clamp(vDir.y, -0.1, 1.0);
            vec3 col = mix(horizon, mid, smoothstep(0.0, 0.18, h));
            col = mix(col, top, smoothstep(0.15, 0.75, h));
            float s = max(dot(normalize(vDir), sunDir), 0.0);
            col += glow * (pow(s, 6.0) * 0.35 + pow(s, 60.0) * 0.6);
            col = mix(col, vec3(1.0, 0.97, 0.88), smoothstep(0.9975, 0.999, s)); // sun disc
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  )
  const ref = useRef()
  useFrame(({ camera }) => ref.current && ref.current.position.copy(camera.position))
  return (
    <mesh ref={ref} name="lc-follow-sky" material={mat} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[300, 32, 16]} />
    </mesh>
  )
}

// Layered ridgelines far away, each layer a flatter, hazier colour.
function Hills() {
  const layers = useMemo(() => {
    return PALETTE.hills
      .map((color, i) => {
        const rnd = mulberry32(300 + i)
        const R = 290 - i * 35
        const seg = 200
        const pos = []
        const phase = rnd() * 10
        const golden = i === PALETTE.hills.length - 1
        // far ridges are tall and jagged; the near golden hills are low and rounded
        const amp = golden ? 9 : 16 + i * 6
        for (let k = 0; k <= seg; k++) {
          const a = (k / seg) * Math.PI * 2
          const n =
            Math.sin(a * 3 + phase) * 0.5 +
            Math.sin(a * 7 + phase * 2) * 0.3 +
            (golden ? 0 : Math.sin(a * 17 + phase * 3) * 0.12 + Math.sin(a * 41 + phase) * 0.05) +
            (golden ? Math.sin(a * 11 + phase) * 0.35 : 0)
          const y = (golden ? 2 : 6) + (n * 0.5 + 0.5) * amp
          const x = Math.cos(a) * R
          const z = Math.sin(a) * R
          pos.push(x, -2, z, x, y, z)
        }
        const idx = []
        for (let k = 0; k < seg; k++) {
          const a = k * 2
          idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
        }
        const g = new THREE.BufferGeometry()
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
        g.setIndex(idx)
        return { g, color, order: i }
      })
  }, [])
  return layers.map((l) => (
    <mesh key={l.order} geometry={l.g} renderOrder={l.order}>
      <meshBasicMaterial color={l.color} fog={false} side={THREE.DoubleSide} />
    </mesh>
  ))
}

const hazeCol = new THREE.Color(PALETTE.fog)
const hazed = (c, k) => new THREE.Color(c).lerp(hazeCol, k)

// Big tent-like canopy roofs on the horizon: newer campus buildings whose
// solar-scale roofs rise into soft peaks over clerestory gaps.
function Canopy({ x, z, w, d, rot, peaks, height, haze }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, d, 72, 36)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    const rnd = mulberry32(Math.round(x * 13 + z))
    const colors = []
    const base = new THREE.Color('#8a98ab')
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i)
      const pz = pos.getZ(i)
      let hgt = 0
      for (const [kx, kz, kr] of peaks) {
        const dd = Math.hypot(px - kx * w * 0.5, pz - kz * d * 0.5) / (kr * w * 0.5)
        if (dd < 1) hgt = Math.max(hgt, 0.5 + 0.5 * Math.cos(Math.PI * dd))
      }
      const edge = Math.min(w / 2 - Math.abs(px), d / 2 - Math.abs(pz))
      const skirt = THREE.MathUtils.smoothstep(edge, 0, 10)
      pos.setY(i, 3 + skirt * (4 + hgt * height))
    }
    // bake soft sun shading into vertex colours so the far roofs stay hazy
    g.computeVertexNormals()
    const nrm = g.attributes.normal
    const sun = new THREE.Vector3(...SUN_DIR).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), -rot)
    const n = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      n.fromBufferAttribute(nrm, i)
      const lit = 0.55 + 0.45 * Math.max(n.dot(sun), 0)
      const c = base.clone().multiplyScalar(lit).offsetHSL(0, 0, (rnd() - 0.5) * 0.05)
      c.lerp(hazeCol, haze)
      colors.push(c.r, c.g, c.b)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    return g
  }, [x, z, w, d, peaks, height, haze, rot])
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh geometry={geo}>
        <meshBasicMaterial vertexColors fog={false} side={THREE.DoubleSide} />
      </mesh>
      {/* dark glazed walls under the eaves */}
      <mesh position={[0, 2, 0]}>
        <boxGeometry args={[w - 4, 4, d - 4]} />
        <meshBasicMaterial color={hazed('#2c3a40', haze)} fog={false} />
      </mesh>
    </group>
  )
}

// White tensile tent of an outdoor amphitheatre, tucked against the hills.
function Amphitheatre({ x, z, haze }) {
  const white = hazed('#f3eee4', haze * 0.6).multiplyScalar(0.7)
  const shade = hazed('#c9c0b2', haze)
  const peaks = [[-26, 0, 20], [-13, -6, 25], [0, -8, 28], [13, -6, 25], [26, 0, 20]]
  return (
    <group position={[x, 0, z]} rotation={[0, Math.atan2(-x, -z), 0]}>
      {peaks.map(([px, pz, h], i) => (
        <group key={i} position={[px, 0, pz]}>
          <mesh position={[0, h / 2, 0]}>
            <coneGeometry args={[11, h, 10, 1, true]} />
            <meshLambertMaterial color={white} emissive={white} emissiveIntensity={0.55} fog={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, h + 2, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 4, 5]} />
            <meshBasicMaterial color={shade} fog={false} />
          </mesh>
        </group>
      ))}
      {/* grassy berm seating bowl in front */}
      <mesh position={[0, 0, 14]} scale={[40, 6, 14]}>
        <sphereGeometry args={[1, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial color={hazed('#b98f55', haze)} fog={false} />
      </mesh>
    </group>
  )
}

function DistantCampus() {
  return (
    <group>
      <Canopy x={150} z={-70} w={150} d={70} rot={0.35} height={13} haze={0.62}
        peaks={[[-0.7, 0, 0.32], [-0.25, 0.1, 0.35], [0.2, -0.05, 0.33], [0.65, 0.1, 0.3]]} />
      <Canopy x={160} z={45} w={120} d={65} rot={-0.4} height={12} haze={0.66}
        peaks={[[-0.6, 0, 0.38], [0, 0, 0.4], [0.6, 0, 0.36]]} />
      <Canopy x={-70} z={-150} w={130} d={60} rot={0.2} height={14} haze={0.64}
        peaks={[[-0.6, -0.1, 0.4], [-0.1, 0.1, 0.36], [0.45, 0, 0.4]]} />
      <Amphitheatre x={40} z={-170} haze={0.5} />
    </group>
  )
}

// Time of day and wildfire smoke. Each preset is a target the scene eases towards.
const PRESETS = {
  morning: { fog: '#eac39c', density: 0.012, sun: '#ffd2a0', sunI: 2.8, dir: [0.8, 0.32, 0.25], hemi: 1.5, sky: '#9cb8cc', veil: '#f6d2a8', veilA: 0.12 },
  day: { fog: '#dcc7a6', density: 0.010, sun: '#fff0d8', sunI: 3.3, dir: [0.25, 0.85, 0.45], hemi: 1.7, sky: '#a8c4d8', veil: '#d8e4ea', veilA: 0.1 },
  dusk: { fog: PALETTE.fog, density: 0.016, sun: PALETTE.sun, sunI: 3.2, dir: SUN_DIR, hemi: 1.45, sky: PALETTE.hemiSky, veil: '#000000', veilA: 0 },
  // the ending's slow sunset (ch6): gold (dusk) → pink → deep blue → night
  sunset: { fog: '#c99088', density: 0.015, sun: '#ff9478', sunI: 2.4, dir: [-0.9, 0.1, 0.15], hemi: 1.35, sky: '#b48aa6', veil: '#5a3a5a', veilA: 0.22 },
  blue: { fog: '#33426a', density: 0.015, sun: '#7c8fc4', sunI: 1.7, dir: [-0.6, 0.45, -0.2], hemi: 1.35, sky: '#41548a', veil: '#18213c', veilA: 0.6 },
  night: { fog: '#243049', density: 0.016, sun: '#93acdc', sunI: 2.1, dir: [-0.35, 0.7, -0.4], hemi: 1.5, sky: '#4a5d86', veil: '#121c30', veilA: 0.82 },
}
const SMOKE = { fog: new THREE.Color('#bf9a78'), veil: new THREE.Color('#b48a66'), sun: new THREE.Color('#ffb27a'), sky: new THREE.Color('#d8c2a8') }
const cur = {
  fog: new THREE.Color(PALETTE.fog), density: 0.016, sun: new THREE.Color(PALETTE.sun), sunI: 3.2,
  dir: sunDir.clone(), hemi: 1.45, sky: new THREE.Color(PALETTE.hemiSky), veil: new THREE.Color('#000'), veilA: 0,
}
// the sky as it is this frame (eased), for things that tint themselves by hand (OutsideWorldFable)
export const SKY_NOW = cur
const tmp = new THREE.Color()
const tmpV = new THREE.Vector3()
let first = true
let bootFrames = 0
let lastWhere = null

function target(time, smoke, where) {
  const p = PRESETS[time] || PRESETS.dusk
  const k = Math.min(1, smoke / 4)
  // Smoke: dusty amber haze, not a red filter. Near things keep their own colours,
  // far things fade into the haze. At night the haze stays mostly dark.
  const night = p.veilA > 0.5
  const kc = k * (night ? 0.3 : 0.7)
  const indoor = where && where !== 'outside'
  const fogC = new THREE.Color(p.fog).lerp(SMOKE.fog, kc)
  return {
    fog: fogC,
    // smoke leaks into the RV and the offices too (playtest: "smoke pours in" but the RV looked clean);
    // the sealed basement is the shelter, it stays clear
    density: indoor ? 0.004 + (where === 'basement' ? 0 : k * (where === 'rv' ? 0.12 : 0.05)) : p.density + k * 0.02, // EN retest 12-14c: the B23 lobby was a wall of fog
    sun: new THREE.Color(p.sun).lerp(SMOKE.sun, k * 0.55),
    sunI: p.sunI * (1 - k * 0.25),
    dir: new THREE.Vector3(...p.dir).normalize(),
    hemi: p.hemi * (1 - k * 0.08),
    sky: new THREE.Color(p.sky).lerp(SMOKE.sky, k * 0.45),
    // the veil is what hides everything past the fog's reach (hills, the far campus, the data center
    // and the drones: fog-less backdrops). In thick smoke it has to be as thick as the fog, or the far
    // backdrop shows while the nearby buildings are gone (user 12-14, 07/19); it takes the fog's colour
    veil: night ? new THREE.Color(p.veil) : new THREE.Color(p.veil).lerp(fogC, k ? 1 : 0),
    veilA: Math.max(p.veilA, Math.min(0.97, k * 0.5 + THREE.MathUtils.smoothstep(k, 0.25, 0.7) * 0.55)),
  }
}

// the fog density outdoors right now, whatever room the player is in (RVWindowsFable renders the
// campus into the RV's windows while the scene itself is on the thin indoor fog)
export const outdoorFogDensity = (time, smoke) => target(time, smoke, 'outside').density

// A transparent sphere around the camera that tints everything far away (sky, hills,
// distant campus): night darkness and smoke haze in one cheap layer.
function Veil({ mat }) {
  const ref = useRef()
  useFrame(({ camera }) => ref.current && ref.current.position.copy(camera.position))
  return (
    <mesh ref={ref} name="lc-follow-veil" material={mat} renderOrder={5} frustumCulled={false}>
      <sphereGeometry args={[120, 24, 12]} />
    </mesh>
  )
}

let lastMix = null
export function Atmosphere() {
  const sun = useRef()
  const hemi = useRef()
  const veilMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, fog: false }),
    [],
  )
  // keep the shadow camera following the player so shadows stay crisp nearby
  useFrame(({ camera, scene, gl }, dt) => {
    // the "loading" screen in index.html stays until every material in the world is compiled,
    // so nothing stalls on a black screen later (user 12-06: loading was black with no progress)
    if (bootFrames < 3 && ++bootFrames === 2) {
      window.__boot?.('编译着色器 / Compiling shaders', 80)
      const done = () => {
        window.__boot?.('完成 / Ready', 100)
        setTimeout(() => document.getElementById('boot-loading')?.remove(), 350)
      }
      ;(gl.compileAsync ? gl.compileAsync(scene, camera) : Promise.resolve(gl.compile(scene, camera))).then(done, done)
    }
    const st = useGame.getState()
    // skyMix { a, b, k, n }: a sky between two presets (ch6 montage: a little darker each cut);
    // a new n snaps to it at once (the cut is under black)
    let tg = target(st.time, st.smoke, st.where)
    if (st.skyMix) {
      const A = target(st.skyMix.a, st.smoke, st.where)
      const B = target(st.skyMix.b, st.smoke, st.where)
      const k = st.skyMix.k
      tg = {
        fog: A.fog.lerp(B.fog, k), density: A.density + (B.density - A.density) * k, sun: A.sun.lerp(B.sun, k), sunI: A.sunI + (B.sunI - A.sunI) * k,
        dir: A.dir.lerp(B.dir, k).normalize(), hemi: A.hemi + (B.hemi - A.hemi) * k, sky: A.sky.lerp(B.sky, k), veil: A.veil.lerp(B.veil, k), veilA: A.veilA + (B.veilA - A.veilA) * k,
      }
      if (st.skyMix.n !== lastMix) { lastMix = st.skyMix.n; first = true }
    }
    if (st.where !== lastWhere) { first = true; lastWhere = st.where }
    const k = first ? 1 : 1 - Math.exp(-dt * (st.timeEase || 0.8)) // timeEase: slower sky changes (ch6 sunset)
    first = false
    cur.fog.lerp(tg.fog, k)
    cur.density += (tg.density - cur.density) * k
    cur.sun.lerp(tg.sun, k)
    cur.sunI += (tg.sunI - cur.sunI) * k
    cur.dir.lerp(tg.dir, k).normalize()
    cur.hemi += (tg.hemi - cur.hemi) * k
    cur.sky.lerp(tg.sky, k)
    cur.veil.lerp(tg.veil, k)
    cur.veilA += (tg.veilA - cur.veilA) * k
    if (scene.fog) {
      scene.fog.color.copy(cur.fog)
      scene.fog.density = cur.density
    }
    if (scene.background?.isColor) scene.background.copy(cur.fog)
    sunDir.copy(cur.dir)
    veilMat.color.copy(cur.veil)
    veilMat.opacity = cur.veilA
    veilMat.visible = cur.veilA > 0.01
    if (hemi.current) {
      hemi.current.intensity = cur.hemi
      hemi.current.color.copy(cur.sky)
    }
    const l = sun.current
    if (!l) return
    l.color.copy(cur.sun)
    l.intensity = cur.sunI
    tmpV.copy(sunDir).multiplyScalar(100)
    l.position.set(camera.position.x + tmpV.x, Math.max(10, tmpV.y), camera.position.z + tmpV.z)
    l.target.position.set(camera.position.x, 0, camera.position.z)
    l.target.updateMatrixWorld()
  })
  return (
    <>
      <color attach="background" args={[PALETTE.horizon]} />
      <fogExp2 attach="fog" args={[PALETTE.fog, 0.016]} />
      <SkyDome />
      <Hills />
      <DistantCampus />
      <Veil mat={veilMat} />
      {/* poster-style starfield + faint Milky Way, drawn over the Veil (world/StarSky.jsx) */}
      <StarSky />
      <hemisphereLight ref={hemi} args={[PALETTE.hemiSky, PALETTE.hemiGround, 1.45]} />
      <directionalLight
        ref={sun}
        color={PALETTE.sun}
        intensity={3.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-50}
        shadow-camera-right={50}
        shadow-camera-top={50}
        shadow-camera-bottom={-50}
        shadow-camera-near={1}
        shadow-camera-far={250}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
      />
      {/* dust and pollen drifting in the light */}
      <Sparkles count={500} scale={[70, 10, 70]} position={[0, 4, 0]} size={2.5} speed={0.12} opacity={0.6} color="#ffe2b0" />
    </>
  )
}
