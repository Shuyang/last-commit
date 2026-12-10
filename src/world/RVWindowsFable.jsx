import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useGame } from '../game/store.js'
import { IS_TOUCH } from '../game/touch.js'
import { outdoorFogDensity } from '../Atmosphere.jsx'
import { ROOMS, RV } from './layout.js'
import { leafTex } from './OfficeLightFable.jsx'
import { RV_CUTAWAY } from './RVFable.jsx'

// The RV's windows look out on the real campus (user 12-09: "can a room see straight outside?").
// The room itself sits far off at x = 300, so while the player is in it a second camera stands
// where their eye would be inside the real trailer, turned the same way, and draws the campus
// into a render target; the panes show that picture where they are on screen. Because it is the
// true view from the eye, near things slide against far things as you move (the first version
// used a still cube map per pane: fine for the far view east, flat for the grass close by on the
// other two sides, which is what the user saw).
// Cost: one extra draw of the outdoors at reduced size per frame (every other frame on touch),
// and only while a pane is on screen; the trailer's own body is cut away for that draw.
// On top of the view: soft leaf shadows from the tree by the trailer, lying on the dusty glass.

const QS = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams()
const QS_NOLEAF = QS.has('noleaf')
const SCALE = IS_TOUCH ? 0.5 : 0.75
const EVERY = IS_TOUCH ? 2 : 1
const FLOOR_Y = 0.97 // the RV floor above the ground outside (RVFable: FLOOR + the body's floor)
const X = ROOMS.rv.w / 2
const Z = ROOMS.rv.d / 2

// room-local pane centre, size and facing (rotation about y). The panes sit almost on the wall,
// set back inside the frames that RoomsFable builds round them.
// (the door's own little window stays covered by the daily-loop sheet taped over it)
const PANES = [
  { id: 'west', p: [-X + 0.008, 1.5, -1.6], s: [1.2, 0.6], ry: Math.PI / 2 },
  { id: 'east', p: [X - 0.008, 1.5, 1.6], s: [1.0, 0.6], ry: -Math.PI / 2 },
  { id: 'rear', p: [0, 1.4, -Z + 0.008], s: [1.0, 0.5], ry: 0 },
]

// room space (world, at x = 300) -> the real trailer outside
const TO_OUT = new THREE.Matrix4()
  .makeTranslation(RV.x, FLOOR_Y, RV.z)
  .multiply(new THREE.Matrix4().makeRotationY(RV.rot))
  .multiply(new THREE.Matrix4().makeTranslation(-ROOMS.rv.x, 0, -ROOMS.rv.z))
const OUT_Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), RV.rot)

