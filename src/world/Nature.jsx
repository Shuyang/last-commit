import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PALETTE } from '../palette.js'
import { atriumOf, BUILDINGS, kept, LAWN, PATHS, ROAD, WORLD_HALF } from './layout.js'
import { mulberry32 } from './random.js'
import { concreteTexture, groundTexture } from './textures.js'
import { FAR_TREES, scatter, TREES } from './vegetation.js'
import { groundAt as heightAt, PIT } from './terrain.js'
import { crackTuftGeometry, crackWeeds, fineTuftGeometry, flowerHeadGeometry, flowerStemGeometry } from './GrassFable.jsx'
import { IS_TOUCH } from '../game/touch.js'

const wind = { value: 0 }

export function Wind() {
  // window.__windAt = seconds freezes the wind (used by the headless sway test)
  useFrame(({ clock }) => (wind.value = window.__windAt ?? clock.elapsedTime))
  return null
}

// Adds gentle wind sway to an instanced material. `stiff` is the height (in
// local units) below which nothing moves.
// `fine` (GrassFable blades): how many times wider a blade is drawn far away than at your feet.
function addWind(mat, amount = 0.25, stiff = 0, upNormal = false, fine = 0) {
  // each variant bakes different constants, so give it its own shader program
  mat.customProgramCacheKey = () => `wind-${amount}-${stiff}-${upNormal}-${fine}`
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = wind
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying float vH;' + (fine ? '\nattribute vec3 aOff;\nattribute float aTone;\nvarying float vTone;' : ''))
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vH = position.y;
        vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        ${fine ? `vTone = aTone;
        transformed += aOff * smoothstep(3.0, 46.0, distance(cameraPosition, wp.xyz)) * ${fine.toFixed(2)};` : ''}
        float bend = max(position.y - ${stiff.toFixed(2)}, 0.0);
        float w = sin(uTime * 1.6 + wp.x * 0.3 + wp.z * 0.2) * 0.6 + sin(uTime * 3.7 + wp.x * 1.3) * 0.2;
        transformed.x += w * bend * bend * ${amount.toFixed(3)};
        transformed.z += w * bend * bend * ${(amount * 0.5).toFixed(3)};`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vH;' + (fine ? '\nvarying float vTone;' : ''))
      .replace('#include <normal_fragment_begin>', upNormal ? '#include <normal_fragment_begin>\n normal = normalize(vNormal);' : '#include <normal_fragment_begin>')
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n diffuseColor.rgb *= mix(0.55, 1.15, clamp(vH, 0.0, 1.0))' + (fine ? ' * vTone;' : ';'),
      )
  }
  return mat
}

// Flower heads ride on top of their stems: same sway as a stem tip, moved as a whole.
function addHeadWind(mat, amount) {
  mat.customProgramCacheKey = () => `headwind-${amount}`
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = wind
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sc = length(instanceMatrix[0].xyz);
        float w = sin(uTime * 1.6 + wp.x * 0.3 + wp.z * 0.2) * 0.6 + sin(uTime * 3.7 + wp.x * 1.3) * 0.2;
        transformed.x += w * ${amount.toFixed(3)} / sc;
        transformed.z += w * ${(amount * 0.5).toFixed(3)} / sc;`,
      )
  }
  return mat
}

// The public road outside the south gate. It is not part of the site, so it is kept up like
// everything else out there (user 12-11): even asphalt, no cracks, no weeds, clean lines.
function Road() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 256
    const g = c.getContext('2d')
    g.fillStyle = '#4b4a49'
    g.fillRect(0, 0, 256, 256)
    const rnd = mulberry32(5)
    for (let i = 0; i < 1800; i++) {
      const v = 68 + rnd() * 22
      g.fillStyle = `rgba(${v},${v},${v + 2},${0.25 + rnd() * 0.3})`
      g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2)
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(ROAD.len / 7, 1)
    return t
  }, [])
  const dashes = Math.floor(ROAD.len / 6)
  return (
    <group position={[0, 0, ROAD.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow>
        <planeGeometry args={[ROAD.len, ROAD.w]} />
        <meshStandardMaterial map={tex} roughness={0.95} />
      </mesh>
      {/* faded edge lines and a dashed centre line */}
      {[-1, 1].map((s) => (
        <mesh key={s} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, s * (ROAD.w / 2 - 0.35)]}>
          <planeGeometry args={[ROAD.len, 0.12]} />
          <meshStandardMaterial color="#e4dfd0" roughness={1} transparent opacity={0.9} />
        </mesh>
      ))}
      <instancedMesh
        args={[undefined, undefined, dashes]}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.036, 0]}
        ref={(m) => {
          if (!m || m.userData.done) return
          const o = new THREE.Object3D()
          for (let i = 0; i < dashes; i++) {
            o.position.set(-ROAD.len / 2 + i * 6 + 3, 0, 0)
            o.updateMatrix()
            m.setMatrixAt(i, o.matrix)
          }
          m.instanceMatrix.needsUpdate = true
          m.userData.done = true
        }}
      >
        <planeGeometry args={[2.6, 0.12]} />
        <meshStandardMaterial color="#e2b84a" roughness={1} transparent opacity={0.85} />
      </instancedMesh>
      {/* pale edging along the far side: where the kept lawn starts, to the centimetre */}
      <mesh position={[0, 0.045, ROAD.w / 2 + 0.07]} receiveShadow>
        <boxGeometry args={[ROAD.len, 0.09, 0.14]} />
        <meshStandardMaterial color="#d9d6cb" roughness={1} />
      </mesh>
    </group>
  )
}

