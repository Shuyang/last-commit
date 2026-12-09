import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useGame } from '../game/store.js'
import { IS_TOUCH } from '../game/touch.js'
import { outdoorFogDensity } from '../Atmosphere.jsx'
import { ROOMS, RV } from './layout.js'
import { leafTex } from './OfficeLightFable.jsx'

// The RV's windows look out on the real campus (user 12-09: "can a room see straight outside?").
// The room itself sits far off at x = 300, so each pane gets a small cube map rendered from just
// outside the trailer where that window would be; the pane's shader looks the map up along the
// ray from the eye through the glass, so the view shifts as you walk past. The maps are redrawn
// one cube face at a time, a face every REFRESH seconds (drones, sky and smoke keep moving), so
// the cost is a few small renders a second, never a second full frame. On walking in, the face
// straight out of each pane is drawn at once and the rest follow a frame apart.
// On top of the view: leaf shadows from the tree by the trailer, lying on the dusty glass.

const QS_NOLEAF = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('noleaf')
const SIZE = IS_TOUCH ? 384 : 768
const REFRESH = IS_TOUCH ? 0.4 : 0.15
const FLOOR_Y = 0.97 // the RV floor above the ground outside (RVFable: FLOOR + the body's floor)
const OUT = 1.55 // half the trailer's width plus a step clear of frames, hoods and curtains
const X = ROOMS.rv.w / 2
const Z = ROOMS.rv.d / 2

// (the door's own little window stays covered by the daily-loop sheet taped over it)
// room-local pane centre, size, facing (rotation about y) and where its camera stands outside (trailer-local);
// out = the cube face looking straight out (+x 0, -x 1, +y 2, -y 3, +z 4, -z 5), skip = the one looking back in
const PANES = [
  { id: 'west', p: [-X + 0.06, 1.5, -1.6], s: [1.2, 0.6], ry: Math.PI / 2, cam: [-OUT, 1.5, -1.6], out: 1, skip: 0 },
  { id: 'east', p: [X - 0.06, 1.5, 1.6], s: [1.0, 0.6], ry: -Math.PI / 2, cam: [OUT, 1.5, 1.6], out: 0, skip: 1 },
  { id: 'rear', p: [0, 1.4, -Z + 0.06], s: [1.0, 0.5], ry: 0, cam: [-0.25, 1.4, -4.5], out: 5, skip: 4 },
]

const rotY = new THREE.Matrix4().makeRotationY(RV.rot)
const ROT3 = new THREE.Matrix3().setFromMatrix4(rotY)