const paneMat = (U) =>
  new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: /* glsl */ `
      uniform mat4 uOutVP;
      varying vec4 vClip; varying vec2 vP;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vClip = uOutVP * w;
        vP = vec2(w.z + w.x * 0.37, w.y);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uView; uniform sampler2D uLeaf; uniform float uTime; uniform float uShade; uniform vec3 uDust;
      varying vec4 vClip; varying vec2 vP;
      void main() {
        vec2 uv = clamp(vClip.xy / vClip.w * 0.5 + 0.5, 0.001, 0.999);
        vec3 c = texture2D(uView, uv).rgb;
        // one bad pixel (inf or NaN from a hot highlight) would be smeared over the whole screen by the bloom
        if (any(isnan(c)) || any(isinf(c))) c = uDust * 0.5;
        c = clamp(c, 0.0, 8.0);
        // leaf shadows on the glass: two layers of big soft clusters swaying, cut to flat poster shapes
        vec2 sway = vec2(sin(uTime * 0.6 + vP.y * 2.0), cos(uTime * 0.47 + vP.x * 1.7)) * 0.01;
        float a = texture2D(uLeaf, vP * vec2(0.36, 0.42) + sway).r;
        float b = texture2D(uLeaf, vec2(vP.x * 0.23 + vP.y * 0.08, vP.y * 0.3 - vP.x * 0.05) + vec2(0.37, 0.61) + sway * 0.7).r;
        float m = min(a, b + 0.12);
        float lit = smoothstep(0.5, 0.58, m);
        float deep = smoothstep(0.26, 0.34, m);
        // a film of dust on the pane catches the sun where no leaf shades it; in the shade the
        // view goes a step cooler and darker, two flat tones like a screen print. Keep both
        // faint: a strong wash with dark shapes read as ink blots on the glass.
        vec3 shade = mix(vec3(1.0), vec3(0.8, 0.87, 0.85), uShade * (1.0 - lit)) * mix(vec3(1.0), vec3(0.86, 0.91, 0.9), uShade * (1.0 - deep));
        c = mix(c, uDust, 0.045 * uShade * lit) * shade;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })

// how strongly the leaf shadows show, by time of day (none after dark)
const SHADE = { morning: 1, day: 0.85, dusk: 1, sunset: 0.7, blue: 0.25, night: 0 }
const DUST = { morning: '#f2cfa0', day: '#efe2c4', dusk: '#f3b878', sunset: '#e89a84', blue: '#5a6a94', night: '#243049' }

export function RVWindows() {
  const group = useRef()
  const S = useRef({ frame: 0, follow: null, drawn: false }).current
  const R = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: IS_TOUCH ? 0 : 4, generateMipmaps: false })
    const U = {
      uView: { value: rt.texture }, uOutVP: { value: new THREE.Matrix4() }, uLeaf: { value: leafTex() },
      uTime: { value: 0 }, uShade: { value: 0 }, uDust: { value: new THREE.Color('#e8c9a0') },
    }
    return { rt, U, mat: paneMat(U), cam: new THREE.PerspectiveCamera(), frustum: new THREE.Frustum() }
  }, [])
  useEffect(() => () => { R.rt.dispose(); R.mat.dispose() }, [R])

  useFrame(({ gl, scene, camera }, dt) => {
    const st = useGame.getState()
    if (st.where !== 'rv') { S.drawn = false; return }
    const { U, rt, cam } = R
    const k = Math.min(1, (st.smoke || 0) / 4)
    const shade = QS_NOLEAF ? 0 : (SHADE[st.time] ?? 1) * (1 - k * 0.7)
    U.uTime.value += dt
    U.uShade.value += (shade - U.uShade.value) * Math.min(1, dt * 0.8)
    U.uDust.value.lerp(tmpC.set(DUST[st.time] || DUST.dusk), Math.min(1, dt * 0.8))

    // nothing to draw while no pane is on screen
    camera.updateMatrixWorld()
    R.frustum.setFromProjectionMatrix(tmpM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    if (!group.current.children.some((m) => R.frustum.intersectsObject(m))) { S.drawn = false; return }
    if (S.drawn && ++S.frame % EVERY) return
    S.drawn = true

    // the eye, carried out to the real trailer
    cam.projectionMatrix.copy(camera.projectionMatrix)
    cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    cam.position.copy(camera.position).applyMatrix4(TO_OUT)
    cam.quaternion.copy(OUT_Q).multiply(camera.quaternion)
    cam.updateMatrixWorld()
    // the panes look the picture up through this matrix, so a picture a frame old still sits right
    U.uOutVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(TO_OUT)

    gl.getDrawingBufferSize(tmp2)
    const w = Math.max(2, Math.round(tmp2.x * SCALE))
    const h = Math.max(2, Math.round(tmp2.y * SCALE))
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h)

    // what follows the player (sky dome, night veil, the sun and its shadow box) stands over the
    // trailer for this draw, and the fog is the outdoor one; all of it goes back afterwards
    if (!S.follow) {
      S.follow = []
      scene.traverse((o) => { if (o.name?.startsWith('lc-follow') || (o.isDirectionalLight && o.castShadow)) S.follow.push(o) })
    }
    const fog = scene.fog
    const density = fog?.density
    if (fog) fog.density = outdoorFogDensity(st.time, st.smoke || 0)
    const saved = S.follow.map((o) => [o, o.position.clone(), o.target?.position.clone()])
    for (const o of S.follow) {
      if (o.isDirectionalLight) {
        const off = tmpV.copy(o.position).sub(o.target.position)
        o.target.position.set(cam.position.x, 0, cam.position.z)
        o.position.copy(o.target.position).add(off)
        o.target.updateMatrixWorld()
      } else o.position.copy(cam.position)
      o.updateMatrixWorld()
    }
    group.current.visible = false
    RV_CUTAWAY.value = 1
    const target = gl.getRenderTarget()
    const xr = gl.xr.enabled
    gl.xr.enabled = false
    gl.setRenderTarget(rt)
    gl.clear()
    gl.render(scene, cam)
    gl.setRenderTarget(target)
    gl.xr.enabled = xr
    RV_CUTAWAY.value = 0
    group.current.visible = true
    for (const [o, p, tp] of saved) {
      o.position.copy(p)
      if (tp) { o.target.position.copy(tp); o.target.updateMatrixWorld() }
      o.updateMatrixWorld()
    }
    if (fog) fog.density = density
  })

  return (
    <group ref={group}>
      {PANES.map((w) => (
        <mesh key={w.id} position={w.p} rotation={[0, w.ry, 0]} material={R.mat}>
          <planeGeometry args={w.s} />
        </mesh>
      ))}
    </group>
  )
}
const tmpC = new THREE.Color()
const tmpV = new THREE.Vector3()
const tmp2 = new THREE.Vector2()
const tmpM = new THREE.Matrix4()