// The lawn as one subdivided sheet, lifted by heightAt (src/world/terrain.js).
function terrainGeometry() {
  const size = WORLD_HALF * 6
  const g = new THREE.PlaneGeometry(size, size, 280, 280)
  const p = g.attributes.position
  // the plane is rotated -90° about x, so local y is world -z and local z is up
  for (let i = 0; i < p.count; i++) p.setZ(i, heightAt(p.getX(i), -p.getY(i)))
  g.computeVertexNormals()
  // poster shading: crests a touch lighter and warmer, hollows cooler
  const col = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, p.getZ(i) / 2.2)
    col[i * 3] = 0.94 + t * 0.2
    col[i * 3 + 1] = 0.95 + t * 0.13
    col[i * 3 + 2] = 1.0 - t * 0.1
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return g
}

// Cut the B23 stairwell out of the lawn (terrain.js PIT): no fragments inside its rectangle.
function cutPit(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vPitXZ;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPitXZ = (modelMatrix * vec4(position, 1.0)).xz;')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vPitXZ;')
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  if (vPitXZ.x > ${(PIT.x0 - 0.5).toFixed(3)} && vPitXZ.x < ${(PIT.x1 + 0.2).toFixed(3)} && vPitXZ.y > ${(PIT.z0 - 0.2).toFixed(3)} && vPitXZ.y < ${PIT.z1.toFixed(3)}) discard;`)
    // across the road the ground is a mown lawn: two flat greens in stripes one pass wide, a hard
    // line at the road's edge, and a slow fade back to the woods' floor far behind
    .replace('#include <color_fragment>', `#include <color_fragment>
  {
    float lawn = step(${LAWN.z0.toFixed(3)}, vPitXZ.y) * (1.0 - smoothstep(${(LAWN.z1 - 12).toFixed(1)}, ${LAWN.z1.toFixed(1)}, vPitXZ.y));
    float band = step(0.5, fract((vPitXZ.y - ${LAWN.z0.toFixed(3)}) / ${(LAWN.band * 2).toFixed(3)}));
    vec3 green = mix(${glsl(LAWN_GREEN[0])}, ${glsl(LAWN_GREEN[1])}, band);
    float grain = dot(diffuseColor.rgb, vec3(0.3333));
    diffuseColor.rgb = mix(diffuseColor.rgb, green * (0.9 + grain * 0.45), lawn);
  }`)
}
const LAWN_GREEN = ['#7b9a58', '#98b46a']
const glsl = (hex) => {
  const c = new THREE.Color(hex)
  return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`
}