const paneMat = (env, leaf) =>
  new THREE.ShaderMaterial({
    uniforms: { uEnv: { value: env }, uRot: { value: ROT3 }, uLeaf: { value: leaf }, uTime: { value: 0 }, uShade: { value: 0 }, uDust: { value: new THREE.Color('#e8c9a0') } },
    vertexShader: /* glsl */ `
      varying vec3 vW; varying vec2 vP;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vP = vec2(w.z + w.x * 0.37, w.y);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform samplerCube uEnv; uniform mat3 uRot; uniform sampler2D uLeaf; uniform float uTime; uniform float uShade; uniform vec3 uDust;
      varying vec3 vW; varying vec2 vP;
      void main() {
        vec3 d = uRot * normalize(vW - cameraPosition);
        vec3 c = textureCube(uEnv, d).rgb;
        // leaf shadows on the glass: two layers of big soft clusters swaying, cut to flat poster shapes
        vec2 sway = vec2(sin(uTime * 0.6 + vP.y * 2.0), cos(uTime * 0.47 + vP.x * 1.7)) * 0.01;
        float a = texture2D(uLeaf, vP * vec2(0.36, 0.42) + sway).r;
        float b = texture2D(uLeaf, vec2(vP.x * 0.23 + vP.y * 0.08, vP.y * 0.3 - vP.x * 0.05) + vec2(0.37, 0.61) + sway * 0.7).r;
        float m = min(a, b + 0.12);
        float lit = smoothstep(0.5, 0.58, m);
        float deep = smoothstep(0.26, 0.34, m);
        // a film of dust on the pane catches the sun where no leaf shades it; in the shade the
        // view goes a step cooler and darker, two flat tones like a screen print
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
  const state = useRef({ queue: [], next: 0, t: 0, was: false, follow: null })
  const panes = useMemo(() => {
    const leaf = leafTex()
    return PANES.map((w) => {
      const rt = new THREE.WebGLCubeRenderTarget(SIZE, { type: THREE.HalfFloatType, generateMipmaps: false })
      const cam = new THREE.CubeCamera(0.3, 650, rt)
      cam.position.set(...w.cam).setY(w.cam[1] + FLOOR_Y).applyMatrix4(rotY).add(new THREE.Vector3(RV.x, 0, RV.z))
      cam.updateMatrixWorld(true)
      return { ...w, rt, cam, mat: paneMat(rt.texture, leaf) }
    })
  }, [])
  useEffect(() => () => panes.forEach((w) => { w.rt.dispose(); w.mat.dispose() }), [panes])

  useFrame(({ gl, scene }, dt) => {
    const st = useGame.getState()
    const S = state.current
    if (st.where !== 'rv') { S.was = false; return }
    const k = Math.min(1, (st.smoke || 0) / 4)
    const shade = QS_NOLEAF ? 0 : (SHADE[st.time] ?? 1) * (1 - k * 0.7)
    for (const w of panes) {
      w.mat.uniforms.uTime.value += dt
      w.mat.uniforms.uShade.value += (shade - w.mat.uniforms.uShade.value) * Math.min(1, dt * 0.8)
      w.mat.uniforms.uDust.value.lerp(tmpC.set(DUST[st.time] || DUST.dusk), Math.min(1, dt * 0.8))
    }
    // which faces to draw this frame: [pane, face]
    const todo = []
    if (!S.was) {
      S.was = true
      S.queue = []
      for (const w of panes) {
        todo.push([w, w.out])
        for (let f = 0; f < 6; f++) if (f !== w.out && f !== w.skip) S.queue.push([w, f])
      }
    } else if (S.queue.length) todo.push(S.queue.shift())
    else if ((S.t -= dt) <= 0) {
      S.t = REFRESH
      const w = panes[Math.floor(S.next / 5) % panes.length]
      const faces = FACES.filter((f) => f !== w.skip)
      todo.push([w, faces[S.next % 5]])
      S.next++
    }
    if (!todo.length) return
    // what follows the player (sky dome, night veil, the sun and its shadow box) stands over the
    // trailer for the capture, and the fog is the outdoor one; all of it goes back afterwards
    if (!S.follow) {
      S.follow = []
      scene.traverse((o) => { if (o.name?.startsWith('lc-follow') || (o.isDirectionalLight && o.castShadow)) S.follow.push(o) })
    }
    const fog = scene.fog
    const density = fog?.density
    if (fog) fog.density = outdoorFogDensity(st.time, st.smoke || 0)
    const saved = S.follow.map((o) => [o, o.position.clone(), o.target?.position.clone()])
    group.current.visible = false
    const target = gl.getRenderTarget()
    const face = gl.getActiveCubeFace()
    const xr = gl.xr.enabled
    gl.xr.enabled = false
    for (const [w, f] of todo) {
      for (const o of S.follow) {
        if (o.isDirectionalLight) {
          const off = tmpV.copy(o.position).sub(o.target.position)
          o.target.position.set(w.cam.position.x, 0, w.cam.position.z)
          o.position.copy(o.target.position).add(off)
          o.target.updateMatrixWorld()
        } else o.position.copy(w.cam.position)
        o.updateMatrixWorld()
      }
      if (w.cam.coordinateSystem !== gl.coordinateSystem) {
        w.cam.coordinateSystem = gl.coordinateSystem
        w.cam.updateCoordinateSystem()
        w.cam.updateMatrixWorld(true)
      }
      gl.setRenderTarget(w.rt, f)
      gl.render(scene, w.cam.children[f])
    }
    gl.setRenderTarget(target, face)
    gl.xr.enabled = xr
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
      {panes.map((w) => (
        <mesh key={w.id} position={w.p} rotation={[0, w.ry, 0]} material={w.mat}>
          <planeGeometry args={w.s} />
        </mesh>
      ))}
    </group>
  )
}
const FACES = [0, 1, 2, 3, 4, 5]
const tmpC = new THREE.Color()
const tmpV = new THREE.Vector3()
