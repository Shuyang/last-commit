import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mulberry32 } from './random.js'
import { useGame } from '../game/store.js'
import { SKY_NOW } from '../Atmosphere.jsx'

// The night sky, painted like a park poster: flat round dots in a few sizes and three inks
// (cream, warm gold, pale teal), thicker along a faint Milky Way band, which is itself two flat
// tones with ragged edges. No photo glow, no bloom.
// Visibility follows the eased sky (SKY_NOW.veilA: blue hour = a few, full night = all of them).
// Wildfire smoke hides the faint ones first: smoke 1 ≈ only bright stars, 3+ ≈ almost none.
// Shuyang 12-11: "抬头看星星时天上没有很多星星" (ch5 5-12, the stairwell, first sky after the smoke).

const R = 280 // inside the camera's far plane (700), outside the night Veil sphere (120)
const COUNT = 5200
// Milky Way: a great circle from the north to the south horizon, leaning east (high over the ch5 stairwell
// look-up, and never over the data center in the west, where it read as a searchlight)
const BAND_N = new THREE.Vector3(-0.78, 0.5, -0.25).normalize()
// the always-lit data center on the west horizon (OutsideWorldFable DATACENTER): its glow washes out the low stars there
const DC_DIR = new THREE.Vector3(-226, 0, 18).normalize()
const INKS = ['#fff3dc', '#ffe2b0', '#d6eef0', '#fff3dc', '#fff3dc', '#ffcf94']

function makeStars() {
  const rnd = mulberry32(20461211)
  const pos = new Float32Array(COUNT * 3)
  const col = new Float32Array(COUNT * 3)
  const mag = new Float32Array(COUNT) // 0 = faintest .. 1 = brightest
  const tw = new Float32Array(COUNT)
  const v = new THREE.Vector3()
  const c = new THREE.Color()
  let i = 0
  while (i < COUNT) {
    // uniform on the sphere, upper part only (a little below the horizon for hills/gaps)
    const y = rnd() * 1.08 - 0.08
    const a = rnd() * Math.PI * 2
    const r = Math.sqrt(1 - y * y)
    v.set(Math.cos(a) * r, y, Math.sin(a) * r)
    // keep ~40% of the stars away from the band, all of them near it: the band reads as denser
    const band = Math.abs(v.dot(BAND_N))
    const inBand = Math.exp(-(band * band) / 0.012)
    if (rnd() > 0.38 + 0.62 * inBand) continue
    pos.set([v.x * R, v.y * R, v.z * R], i * 3)
    // many faint, few bright (a steep power law), slightly brighter on average in the band
    const m = Math.pow(rnd(), 3.2 - inBand * 0.6)
    mag[i] = m
    c.set(INKS[Math.floor(rnd() * INKS.length)])
    col.set([c.r, c.g, c.b], i * 3)
    tw[i] = rnd() < 0.12 ? rnd() * 6.28 + 1 : 0 // only a few twinkle, and only a little
    i++
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setAttribute('mag', new THREE.BufferAttribute(mag, 1))
  g.setAttribute('tw', new THREE.BufferAttribute(tw, 1))
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R + 1)
  return g
}

const starMat = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.NormalBlending,
    uniforms: { uA: { value: 0 }, uCut: { value: 0 }, uT: { value: 0 }, uPx: { value: 1 }, uTint: { value: new THREE.Color('#fff') }, uDc: { value: DC_DIR } },
    vertexShader: /* glsl */ `
      attribute float mag;
      attribute float tw;
      attribute vec3 color;
      uniform float uCut, uT, uPx;
      uniform vec3 uDc;
      varying vec3 vCol;
      varying float vA;
      void main() {
        vCol = color;
        vec3 d = normalize(position);
        // faint stars drown in the haze first; all of them thin out near the horizon
        float vis = smoothstep(uCut, uCut + 0.12, mag) * smoothstep(-0.02, 0.14, d.y);
        vis *= 1.0 - 0.8 * smoothstep(0.9, 0.99, dot(normalize(vec3(d.x, 0.0, d.z)), uDc)) * (1.0 - smoothstep(0.08, 0.4, d.y));
        float t = tw > 0.0 ? 0.82 + 0.18 * sin(uT * (1.3 + tw * 0.25) + tw * 7.0) : 1.0;
        vA = vis * t * (0.55 + 0.45 * mag);
        // poster dots: 1.4 px .. 5 px (×dpr), a few clear steps rather than a smooth range
        float s = mag > 0.82 ? 4.6 : mag > 0.55 ? 3.2 : mag > 0.25 ? 2.3 : 1.6;
        gl_PointSize = s * uPx;
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uA;
      uniform vec3 uTint;
      varying vec3 vCol;
      varying float vA;
      void main() {
        vec2 q = gl_PointCoord * 2.0 - 1.0;
        float r = length(q);
        float a = 1.0 - smoothstep(0.72, 1.0, r); // a flat disc with only a hair of AA
        if (a <= 0.0) discard;
        gl_FragColor = vec4(vCol * uTint, a * vA * uA);
        #include <colorspace_fragment>
      }`,
  })