export function Ground() {
  const grass = useMemo(groundTexture, [])
  const concrete = useMemo(concreteTexture, [])
  const terrain = useMemo(terrainGeometry, [])
  return (
    <group>
      <Road />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow geometry={terrain}>
        <meshStandardMaterial map={grass} roughness={1} vertexColors onBeforeCompile={cutPit} customProgramCacheKey={() => 'lawn-pit-mown'} />
      </mesh>
      {PATHS.map((p, i) => {
        const tex = concrete.clone()
        tex.repeat.set(p.w / 6, p.d / 6)
        tex.needsUpdate = true
        return (
          <group key={i}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[p.x, 0.115 + i * 0.002, p.z]} receiveShadow>
              <planeGeometry args={[p.w, p.d]} />
              <meshStandardMaterial map={tex} roughness={0.95} />
            </mesh>
            {/* raised curb */}
            <mesh position={[p.x, 0.055, p.z]} receiveShadow castShadow>
              <boxGeometry args={[p.w + 0.3, 0.11, p.d + 0.3]} />
              <meshStandardMaterial color="#8a8073" roughness={1} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

function useInstanced(ref, items, apply) {
  useLayoutEffect(() => {
    if (!ref.current || !items.length) return
    const m = new THREE.Object3D()
    const c = new THREE.Color()
    items.forEach((it, i) => {
      m.position.set(0, 0, 0)
      m.rotation.set(0, 0, 0)
      m.scale.set(1, 1, 1)
      apply(m, c, it, i)
      m.updateMatrix()
      ref.current.setMatrixAt(i, m.matrix)
      ref.current.setColorAt(i, c)
    })
    ref.current.instanceMatrix.needsUpdate = true
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [items])
}

// Canary Island pine: straight reddish trunk, short upturned branches, needles
// in separate drooping tufts with sky between them. Shape depends on t.age.
const PINE_SHAPES = {
  young: { h: [3.5, 6], from: 0.1, tiers: [7, 9], reach: [1.9, 0.5], tuft: [0.8, 0.45], tip: 0.6 },
  mature: { h: [10, 14], from: 0.45, tiers: [7, 10], reach: [2.6, 0.6], tuft: [1.5, 0.9], tip: 0.9 },
  old: { h: [15, 20], from: 0.68, tiers: [7, 9], reach: [4.2, 2.2], tuft: [1.9, 1.5], tip: 0.6 },
  dead: { h: [9, 13], from: 0.5, tiers: [4, 6], reach: [2.0, 0.8], tuft: [0, 0], tip: 0 },
}

function pineHeight(t) {
  const sh = PINE_SHAPES[t.age]
  return (sh.h[0] + t.hue * (sh.h[1] - sh.h[0])) * t.s
}

function Pines({ items, shadows = true, detail = 1, seed = 31 }) {
  const trunk = useRef()
  const branch = useRef()
  const tuft = useRef()
  const { branches, tufts } = useMemo(() => {
    const rnd = mulberry32(seed)
    const branches = []
    const tufts = []
    for (const t of items) {
      const sh = PINE_SHAPES[t.age]
      const H = pineHeight(t)
      const dead = t.age === 'dead'
      const n = sh.tiers[0] + Math.floor(rnd() * (sh.tiers[1] - sh.tiers[0] + 1)) - (detail ? 0 : 2)
      const needle = new THREE.Color(PALETTE.pineNeedles[Math.floor(t.hue * PALETTE.pineNeedles.length)])
      if (t.age === 'young') needle.offsetHSL(0.02, 0.05, 0.05)
      // a point on the (leaning) trunk at height y
      const at = (y) => [t.x + t.lx * y, y, t.z + t.lz * y]
      for (let k = 0; k < n; k++) {
        const f = n > 1 ? k / (n - 1) : 1 // 0 = lowest tier, 1 = top
        const y = H * (sh.from + f * (1 - sh.from) * 0.92)
        const len = (sh.reach[0] + (sh.reach[1] - sh.reach[0]) * f) * t.s * (0.7 + rnd() * 0.5)
        const a = k * 2.4 + rnd()
        const [bx, by, bz] = at(y)
        const x = bx + Math.cos(a) * len
        const z = bz + Math.sin(a) * len
        const rise = len * (t.age === 'old' ? 0.25 : 0.4)
        if (detail && (len > 0.6 || dead)) branches.push({ x0: bx, z0: bz, y, x, z, y1: y + rise, s: t.s, dead })
        if (!dead) {
          tufts.push({
            x, y: y + rise, z,
            s: (sh.tuft[0] + (sh.tuft[1] - sh.tuft[0]) * f + rnd() * 0.35) * t.s,
            flat: t.age === 'old' ? 0.45 : t.age === 'young' ? 0.85 : 0.6,
            rot: rnd() * 6,
            color: needle.clone().offsetHSL(0, 0, (rnd() - 0.5) * 0.07),
          })
          // old trees: extra tufts so the umbrella crown reads as a mass
          if (t.age === 'old' && detail) {
            tufts.push({
              x: (x + bx) / 2, y: y + rise * 0.8, z: (z + bz) / 2,
              s: sh.tuft[1] * t.s, flat: 0.45, rot: rnd() * 6,
              color: needle.clone().offsetHSL(0, 0, -0.03),
            })
          }
        }
      }
      if (sh.tip) {
        const [tx, , tz] = at(H)
        tufts.push({ x: tx, y: H + 0.3 * t.s, z: tz, s: sh.tip * t.s, flat: 0.8, rot: rnd() * 6, color: needle.clone() })
      }
    }
    return { branches, tufts }
  }, [items, detail, seed])
  const tuftMat = useMemo(() => addWind(new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), 0.015, 0), [])
  const up = new THREE.Vector3(0, 1, 0)
  const dir = new THREE.Vector3()

  useInstanced(trunk, items, (m, c, t) => {
    const H = pineHeight(t)
    dir.set(t.lx, 1, t.lz)
    const len = H * dir.length()
    m.position.set(t.x + (t.lx * H) / 2, H / 2, t.z + (t.lz * H) / 2)
    m.quaternion.setFromUnitVectors(up, dir.normalize())
    const girth = t.age === 'old' ? 1.5 : t.age === 'young' ? 0.45 : 1
    m.scale.set(t.s * girth, len, t.s * girth)
    c.set(t.age === 'dead' ? PALETTE.deadBark : PALETTE.pineBark).offsetHSL(0, 0, (t.hue - 0.5) * 0.08)
  })
  useInstanced(branch, branches, (m, c, b) => {
    dir.set(b.x - b.x0, b.y1 - b.y, b.z - b.z0)
    const len = dir.length()
    m.position.set((b.x0 + b.x) / 2, (b.y + b.y1) / 2, (b.z0 + b.z) / 2)
    m.quaternion.setFromUnitVectors(up, dir.normalize())
    m.scale.set(b.s, len, b.s)
    c.set(b.dead ? PALETTE.deadBark : PALETTE.pineBark)
  })
  useInstanced(tuft, tufts, (m, c, it) => {
    m.position.set(it.x, it.y, it.z)
    m.rotation.set(0, it.rot, 0)
    // wide, flat and drooping like a Canary pine's needle clumps
    m.scale.set(it.s * 1.25, it.s * it.flat, it.s * 1.1)
    c.copy(it.color)
  })
  return (
    <group>
      <instancedMesh ref={trunk} args={[undefined, undefined, items.length]} castShadow={shadows} receiveShadow>
        <cylinderGeometry args={[0.16, 0.3, 1, 7]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
      {branches.length > 0 && (
        <instancedMesh ref={branch} args={[undefined, undefined, branches.length]} castShadow={shadows}>
          <cylinderGeometry args={[0.04, 0.08, 1, 5]} />
          <meshStandardMaterial roughness={1} />
        </instancedMesh>
      )}
      <instancedMesh ref={tuft} args={[undefined, tuftMat, tufts.length]} castShadow={shadows} receiveShadow>
        <icosahedronGeometry args={[1, detail]} />
      </instancedMesh>
    </group>
  )
}

// Broadleaf species share one builder: a trunk that forks into a few limbs,
// and a crown of leaf clumps in an ellipsoid. The numbers give each its shape.
const BROAD = {
  // coast live oak: short thick crooked trunk, wide low dome, dark
  oak: { h: [6, 9], fork: 0.3, limbs: [3, 4], spread: 1.0, crown: [4.8, 2.4], cy: 0.68, clumps: 16, clump: [1.5, 2.1], girth: 1.5, squash: 0.7 },
  // London plane: tall straight pale trunk, big rounded crown
  plane: { h: [12, 16], fork: 0.5, limbs: [3, 4], spread: 0.55, crown: [3.8, 3.6], cy: 0.7, clumps: 18, clump: [1.4, 1.9], girth: 1.1, squash: 0.85 },
  // Chinese pistache: medium, round, autumn colour
  pistache: { h: [7, 9], fork: 0.4, limbs: [3, 4], spread: 0.6, crown: [3.0, 2.4], cy: 0.7, clumps: 12, clump: [1.1, 1.5], girth: 0.8, squash: 0.8 },
  // olive: small, gnarled multi-stem, silvery open crown
  olive: { h: [3.5, 5], fork: 0.15, limbs: [3, 5], spread: 0.9, crown: [2.4, 1.3], cy: 0.72, clumps: 10, clump: [0.8, 1.1], girth: 0.7, squash: 0.65 },
}

function BroadTrees({ items, shadows = true, detail = 1, seed = 41 }) {
  const wood = useRef()
  const leaf = useRef()
  const { woods, leaves } = useMemo(() => {
    const rnd = mulberry32(seed)
    const woods = []
    const leaves = []
    for (const t of items) {
      const sp = BROAD[t.kind]
      const pal = PALETTE.species[t.kind]
      const H = (sp.h[0] + t.hue * (sp.h[1] - sp.h[0])) * t.s
      const F = H * sp.fork
      const fx = t.x + t.lx * F
      const fz = t.z + t.lz * F
      const r = 0.22 * sp.girth * t.s
      woods.push({ a: [t.x, 0, t.z], b: [fx, F, fz], r, bark: pal.bark })
      const cy = H * sp.cy
      const rx = sp.crown[0] * t.s
      const ry = sp.crown[1] * t.s
      // limbs from the fork out towards the crown
      const n = sp.limbs[0] + Math.floor(rnd() * (sp.limbs[1] - sp.limbs[0] + 1))
      const ends = []
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + rnd() * 0.9
        const out = rx * sp.spread * (0.5 + rnd() * 0.4)
        const end = [fx + Math.cos(a) * out, cy + (rnd() - 0.3) * ry * 0.6, fz + Math.sin(a) * out]
        ends.push(end)
        if (detail) {
          // a crooked limb: two segments with a kink
          const mid = [(fx + end[0]) / 2 + (rnd() - 0.5) * 0.6, (F + end[1]) / 2 + (rnd() - 0.5) * 0.5, (fz + end[2]) / 2 + (rnd() - 0.5) * 0.6]
          woods.push({ a: [fx, F, fz], b: mid, r: r * 0.6, bark: pal.bark })
          woods.push({ a: mid, b: end, r: r * 0.4, bark: pal.bark })
        }
      }
      // leaf clumps: some on the limb ends, the rest across the crown shell
      const count = detail ? sp.clumps : Math.ceil(sp.clumps / 2.5)
      for (let k = 0; k < count; k++) {
        let p
        if (k < ends.length) p = ends[k]
        else {
          const a = rnd() * Math.PI * 2
          const u = rnd() * 2 - 1
          const shell = 0.55 + rnd() * 0.45
          const q = Math.sqrt(1 - u * u)
          p = [fx + Math.cos(a) * q * rx * shell, cy + u * ry * shell, fz + Math.sin(a) * q * rx * shell]
        }
        const lc = pal.leaf[Math.floor(rnd() * pal.leaf.length)]
        leaves.push({
          p,
          s: (sp.clump[0] + rnd() * (sp.clump[1] - sp.clump[0])) * t.s * (detail ? 1 : 1.6),
          squash: sp.squash,
          rot: rnd() * 6,
          color: new THREE.Color(lc).offsetHSL(0, 0, (rnd() - 0.5) * 0.06 + (p[1] - cy) / (ry * 12)),
        })
      }
    }
    return { woods, leaves }
  }, [items, detail, seed])
  const leafMat = useMemo(() => addWind(new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), 0.012, 0), [])
  const up = new THREE.Vector3(0, 1, 0)
  const dir = new THREE.Vector3()
  useInstanced(wood, woods, (m, c, w) => {
    dir.set(w.b[0] - w.a[0], w.b[1] - w.a[1], w.b[2] - w.a[2])
    const len = dir.length()
    m.position.set((w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2, (w.a[2] + w.b[2]) / 2)
    m.quaternion.setFromUnitVectors(up, dir.normalize())
    m.scale.set(w.r, len, w.r)
    c.set(w.bark)
  })
  useInstanced(leaf, leaves, (m, c, l) => {
    m.position.set(...l.p)
    m.rotation.set(l.rot, l.rot * 1.7, 0)
    m.scale.set(l.s, l.s * l.squash, l.s)
    c.copy(l.color)
  })
  return (
    <group>
      <instancedMesh ref={wood} args={[undefined, undefined, woods.length]} castShadow={shadows} receiveShadow>
        <cylinderGeometry args={[0.75, 1, 1, 7]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
      <instancedMesh ref={leaf} args={[undefined, leafMat, leaves.length]} castShadow={shadows} receiveShadow>
        <icosahedronGeometry args={[1, detail]} />
      </instancedMesh>
    </group>
  )
}

// Coast redwood: tall, straight, thick reddish trunk; a narrow spire of
// drooping tiers starting a third of the way up.
function Redwoods({ items, shadows = true, detail = 1 }) {
  const trunk = useRef()
  const tier = useRef()
  const tiers = useMemo(() => {
    const rnd = mulberry32(51)
    const out = []
    for (const t of items) {
      const H = (20 + t.hue * 10) * t.s
      const n = detail ? 9 : 5
      const base = H * 0.3
      const color = PALETTE.species.redwood.leaf[Math.floor(t.hue * 3)]
      for (let k = 0; k < n; k++) {
        const f = k / (n - 1)
        const y = base + f * (H - base)
        out.push({
          x: t.x + t.lx * y + (rnd() - 0.5) * 0.3, y, z: t.z + t.lz * y + (rnd() - 0.5) * 0.3,
          r: (3.0 - f * 2.3) * t.s * (0.85 + rnd() * 0.3),
          h: ((H - base) / n) * 1.9,
          rot: rnd() * 6,
          color: new THREE.Color(color).offsetHSL(0, 0, (rnd() - 0.5) * 0.05 + f * 0.03),
        })
      }
    }
    return out
  }, [items, detail])
  const tierMat = useMemo(() => addWind(new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), 0.004, 0), [])
  const up = new THREE.Vector3(0, 1, 0)
  const dir = new THREE.Vector3()
  useInstanced(trunk, items, (m, c, t) => {
    const H = (20 + t.hue * 10) * t.s
    dir.set(t.lx, 1, t.lz)
    m.position.set(t.x + (t.lx * H) / 2, H / 2, t.z + (t.lz * H) / 2)
    m.quaternion.setFromUnitVectors(up, dir.normalize())
    m.scale.set(t.s * 2.2, H, t.s * 2.2)
    c.set(PALETTE.species.redwood.bark).offsetHSL(0, 0, (t.hue - 0.5) * 0.06)
  })
  useInstanced(tier, tiers, (m, c, it) => {
    m.position.set(it.x, it.y, it.z)
    m.rotation.set(0, it.rot, 0)
    m.scale.set(it.r, it.h, it.r)
    c.copy(it.color)
  })
  return (
    <group>
      <instancedMesh ref={trunk} args={[undefined, undefined, items.length]} castShadow={shadows} receiveShadow>
        <cylinderGeometry args={[0.12, 0.32, 1, 8]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
      <instancedMesh ref={tier} args={[undefined, tierMat, tiers.length]} castShadow={shadows} receiveShadow>
        <coneGeometry args={[1, 1, 7]} />
      </instancedMesh>
    </group>
  )
}

// Crape myrtle: several smooth, pale, mottled stems splaying out in a vase
// shape, a rounded leafy crown and big flower panicles on top.
function Myrtles({ items, shadows = true, seed = 77 }) {
  const stem = useRef()
  const leaf = useRef()
  const bloom = useRef()
  const { stems, leaves, blooms } = useMemo(() => {
    const rnd = mulberry32(seed)
    const stems = []
    const leaves = []
    const blooms = []
    for (const t of items) {
      const flower = new THREE.Color(PALETTE.myrtleBloom[Math.floor(t.hue * PALETTE.myrtleBloom.length)])
      const n = 3 + Math.floor(rnd() * 3)
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + rnd() * 0.8
        const tilt = 0.18 + rnd() * 0.25
        const len = (3.2 + rnd() * 1.2) * t.s
        const tx = t.x + Math.cos(a) * Math.sin(tilt) * len
        const tz = t.z + Math.sin(a) * Math.sin(tilt) * len
        const ty = Math.cos(tilt) * len
        stems.push({ x0: t.x + Math.cos(a) * 0.12, z0: t.z + Math.sin(a) * 0.12, x: tx, y: ty, z: tz, s: t.s, bark: rnd() })
        // leafy clump at the end of each stem
        leaves.push({
          x: tx, y: ty + 0.5 * t.s, z: tz,
          s: (1.4 + rnd() * 0.4) * t.s, rot: rnd() * 6,
          color: new THREE.Color(PALETTE.myrtleLeaf).offsetHSL((rnd() - 0.5) * 0.04, 0, (rnd() - 0.5) * 0.08),
        })
        // flower panicles sitting on top of the clump
        for (let f = 0; f < 7; f++) {
          const fa = rnd() * Math.PI * 2
          const fr = Math.sqrt(rnd()) * 1.2 * t.s
          blooms.push({
            x: tx + Math.cos(fa) * fr, y: ty + (1.0 + rnd() * 0.7 - fr * 0.35) * t.s, z: tz + Math.sin(fa) * fr,
            s: (0.4 + rnd() * 0.25) * t.s, rot: rnd() * 6,
            color: flower.clone().offsetHSL(0, 0, (rnd() - 0.5) * 0.08),
          })
        }
      }
      // fill the middle of the crown
      leaves.push({
        x: t.x, y: 3.6 * t.s, z: t.z, s: 1.7 * t.s, rot: rnd() * 6,
        color: new THREE.Color(PALETTE.myrtleLeaf).offsetHSL(0, 0, -0.04),
      })
    }
    return { stems, leaves, blooms }
  }, [items, seed])
  const leafMat = useMemo(() => addWind(new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), 0.02, 0), [])
  const bloomMat = useMemo(() => addWind(new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), 0.03, 0), [])
  const up = new THREE.Vector3(0, 1, 0)
  const dir = new THREE.Vector3()

  useInstanced(stem, stems, (m, c, b) => {
    dir.set(b.x - b.x0, b.y, b.z - b.z0)
    const len = dir.length()
    m.position.set((b.x0 + b.x) / 2, b.y / 2, (b.z0 + b.z) / 2)
    m.quaternion.setFromUnitVectors(up, dir.normalize())
    m.scale.set(b.s, len, b.s)
    // smooth peeling bark: patches of tan, grey and pinkish brown
    c.set(PALETTE.myrtleBark).offsetHSL((b.bark - 0.5) * 0.05, (b.bark - 0.5) * 0.15, (b.bark - 0.5) * 0.14)
  })
  useInstanced(leaf, leaves, (m, c, it) => {
    m.position.set(it.x, it.y, it.z)
    m.rotation.set(it.rot, it.rot * 2, 0)
    m.scale.set(it.s, it.s * 0.75, it.s)
    c.copy(it.color)
  })
  useInstanced(bloom, blooms, (m, c, it) => {
    m.position.set(it.x, it.y, it.z)
    m.rotation.set(0, it.rot, 0)
    // panicles are taller than wide
    m.scale.set(it.s, it.s * 1.5, it.s)
    c.copy(it.color)
  })
  return (
    <group>
      <instancedMesh ref={stem} args={[undefined, undefined, stems.length]} castShadow={shadows} receiveShadow>
        <cylinderGeometry args={[0.07, 0.11, 1, 6]} />
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={leaf} args={[undefined, leafMat, leaves.length]} castShadow={shadows} receiveShadow>
        <icosahedronGeometry args={[1, 1]} />
      </instancedMesh>
      <instancedMesh ref={bloom} args={[undefined, bloomMat, blooms.length]} castShadow={shadows}>
        <icosahedronGeometry args={[1, 0]} />
      </instancedMesh>
    </group>
  )
}

export function Trees() {
  const of = (list, ...kinds) => list.filter((t) => kinds.includes(t.kind))
  const near = useMemo(() => ({
    pines: of(TREES, 'pine'),
    myrtles: of(TREES, 'myrtle'),
    broad: of(TREES, 'oak', 'plane', 'pistache', 'olive'),
    redwoods: of(TREES, 'redwood'),
  }), [])
  const far = useMemo(() => ({ broad: of(FAR_TREES, 'oak'), redwoods: of(FAR_TREES, 'redwood') }), [])
  return (
    <group>
      <Myrtles items={near.myrtles} />
      <Pines items={near.pines} />
      <BroadTrees items={near.broad} />
      <Redwoods items={near.redwoods} />
      <BroadTrees items={far.broad} shadows={false} detail={0} seed={42} />
      <Redwoods items={far.redwoods} shadows={false} detail={0} />
    </group>
  )
}

// A tuft of tapered, slightly bent blades. Normals point up so a field of
// blades is lit like the ground under it (and both faces shade the same).
function tuftGeometry() {
  const rnd = mulberry32(17)
  const segs = 3
  const pos = []
  const nrm = []
  const idx = []
  for (let b = 0; b < 5; b++) {
    const a = rnd() * Math.PI * 2
    const ox = (rnd() - 0.5) * 0.25
    const oz = (rnd() - 0.5) * 0.25
    const hb = 0.6 + rnd() * 0.4
    const lean = 0.1 + rnd() * 0.2
    const ca = Math.cos(a)
    const sa = Math.sin(a)
    const base = pos.length / 3
    for (let i = 0; i <= segs; i++) {
      const t = i / segs
      const w = 0.045 * (1 - t * 0.92)
      const y = t * hb
      const bend = t * t * lean
      for (const sx of [-w, w]) {
        // local blade space (sx, y, bend) rotated around Y by a
        pos.push(ox + sx * ca + bend * sa, y, oz - sx * sa + bend * ca)
        nrm.push(0, 1, 0)
      }
    }
    for (let i = 0; i < segs; i++) {
      const v = base + i * 2
      idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3))
  g.setIndex(idx)
  return g
}

// A fallen leaf lying flat (xy plane): a pointed oval instead of a pentagon.
function litterLeafGeometry() {
  const s = new THREE.Shape()
  s.moveTo(-0.1, 0)
  s.quadraticCurveTo(-0.02, 0.06, 0.1, 0)
  s.quadraticCurveTo(-0.02, -0.06, -0.1, 0)
  return new THREE.ShapeGeometry(s, 3)
}

// the centre of each building's front doors (the outer face of its glass atrium)
const DOORS = BUILDINGS.map(atriumOf).filter(Boolean).map((a) => ({ x: a.x + (a.nx * a.w) / 2, z: a.z + (a.nz * a.d) / 2 }))
const nearDoor = (x, z, r) => DOORS.some((d) => Math.hypot(x - d.x, z - d.z) < r)

const GRASS_COLORS = ['#c9a24c', '#bb8f3f', '#a9a24e', '#d8b35e', '#9a9a45', '#cf9142', '#b7ad5a']
// joint weeds: the lawn's dry gold, and the greyer greens of what still finds water under a slab
const WEED_COLORS = ['#c9a24c', '#a9a24e', '#9a9a45', '#8c9650', '#7f8c4c', '#b7ad5a', '#93904a']
const OLD_GRASS = typeof window !== 'undefined' && /[?&]old(models|grass)\b/.test(window.location.search)

export function Grass() {
  // nothing wild on the road or on the kept lawn across it (user 12-11); filtered after the scatter so
  // every tuft inside the site stays where it was
  const wild = (t) => !kept(t.x, t.z)
  // 12-21 (user: finer grass, thin weeds in the paving joints): GrassFable clumps on the lawn, and what
  // used to be the same broad blades scattered over the slabs is now joint weeds. ?oldmodels = before.
  const blades = useMemo(() => [...scatter(16000, 99, { pathKeep: 0.06, radius: 40 }), ...scatter(9000, 98, { pathKeep: 0.06 })].filter((b, i) => wild(b) && (OLD_GRASS || (!b.path && (!IS_TOUCH || i % 5 < 3)))), [])
  const weeds = useMemo(() => (OLD_GRASS ? [] : crackWeeds()), [])
  if (typeof window !== 'undefined') window.__grassStats = { tufts: blades.length, weeds: weeds.length }
  const weedRef = useRef()
  const weedGeo = useMemo(crackTuftGeometry, [])
  const weedMat = useMemo(() => addWind(new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), 0.05, 0, true, 1.2), [])
  const flowers = useMemo(() => scatter(1500, 123, { pathKeep: 0.02, radius: 50 }).filter(wild), [])
  if (typeof window !== 'undefined') window.__flowers = flowers
  const leaves = useMemo(() => scatter(3000, 321, { pathKeep: 1, radius: 40 }).filter((l) => (l.path || l.k < 0.3) && wild(l)), [])
  // no boulders in front of a building's doors (one used to sit right in B21's doorway; Shuyang 12-10: remove)
  const rocks = useMemo(() => scatter(140, 55, { pathKeep: 0.05 }).filter((r) => !nearDoor(r.x, r.z, 4) && wild(r)), [])
  const bladeRef = useRef()
  const flowerRef = useRef()
  const stemRef = useRef()
  const leafRef = useRef()
  const rockRef = useRef()
  const geo = useMemo(OLD_GRASS ? tuftGeometry : fineTuftGeometry, [])
  const stemGeo = useMemo(() => (OLD_GRASS ? new THREE.CylinderGeometry(0.008, 0.008, 1, 3).translate(0, 0.5, 0) : flowerStemGeometry()), [])
  const headGeo = useMemo(() => (OLD_GRASS ? new THREE.IcosahedronGeometry(1, 0) : flowerHeadGeometry()), [])
  const bladeMat = useMemo(
    () => addWind(new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), 0.12, 0, true, OLD_GRASS ? 0 : 1.5),
    [],
  )
  const stemMat = useMemo(() => addWind(new THREE.MeshStandardMaterial({ roughness: 1, color: '#6d7a35', side: THREE.DoubleSide }), 0.12), [])
  const headMat = useMemo(() => addHeadWind(new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide, vertexColors: !OLD_GRASS }), 0.12), [])
  const litterGeo = useMemo(litterLeafGeometry, [])

  useInstanced(bladeRef, blades, (m, c, b) => {
    // clumps: blades on paths are short weeds, the rest knee-high
    const h = b.path ? 0.25 + b.s * 0.2 : 0.4 + b.s * 0.5
    m.position.set(b.x, b.y + (b.path ? 0.1 : 0), b.z)
    m.rotation.set(0, b.r, 0)
    const w = OLD_GRASS ? 1.5 : 1.25 + b.k * 0.5
    m.scale.set(w, OLD_GRASS ? h : h * 1.12, w)
    c.set(GRASS_COLORS[Math.floor(b.h * GRASS_COLORS.length)]).offsetHSL(0, 0, (b.k - 0.5) * 0.08)
  })
  useInstanced(weedRef, weeds, (m, c, w) => {
    m.position.set(w.x, w.y, w.z)
    m.rotation.set(0, w.r, 0)
    m.scale.set(w.len, w.h, w.len)
    c.set(WEED_COLORS[Math.floor(w.c * WEED_COLORS.length)]).offsetHSL(0, 0, (w.k - 0.5) * 0.08)
  })
  const FLOWER = ['#f2efe4', '#e8823a', '#b58ad1', '#f2c94c']
  useInstanced(flowerRef, flowers, (m, c, f) => {
    m.position.set(f.x, f.y + 0.45 + f.s * 0.25, f.z)
    m.scale.setScalar(OLD_GRASS ? 0.05 + f.s * 0.03 : 0.085 + f.s * 0.045)
    c.set(FLOWER[Math.floor(f.h * FLOWER.length)])
  })
  useInstanced(stemRef, flowers, (m, c, f) => {
    m.position.set(f.x, f.y, f.z)
    m.scale.set(1, 0.45 + f.s * 0.25, 1)
    c.set('#ffffff')
  })
  useInstanced(leafRef, leaves, (m, c, l) => {
    m.position.set(l.x, l.y + (l.path ? 0.13 : 0.03) + l.k * 0.01, l.z)
    m.rotation.set(-Math.PI / 2, 0, l.r)
    m.scale.setScalar(0.6 + l.s * 0.6)
    c.set(PALETTE.litter[Math.floor(l.h * PALETTE.litter.length)])
  })
  useInstanced(rockRef, rocks, (m, c, r) => {
    m.position.set(r.x, r.y + 0.05, r.z)
    m.rotation.set(r.r, r.h * 3, r.k)
    const s = 0.2 + r.s * r.s * 1.2
    m.scale.set(s * 1.3, s * 0.6, s)
    c.set('#9b9285').offsetHSL(0, 0, (r.k - 0.5) * 0.1)
  })

  return (
    <group>
      <Wind />
      <instancedMesh ref={bladeRef} args={[geo, bladeMat, blades.length]} receiveShadow />
      {weeds.length > 0 && <instancedMesh ref={weedRef} args={[weedGeo, weedMat, weeds.length]} receiveShadow />}
      <instancedMesh ref={stemRef} args={[undefined, stemMat, flowers.length]}>
        <primitive object={stemGeo} attach="geometry" />
      </instancedMesh>
      <instancedMesh ref={flowerRef} args={[undefined, headMat, flowers.length]}>
        <primitive object={headGeo} attach="geometry" />
      </instancedMesh>
      <instancedMesh ref={leafRef} args={[undefined, undefined, leaves.length]} receiveShadow>
        <primitive object={litterGeo} attach="geometry" />
        <meshStandardMaterial roughness={1} side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={rockRef} args={[undefined, undefined, rocks.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={1} flatShading />
      </instancedMesh>
    </group>
  )
}
