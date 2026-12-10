import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useGame } from '../game/store.js'
import { IS_TOUCH } from '../game/touch.js'
import { outdoorFogDensity } from '../Atmosphere.jsx'
import { ROOMS } from './layout.js'
import { leafTex } from './OfficeLightFable.jsx'

// Windows that look out on the real campus (user 12-09: "can a room see straight outside?").
// The rooms sit far off at x = 300, so while the player is in one a second camera stands where
// their eye would be inside the real building or trailer, turned the same way, and draws the
// campus into a render target; the panes show that picture where they are on screen. Because it
// is the true view from the eye, near things slide against far things as you move (a first
// version used a still cube map per pane: fine for far views, flat for anything close by).
// Cost: one extra draw of the outdoors at reduced size per frame (every other frame on touch),
// and only while a pane is on screen. Whatever of the real building would stand in the way is
// cut for that draw: `cut` is a uniform its materials test (the trailer body in RVFable, B23's own
// window glass in BuildingsFable); `hide` can name materials to switch off altogether.
// On top of the view the panes can carry soft leaf shadows and a film of dust.

const QS = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams()
const QS_NOLEAF = QS.has('noleaf')
const SCALE = IS_TOUCH ? 0.5 : 0.75
const EVERY = IS_TOUCH ? 2 : 1

// set to 1 while the B23 office's view is drawn: B23's own glass (painted sky, seen from both sides)
// is cut away so the eye inside can see out; every other building keeps its windows
export const OFFICE_CUT = { value: 0 }

const paneMat = (U) =>
  new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: /* glsl */ `
      uniform mat4 uOutVP;
      varying vec4 vClip; varying vec2 vP; varying vec2 vUv;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vClip = uOutVP * w;
        vP = vec2(w.z + w.x * 0.37, w.y);
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uView; uniform sampler2D uLeaf; uniform float uTime; uniform float uShade; uniform float uFilm; uniform vec3 uDust;
      varying vec4 vClip; varying vec2 vP; varying vec2 vUv;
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
        // years of grime: an even film, thicker towards the bottom edge of the glass
        c = mix(c, uDust, uFilm * (0.55 + 0.45 * smoothstep(0.35, 0.0, vUv.y)));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })

// how strongly the leaf shadows show, by time of day (none after dark)
const SHADE = { morning: 1, day: 0.85, dusk: 1, sunset: 0.7, blue: 0.25, night: 0 }
const DUST = { morning: '#f2cfa0', day: '#efe2c4', dusk: '#f3b878', sunset: '#e89a84', blue: '#5a6a94', night: '#243049' }

// where: the room's key in ROOMS. at: [x, y, z] of the room's floor centre in the real world,
// rotY: how the room is turned there. panes: [{ id, p, s, ry }] room-local centre, size, facing.
export function OutsideView({ where, at, rotY = 0, panes, leaf = 1, film = 0, cut = null, hide = null }) {
  const group = useRef()
  const S = useRef({ frame: 0, follow: null, drawn: false }).current
  const R = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: IS_TOUCH ? 0 : 4, generateMipmaps: false })
    const U = {
      uView: { value: rt.texture }, uOutVP: { value: new THREE.Matrix4() }, uLeaf: { value: leafTex() },
      uTime: { value: 0 }, uShade: { value: 0 }, uFilm: { value: film }, uDust: { value: new THREE.Color('#e8c9a0') },
    }
    // room space (world, at x = 300) -> the real place outside
    const toOut = new THREE.Matrix4()
      .makeTranslation(at[0], at[1], at[2])
      .multiply(new THREE.Matrix4().makeRotationY(rotY))
      .multiply(new THREE.Matrix4().makeTranslation(-ROOMS[where].x, 0, -ROOMS[where].z))
    const outQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY)
    return { rt, U, toOut, outQ, mat: paneMat(U), cam: new THREE.PerspectiveCamera(), frustum: new THREE.Frustum() }
  }, [])
  useEffect(() => () => { R.rt.dispose(); R.mat.dispose() }, [R])

  useFrame(({ gl, scene, camera }, dt) => {
    const st = useGame.getState()
    const { U, rt, cam } = R
    if (st.where !== where) {
      if (S.drawn && rt.width > 4) rt.setSize(4, 4) // give the memory back on the way out
      S.drawn = false
      return
    }
    const k = Math.min(1, (st.smoke || 0) / 4)
    const shade = QS_NOLEAF ? 0 : leaf * (SHADE[st.time] ?? 1) * (1 - k * 0.7)
    U.uTime.value += dt
    U.uShade.value += (shade - U.uShade.value) * Math.min(1, dt * 0.8)
    U.uDust.value.lerp(tmpC.set(DUST[st.time] || DUST.dusk), Math.min(1, dt * 0.8))

    // nothing to draw while no pane is on screen
    camera.updateMatrixWorld()
    R.frustum.setFromProjectionMatrix(tmpM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    if (!group.current.children.some((m) => R.frustum.intersectsObject(m))) return
    if (S.drawn && ++S.frame % EVERY) return
    S.drawn = true

    // the eye, carried out to the real place
    cam.projectionMatrix.copy(camera.projectionMatrix)
    cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    cam.position.copy(camera.position).applyMatrix4(R.toOut)
    cam.quaternion.copy(R.outQ).multiply(camera.quaternion)
    cam.updateMatrixWorld()
    // the panes look the picture up through this matrix, so a picture a frame old still sits right
    U.uOutVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(R.toOut)

    gl.getDrawingBufferSize(tmp2)
    const w = Math.max(2, Math.round(tmp2.x * SCALE))
    const h = Math.max(2, Math.round(tmp2.y * SCALE))
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h)

    // what follows the player (sky dome, night veil, the sun and its shadow box) stands over the
    // place for this draw, and the fog is the outdoor one; all of it goes back afterwards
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
    if (cut) cut.value = 1
    const hidden = hide ? [...hide].filter((m) => m.visible) : []
    for (const m of hidden) m.visible = false
    const target = gl.getRenderTarget()
    const xr = gl.xr.enabled
    gl.xr.enabled = false
    gl.setRenderTarget(rt)
    gl.clear()
    gl.render(scene, cam)
    gl.setRenderTarget(target)
    gl.xr.enabled = xr
    for (const m of hidden) m.visible = true
    if (cut) cut.value = 0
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