const bandMat = () =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uA: { value: 0 }, uN: { value: BAND_N }, uInk: { value: new THREE.Color('#6f93a6') }, uDc: { value: DC_DIR } },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uA;
      uniform vec3 uN, uInk, uDc;
      varying vec3 vDir;
      // cheap value noise, for the ragged edge of the band
      float h(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float n3(vec3 p) {
        vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      void main() {
        vec3 d = normalize(vDir);
        // signed distance from the band's centre line, bent by low noise so it isn't a ruler-straight road
        float b = abs(dot(d, uN) + (n3(d * 1.7 + 4.0) - 0.5) * 0.09);
        float wob = n3(d * 2.3) * 0.6 + n3(d * 6.0) * 0.4;
        float w = 0.05 + 0.13 * wob;              // half-width swells and pinches along its length
        // two flat tones: a wide wash, and soft-edged clouds of a brighter core (no hard lanes)
        float outer = smoothstep(w, w * 0.8, b);
        float cl = n3(d * 5.0 + 3.0) * 0.6 + n3(d * 13.0) * 0.4;
        float core = smoothstep(w * 0.6, w * 0.3, b) * smoothstep(0.45, 0.6, cl);
        float tone = outer * 0.55 + core * 0.45;
        float hor = smoothstep(0.02, 0.3, d.y);
        // not right over the data center, where it would read as a searchlight from it
        hor *= 1.0 - smoothstep(0.75, 0.95, dot(normalize(vec3(d.x, 0.0, d.z)), uDc)) * (1.0 - smoothstep(0.3, 0.75, d.y));
        gl_FragColor = vec4(uInk * max(tone, 0.0) * hor * uA, 1.0);
        #include <colorspace_fragment>
      }`,
  })

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function StarSky() {
  const geo = useMemo(makeStars, [])
  const sMat = useMemo(starMat, [])
  const bMat = useMemo(bandMat, [])
  const group = useRef()
  const smoke = useRef(0)
  useFrame(({ camera, gl, clock }, dt) => {
    const g = group.current
    if (!g) return
    g.position.copy(camera.position)
    const st = useGame.getState()
    // ease the smoke too (the store value jumps between chapter beats)
    smoke.current += ((st.smoke || 0) - smoke.current) * (1 - Math.exp(-dt * 0.8))
    const s = smoke.current
    // night: blue hour (veilA 0.6) shows the first bright ones, full night (0.82) all of them
    const night = smooth(0.52, 0.8, SKY_NOW.veilA)
    const a = night * (1 - smooth(2.2, 3.6, s))
    g.visible = a > 0.01
    if (!g.visible) return
    sMat.uniforms.uA.value = a
    // which magnitudes still show: clear night = all; blue hour / smoke = only the bright end
    sMat.uniforms.uCut.value = Math.max(-0.1, (1 - night) * 0.75 + Math.min(1, s / 2.4) * 0.72 - 0.1)
    sMat.uniforms.uT.value = clock.elapsedTime
    sMat.uniforms.uPx.value = gl.getPixelRatio()
    // through smoke what's left looks amber
    sMat.uniforms.uTint.value.setRGB(1, 1 - Math.min(1, s / 3) * 0.2, 1 - Math.min(1, s / 3) * 0.45)
    bMat.uniforms.uA.value = night * night * (1 - smooth(0.3, 1.2, s)) * 0.17
  })
  return (
    <group ref={group} name="lc-follow-stars">
      <mesh material={bMat} renderOrder={6} frustumCulled={false}>
        <sphereGeometry args={[R + 8, 48, 24]} />
      </mesh>
      <points geometry={geo} material={sMat} renderOrder={7} frustumCulled={false} />
    </group>
  )
}
