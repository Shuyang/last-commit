import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { SkyBridges } from './SkyBridgesFable.jsx'
import { atriumOf, BRIDGES, BUILDINGS, FLOOR_H } from './layout.js'
import { FeKitchenDoor, FE_HOLE } from './FeKitchenFable.jsx'
import { OFFICE_CUT } from './OutsideViewFable.jsx'
import { mulberry32 } from './random.js'
import { seamTexture, vineTexture } from './textures.js'
import { BuildingVines } from './VinesFable.jsx'
import { Buildings as BuildingsOld } from './Buildings.jsx'
import { Decal } from './PosterArt.jsx'
import { useGame } from '../game/store.js'
// ?oldmodels brings back the enclosed glass sky bridges
const OLD_BRIDGES = typeof location !== 'undefined' && new URLSearchParams(location.search).has('oldmodels')

// Buildings, second take, after the Googleplex (the old SGI campus, B40-43):
//  - cream metal panels, ribbons of green-tinted glass in pale aluminium
//    frames, aluminium sunshades, vaulted metal roofs
//  - a glass lobby held in a white steel grid, with a thin steel canopy
//  - one tall coloured stucco blade wall and a coloured stair tower per building
//  - the number is never hidden: free-standing letters on the canopy, a white
//    monument sign on the walk, a wall panel and numerals on the stair tower
// Layout still comes from layout.js. Old look: add ?oldmodels to the URL.

const OLD_MODELS = typeof location !== 'undefined' && new URLSearchParams(location.search).has('oldmodels')

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// What the glass sees: cool sky above, the warm horizon lower down, dark ground.
const skyReflection = canvasTex(8, 128, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#8fb4c2')
  grad.addColorStop(0.45, '#c9c2a8')
  grad.addColorStop(0.7, '#f0b078')
  grad.addColorStop(0.78, '#5a5648')
  grad.addColorStop(1, '#3a3c34')
  g.fillStyle = grad
  g.fillRect(0, 0, w, h)
})

// Softer version for the tall lobby glass: sky to warm horizon, no dark ground band.
const lobbyReflection = canvasTex(8, 128, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#7fa9b4')
  grad.addColorStop(0.6, '#b9c4ae')
  grad.addColorStop(1, '#e6b88a')
  g.fillStyle = grad
  g.fillRect(0, 0, w, h)
})

const SIGN_FONT = '"Helvetica Neue", "Arial Black", "PingFang SC", Arial, sans-serif'
const DOTS = ['#3d7fc0', '#d2523c', '#e8b030', '#4f9a5a']

// Big painted number plate: white letters on the building's colour.
function plateTexture(label, accent) {
  return canvasTex(768, 384, (g, w, h) => {
    g.fillStyle = '#f4efe2'
    g.fillRect(0, 0, w, h)
    g.fillStyle = accent
    g.font = `800 250px ${SIGN_FONT}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(label, w / 2, 160)
    DOTS.forEach((c, i) => {
      g.fillStyle = c
      g.fillRect(i * (w / 4), h - 26, w / 4, 26)
    })
    g.fillStyle = '#4a463e'
    g.font = `600 30px ${SIGN_FONT}`
    g.textAlign = 'right'
    g.fillText('Logoog · Bayside Campus', w - 30, h - 58)
    const rnd = mulberry32(label.charCodeAt(2) * 7)
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `rgba(90,70,45,${0.03 + rnd() * 0.05})`
      g.fillRect(rnd() * w, 0, 3 + rnd() * 8, 60 + rnd() * 300)
    }
  })
}

// Just the two digits, enormous, for the stair tower.
function numeralTexture(label, accent) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = accent
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#f6efdc'
    g.font = `800 400px ${SIGN_FONT}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(label.slice(1), w / 2, h / 2 + 20)
  })
}

// Free-standing letters for the canopy edge: transparent around the glyphs.
function lettersTexture(label, color) {
  return canvasTex(768, 288, (g, w, h) => {
    g.clearRect(0, 0, w, h)
    g.font = `800 270px ${SIGN_FONT}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.lineJoin = 'round'
    g.strokeStyle = '#f7f2e6'
    g.lineWidth = 16
    g.strokeText(label, w / 2, h / 2 + 14)
    g.fillStyle = color
    g.fillText(label, w / 2, h / 2 + 14)
  })
}

// White monument sign on the walk: four-colour strip, the company and campus, the number,
// who is inside, the way in. Sun-bleached and rain-streaked like every outdoor sign.
const TENANTS = {
  B21: ['Visitor Lobby', 'Badging · Mail Room'],
  B22: ["Fe's Kitchen", 'Fitness · Micro-kitchens'],
  B23: ['Engineering', 'Human Voices · Server Room'],
  B25: ['Facilities', 'Shuttle Dispatch'],
}
// a small line under the first tenant: who the cafeteria is named for (names.md egg, thing b22sign)
const TENANT_NOTE = { B22: 'for Felicidad "Fe" Santos, head chef since 2008' }
function monumentTexture(label) {
  return canvasTex(768, 1024, (g, w, h) => {
    g.fillStyle = '#f4efe2'
    g.fillRect(0, 0, w, h)
    DOTS.forEach((c, i) => {
      g.fillStyle = c
      g.fillRect(i * (w / 4), 0, w / 4, 60)
    })
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#2f2c27'
    g.font = `700 76px ${SIGN_FONT}`
    g.fillText('Logoog', w / 2, 150)
    g.fillStyle = '#5d594f'
    g.font = `600 44px ${SIGN_FONT}`
    g.fillText('BAYSIDE CAMPUS', w / 2, 226)
    g.fillStyle = '#8a857a'
    g.fillRect(80, 282, w - 160, 6)
    g.fillStyle = '#2f2c27'
    g.font = `800 200px ${SIGN_FONT}`
    g.fillText(label, w / 2, 430)
    const lines = TENANTS[label] || []
    g.fillStyle = '#4a463e'
    g.font = `600 46px ${SIGN_FONT}`
    const note = TENANT_NOTE[label]
    lines.forEach((t, i) => g.fillText(t, w / 2, (note ? 574 : 590) + i * (note ? 104 : 62)))
    if (note) {
      g.fillStyle = '#6a665c'
      g.font = `italic 500 30px ${SIGN_FONT}`
      g.fillText(note, w / 2, 624)
    }
    g.fillStyle = '#8a857a'
    g.fillRect(80, 716, w - 160, 6)
    g.fillStyle = '#2f2c27'
    g.font = `700 84px ${SIGN_FONT}`
    g.fillText('ENTRANCE', w / 2, 812)
    g.fillStyle = '#6a665c'
    g.font = `500 36px ${SIGN_FONT}`
    g.fillText('Mountain Park, CA', w / 2, 952)
    // weather: bleaching at the top, rain streaks, dirt creeping up from the plinth
    const rnd = mulberry32(label.charCodeAt(2) * 7 + 3)
    const b = g.createLinearGradient(0, 0, 0, h)
    b.addColorStop(0, 'rgba(250,246,236,0.38)')
    b.addColorStop(0.5, 'rgba(250,246,236,0)')
    b.addColorStop(1, 'rgba(96,84,60,0.3)')
    g.fillStyle = b
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 22; i++) {
      g.fillStyle = `rgba(110,96,70,${0.04 + rnd() * 0.08})`
      g.fillRect(rnd() * w, 50 + rnd() * 200, 4 + rnd() * 10, 200 + rnd() * 700)
    }
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(90,80,60,${0.05 + rnd() * 0.12})`
      g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 4, 2 + rnd() * 4)
    }
  })
}

// Cream metal cladding: panel joints and a little weather.
function panelTexture() {
  const t = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#ece7d9'
    g.fillRect(0, 0, w, h)
    const rnd = mulberry32(77)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '255,250,238' : '150,140,120'},${0.05 + rnd() * 0.08})`
      g.fillRect(i * 128, j * 128, 128, 128)
    }
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(110,95,70,${0.03 + rnd() * 0.05})`
      g.fillRect(rnd() * w, rnd() * h * 0.4, 2 + rnd() * 5, 30 + rnd() * 160)
    }
    g.fillStyle = 'rgba(70,64,54,0.55)'
    for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 3, h)
    for (let j = 0; j < 2; j++) g.fillRect(0, j * 128, w, 3)
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

const PANE_W = 2.0
const PANE_H = 1.7

// Collect every window pane on every building into one instanced mesh.
function usePanes() {
  return useMemo(() => {
    const rnd = mulberry32(42)
    const panes = []
    const frames = []
    const box = (x, y, z, rotY, sx, sy, sz) => frames.push({ x, y, z, rotY, sx, sy, sz })
    for (const b of BUILDINGS) {
      const floors = b.floors
      const faces = [
        { nx: 0, nz: 1, len: b.w, off: b.d / 2 },
        { nx: 0, nz: -1, len: b.w, off: b.d / 2 },
        { nx: 1, nz: 0, len: b.d, off: b.w / 2 },
        { nx: -1, nz: 0, len: b.d, off: b.w / 2 },
      ]
      for (const f of faces) {
        const count = Math.floor((f.len - 1.5) / (PANE_W + 0.25))
        const start = -((count - 1) * (PANE_W + 0.25)) / 2
        const rotY = Math.atan2(f.nx, f.nz)
        const bandLen = count * (PANE_W + 0.25) + 0.1
        const place = (along, out) => [
          b.x + f.nx * (f.off + out) + (f.nz !== 0 ? along : 0),
          b.z + f.nz * (f.off + out) + (f.nx !== 0 ? along : 0),
        ]
        for (let fl = 0; fl < floors; fl++) {
          const yc = fl * FLOOR_H + 1.9
          // sill and head strips
          for (const dy of [-PANE_H / 2 - 0.05, PANE_H / 2 + 0.05]) {
            const [x, z] = place(0, 0.06)
            box(x, yc + dy, z, rotY, bandLen, dy < 0 ? 0.1 : 0.14, dy < 0 ? 0.18 : 0.12)
          }
          // mullions between panes
          for (let i = 0; i <= count; i++) {
            const [x, z] = place(start - (PANE_W + 0.25) / 2 + i * (PANE_W + 0.25), 0.06)
            box(x, yc, z, rotY, 0.12, PANE_H + 0.1, 0.12)
          }
          // deep horizontal sunshade fin above each window band
          {
            const [x, z] = place(0, 0.55)
            box(x, yc + PANE_H / 2 + 0.35, z, rotY, bandLen + 0.6, 0.07, 1.1)
          }
          // a thin transom in the middle of each pane
          {
            const [x, z] = place(0, 0.05)
            box(x, yc + 0.25, z, rotY, bandLen, 0.05, 0.06)
          }
          for (let i = 0; i < count; i++) {
            const along = start + i * (PANE_W + 0.25)
            const y = fl * FLOOR_H + 1.9
            const x = b.x + f.nx * (f.off + 0.03) + (f.nz !== 0 ? along : 0)
            const z = b.z + f.nz * (f.off + 0.03) + (f.nx !== 0 ? along : 0)
            const roll = rnd()
            // broken = black hole, dusty = pale, intact = dark reflective
            const state = roll < 0.18 ? 'broken' : roll < 0.4 ? 'dusty' : 'intact'
            panes.push({ x, y, z, rotY: Math.atan2(f.nx, f.nz), state, tilt: state === 'broken' ? 0 : (rnd() - 0.5) * 0.02 })
          }
        }
      }
    }
    return { panes, frames }
  }, [])
}

const B23_BOX = (() => {
  const b = BUILDINGS.find((x) => x.id === 'B23')
  return [b.x - b.w / 2 - 0.3, b.x + b.w / 2 + 0.3, b.z - b.d / 2 - 0.3, b.z + b.d / 2 + 0.3].map((v) => v.toFixed(2))
})()
function cutB23Glass(sh) {
  sh.uniforms.uLcCut = OFFICE_CUT
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vLcW;')
    .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 lcW = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        lcW = instanceMatrix * lcW;
      #endif
      vLcW = (modelMatrix * lcW).xyz;`)
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vLcW;\nuniform float uLcCut;')
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (uLcCut > 0.5 && vLcW.x > ${B23_BOX[0]} && vLcW.x < ${B23_BOX[1]} && vLcW.z > ${B23_BOX[2]} && vLcW.z < ${B23_BOX[3]}) discard;`)
}

// Where a footbridge door stands in a wall (SkyBridgesFable endDoor) the window band stops: its
// sill, transom, mullions and glass are cut out of the two instanced meshes there, or they would
// run straight across the door (and across the view out of the office's own bridge door).
const DOOR_HOLES = BRIDGES.flatMap((br) => [br.z0, br.z1].map((z) =>
  `(w.x > ${(br.x - 0.92).toFixed(2)} && w.x < ${(br.x + 0.92).toFixed(2)} && w.z > ${(z - 0.45).toFixed(2)} && w.z < ${(z + 0.45).toFixed(2)})`)).join(' || ')
function cutDoorHoles(sh) {
  if (!sh.vertexShader.includes('vLcW')) {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLcW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 lcW = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          lcW = instanceMatrix * lcW;
        #endif
        vLcW = (modelMatrix * lcW).xyz;`)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLcW;')
  }
  sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { vec3 w = vLcW; if (w.y > ${(FLOOR_H - 0.02).toFixed(2)} && w.y < ${(FLOOR_H + 2.7).toFixed(2)} && (${DOOR_HOLES})) discard; }`)
}

function Panes() {
  const { panes, frames } = usePanes()
  const ref = useRef()
  const fref = useRef()
  useLayoutEffect(() => {
    const m = new THREE.Object3D()
    frames.forEach((f, i) => {
      m.position.set(f.x, f.y, f.z)
      m.rotation.set(0, f.rotY, 0)
      m.scale.set(f.sx, f.sy, f.sz)
      m.updateMatrix()
      fref.current.setMatrixAt(i, m.matrix)
    })
    fref.current.instanceMatrix.needsUpdate = true
    fref.current.computeBoundingSphere()
  }, [frames])
  useLayoutEffect(() => {
    const m = new THREE.Object3D()
    const col = new THREE.Color()
    panes.forEach((p, i) => {
      m.position.set(p.x, p.y, p.z)
      m.rotation.set(p.tilt, p.rotY, 0)
      m.updateMatrix()
      ref.current.setMatrixAt(i, m.matrix)
      if (p.state === 'broken') col.set('#0b0c0c')
      else if (p.state === 'dusty') col.set('#cfc7b2')
      else col.set('#86b3a6')
      ref.current.setColorAt(i, col)
    })
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.instanceColor.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [panes])
  return (
    <>
    <instancedMesh ref={fref} args={[undefined, undefined, frames.length]} castShadow receiveShadow>
      <boxGeometry />
      <meshStandardMaterial onBeforeCompile={cutDoorHoles} color="#cfcabb" roughness={0.55} metalness={0.45} />
    </instancedMesh>
    <instancedMesh ref={ref} args={[undefined, undefined, panes.length]} castShadow={false} receiveShadow>
      <planeGeometry args={[PANE_W, PANE_H]} />
      {/* from inside the B23 office this glass would be a wall of painted sky: B23's panes are cut away while OutsideViewFable draws that view */}
      <meshStandardMaterial onBeforeCompile={(sh) => { cutB23Glass(sh); cutDoorHoles(sh) }} map={skyReflection} roughness={0.12} metalness={0.25} side={THREE.DoubleSide} />
    </instancedMesh>
    </>
  )
}

function Vines({ b, rnd, mats }) {
  const h = b.floors * FLOOR_H
  const items = []
  const faces = [
    [0, 1, b.w, b.d / 2],
    [0, -1, b.w, b.d / 2],
    [1, 0, b.d, b.w / 2],
    [-1, 0, b.d, b.w / 2],
  ]
  faces.forEach(([nx, nz, len, off], fi) => {
    const n = 2 + Math.floor(rnd() * 3)
    for (let i = 0; i < n; i++) {
      const along = (rnd() - 0.5) * (len - 3)
      const vh = h * (0.5 + rnd() * 0.5)
      const vw = 2 + rnd() * 3
      const x = b.x + nx * (off + 0.08) + (nz !== 0 ? along : 0)
      const z = b.z + nz * (off + 0.08) + (nx !== 0 ? along : 0)
      // anchor at the top of the wall, hanging down
      items.push(
        <mesh key={`${fi}-${i}`} position={[x, h - vh / 2, z]} rotation={[0, Math.atan2(nx, nz), 0]}>
          <planeGeometry args={[vw, vh]} />
          <primitive object={mats[Math.floor(rnd() * mats.length)]} attach="material" />
        </mesh>,
      )
    }
  })
  return items
}

function Building({ b, wallMat, trimMat, vineMats, seed }) {
  const h = b.floors * FLOOR_H
  const rnd = useMemo(() => mulberry32(seed), [seed])
  const accent = ACCENTS[seed % ACCENTS.length]
  const vines = useMemo(() => <Vines b={b} rnd={rnd} mats={vineMats} />, [b, rnd, vineMats])

  return (
    <group>
      <mesh position={[b.x, h / 2, b.z]} castShadow receiveShadow material={wallMat}>
        <boxGeometry args={[b.w, h, b.d]} />
      </mesh>
      {/* floor slab lines */}
      {Array.from({ length: b.floors }, (_, i) => (
        <mesh key={i} position={[b.x, (i + 1) * FLOOR_H - 0.15, b.z]} material={trimMat} castShadow>
          <boxGeometry args={[b.w + 0.3, 0.3, b.d + 0.3]} />
        </mesh>
      ))}
      <Roof b={b} h={h} kind={b.roof} />
      <StairTower b={b} h={h} accent={accent} />
      <Atrium b={b} h={h} trimMat={trimMat} accent={accent} blade={BLADES[seed % BLADES.length]} />
      {[[-1, -1], [1, 1]].map(([sx, sz], i) => (
        <mesh key={i} position={[b.x + sx * (b.w / 2 + 0.12), h / 2, b.z + sz * (b.d / 2 + 0.12)]} castShadow material={pipeMat}>
          <cylinderGeometry args={[0.08, 0.08, h, 6]} />
        </mesh>
      ))}
      {/* dark plinth course and a parapet cap */}
      <mesh position={[b.x, 0.3, b.z]} material={plinthMat} receiveShadow>
        <boxGeometry args={[b.w + 0.24, 0.6, b.d + 0.24]} />
      </mesh>
      {!b.ruined && (
        <mesh position={[b.x, h + 0.12, b.z]} material={trimMat} castShadow>
          <boxGeometry args={[b.w + 0.5, 0.24, b.d + 0.5]} />
        </mesh>
      )}
      {/* the hung number plate was dropped 12-06 (user: three signs per building is one too many) */}
      {OLD_MODELS && vines}
      {b.ruined && <Ruin b={b} rnd={rnd} wallMat={wallMat} trimMat={trimMat} />}
    </group>
  )
}

const ACCENTS = ['#b5483a', '#3f6f73', '#d29a34', '#5f5a96', '#b5483a']
const BLADES = ['#5f5a96', '#d29a34', '#b5483a', '#3f6f73', '#d29a34']
const pipeMat = new THREE.MeshStandardMaterial({ color: '#6a5446', roughness: 0.7, metalness: 0.5 })
const doorGlass = new THREE.MeshStandardMaterial({ color: '#6d8c92', map: skyReflection, roughness: 0.1, metalness: 0.3, emissive: '#ffffff', emissiveMap: skyReflection, emissiveIntensity: 0.15 })
const frameMat = new THREE.MeshStandardMaterial({ color: '#efe7d4', roughness: 0.7 })
const landingMat = new THREE.MeshStandardMaterial({ color: '#c9c2b0', roughness: 0.95 })
const plinthMat = new THREE.MeshStandardMaterial({ color: '#5f574f', roughness: 1 })
const matMat = new THREE.MeshStandardMaterial({ color: '#3a3430', roughness: 1 })

const roofMat = new THREE.MeshStandardMaterial({ color: '#9aa6ad', metalness: 0.55, roughness: 0.45 })
// Fe's Kitchen: glass you can see the dark dining room through
const seeGlass = new THREE.MeshStandardMaterial({ color: '#1d3236', roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.34, depthWrite: false })
const OLD_FE = typeof location !== 'undefined' && new URLSearchParams(location.search).has('oldmodels')
// ...and the lobby's glass box and its steel grid are cut away behind that door (world space)
function cutFeDoor(sh) {
  if (!sh.vertexShader.includes('vLcW')) {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLcW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 lcW = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          lcW = instanceMatrix * lcW;
        #endif
        vLcW = (modelMatrix * lcW).xyz;`)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLcW;')
  }
  sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (vLcW.x > ${FE_HOLE[0].toFixed(2)} && vLcW.x < ${FE_HOLE[1].toFixed(2)} && vLcW.z > ${FE_HOLE[2].toFixed(2)} && vLcW.z < ${FE_HOLE[3].toFixed(2)} && vLcW.y < ${FE_HOLE[4].toFixed(2)}) discard;`)
}
const atriumGlass = new THREE.MeshStandardMaterial({ color: '#8fabae', map: skyReflection, roughness: 0.08, metalness: 0.35, emissive: '#ffffff', emissiveMap: skyReflection, emissiveIntensity: 0.22 })
const steel = new THREE.MeshStandardMaterial({ color: '#f1ede2', roughness: 0.55, metalness: 0.3 })

// Standing-seam metal roof: a shallow barrel vault (or a single-pitch shed)
// that overhangs the walls, the signature of early-90s Valley campuses.
function Roof({ b, h, kind = 'vault' }) {
  if (b.ruined) return null
  return <RoofShape b={b} h={h} kind={kind} />
}

function RoofShape({ b, h, kind }) {
  const geo = useMemo(() => {
    const alongZ = b.d >= b.w
    const span = (alongZ ? b.w : b.d) + 2.4
    const len = (alongZ ? b.d : b.w) + 2.4
    const shape = new THREE.Shape()
    if (kind === 'shed') {
      shape.moveTo(-span / 2, 0)
      shape.lineTo(span / 2, 0)
      shape.lineTo(span / 2, 3.2)
      shape.lineTo(-span / 2, 0.6)
    } else {
      const rise = Math.min(3.2, span * 0.14)
      const R = (span * span) / 4 / (2 * rise) + rise / 2
      const half = Math.asin(span / 2 / R)
      shape.moveTo(-span / 2, 0)
      shape.absarc(0, rise - R, R, Math.PI / 2 + half, Math.PI / 2 - half, true)
      shape.lineTo(-span / 2, 0)
    }
    const g = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false, curveSegments: 24 })
    g.translate(0, 0, -len / 2)
    if (!alongZ) g.rotateY(Math.PI / 2)
    // planar UVs along the length so the seams run down the slope
    const tex = seamTexture()
    tex.repeat.set(len / 1.2, 1)
    return { g, tex }
  }, [b, kind])
  const mat = useMemo(() => {
    const m = roofMat.clone()
    m.map = geo.tex
    return m
  }, [geo])
  return <mesh geometry={geo.g} material={mat} position={[b.x, h, b.z]} castShadow receiveShadow />
}

// Tall coloured stair tower on the back corner, rising above the roof.
function StairTower({ b, h, accent }) {
  if (b.ruined) return null
  const sx = b.x === 0 ? 1 : Math.sign(b.x)
  const x = b.x + sx * (b.w / 2 - 1.4)
  const z = b.z - (b.d / 2 - 1.4)
  const th = h + 3.2
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, th / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.6, th, 3.6]} />
        <meshStandardMaterial color={accent} roughness={0.9} />
      </mesh>
      {/* tall slot window */}
      <mesh position={[sx * 1.81, th / 2 + 0.5, 0]} rotation={[0, sx * Math.PI / 2, 0]} material={atriumGlass}>
        <planeGeometry args={[0.7, th - 3]} />
      </mesh>
      <mesh position={[0, th + 0.1, 0]} castShadow material={steel}>
        <boxGeometry args={[4.0, 0.2, 4.0]} />
      </mesh>
      <TowerNumeral b={b} th={th} accent={accent} sx={sx} />
    </group>
  )
}

// The building's number, three metres tall, on the tower faces you see from the plaza.
function TowerNumeral({ b, th, accent, sx }) {
  const tex = useMemo(() => numeralTexture(b.label, accent), [b.label, accent])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: '#fff', emissiveMap: tex, emissiveIntensity: 0.18 }), [tex])
  const y = th - 1.75
  return (
    <>
      <mesh position={[-sx * 1.81, y, 0]} rotation={[0, (-sx * Math.PI) / 2, 0]} material={mat}>
        <planeGeometry args={[2.9, 2.9]} />
      </mesh>
      <mesh position={[0, y, 1.81]} material={mat}>
        <planeGeometry args={[2.9, 2.9]} />
      </mesh>
    </>
  )
}

// Number plate on the wall beside the entrance, where the small label used to be.
function Signage({ b, h, accent }) {
  const tex = useMemo(() => plateTexture(b.label, accent), [b.label, accent])
  const front = b.x === 0
  const pos = front ? [b.x + 7.6, 0, b.z + b.d / 2 + 0.09] : [b.x - Math.sign(b.x) * (b.w / 2 + 0.09), 0, b.z + 7.4]
  const rot = front ? 0 : b.x > 0 ? -Math.PI / 2 : Math.PI / 2
  const y = Math.min(h - 1.6, FLOOR_H + 1.45)
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <mesh position={[0, y, -0.03]} castShadow>
        <boxGeometry args={[4.5, 2.3, 0.1]} />
        <meshStandardMaterial color="#bdb8ab" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh position={[0, y, 0.03]}>
        <planeGeometry args={[4.3, 2.15]} />
        <meshStandardMaterial map={tex} roughness={0.85} emissive="#fff" emissiveMap={tex} emissiveIntensity={0.2} />
      </mesh>
    </group>
  )
}

// The way in, Googleplex fashion: a thin white steel canopy on slim columns
// with tie rods back to the lobby, the number in free-standing letters on its
// edge, glass doors in pale frames, and a white monument sign on the walk.
// Local space: origin on the atrium's front face at ground level, +z = outward.
// The badge reader on B23's door frame (script 3-lobby): dark in chapters 1 and 2; from chapter 3 its
// little display is lit amber: it asked the deleted directory who you are until it hit its retry limit,
// then failed safe and released the door.
const readerMat = new THREE.MeshStandardMaterial({ color: '#23282a', roughness: 0.6 })
function B23Reader() {
  const lit = useGame((s) => s.chapter >= 3)
  return (
    <group position={[2.3, 1.28, 0.19]}>
      <mesh material={readerMat} castShadow>
        <boxGeometry args={[0.17, 0.3, 0.05]} />
      </mesh>
      <mesh position={[0, -0.07, 0.027]}>
        <planeGeometry args={[0.09, 0.09]} />
        <meshStandardMaterial color="#343b3d" roughness={0.4} />
      </mesh>
      {lit ? (
        <Decal art="failSafe" p={[0, 0.075, 0.028]} s={[0.15, 0.056]} glow={1.6} />
      ) : (
        <mesh position={[0, 0.075, 0.027]}>
          <planeGeometry args={[0.15, 0.056]} />
          <meshStandardMaterial color="#0c0e0f" roughness={0.3} />
        </mesh>
      )}
      <mesh position={[0.06, 0.125, 0.027]}>
        <circleGeometry args={[0.007, 8]} />
        <meshBasicMaterial color={lit ? '#ffb43a' : '#2a1d1a'} toneMapped={false} />
      </mesh>
    </group>
  )
}

function Entrance({ b, accent, width }) {
  const letters = useMemo(() => lettersTexture(b.label, accent), [b.label, accent])
  const monument = useMemo(() => monumentTexture(b.label), [b.label])
  const lettersMat = useMemo(() => new THREE.MeshStandardMaterial({ map: letters, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, emissive: '#fff', emissiveMap: letters, emissiveIntensity: 0.3 }), [letters])
  const monumentMat = useMemo(() => new THREE.MeshStandardMaterial({ map: monument, roughness: 0.85, emissive: '#fff', emissiveMap: monument, emissiveIntensity: 0.22 }), [monument])
  const W = 6.4 // canopy width
  const D = 3.0 // canopy depth
  const CY = 3.15
  const side = b.id === 'B23' ? -1 : 1
  const fe = b.id === 'B22' && !OLD_FE
  return (
    <group>
      {/* landing and mat */}
      <mesh position={[0, 0.07, D / 2 + 0.1]} material={landingMat} receiveShadow>
        <boxGeometry args={[W + 0.6, 0.14, D + 0.8]} />
      </mesh>
      <mesh position={[0, 0.146, 1.0]} rotation={[-Math.PI / 2, 0, 0]} material={matMat}>
        <planeGeometry args={[2.6, 1.1]} />
      </mesh>
      {/* canopy: steel frame, a glass infill, lifted a little at the outer edge */}
      <group position={[0, CY, 0]} rotation={[-0.07, 0, 0]}>
        <mesh position={[0, 0, D / 2]} material={atriumGlass} castShadow>
          <boxGeometry args={[W - 0.2, 0.05, D - 0.2]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (W / 2), 0, D / 2]} material={steel} castShadow>
            <boxGeometry args={[0.14, 0.2, D + 0.1]} />
          </mesh>
        ))}
        {[0.05, D].map((z) => (
          <mesh key={z} position={[0, 0, z]} material={steel} castShadow>
            <boxGeometry args={[W + 0.14, 0.2, 0.14]} />
          </mesh>
        ))}
        {[-1.6, 0, 1.6].map((x) => (
          <mesh key={x} position={[x, 0, D / 2]} material={steel}>
            <boxGeometry args={[0.07, 0.12, D]} />
          </mesh>
        ))}
        {/* the number, in letters standing on the front beam */}
        <mesh position={[0, 0.62, D + 0.02]} material={lettersMat}>
          <planeGeometry args={[2.75, 1.03]} />
        </mesh>
      </group>
      {/* slim columns and tie rods */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * (W / 2), (CY + 0.2) / 2, D - 0.1]} material={steel} castShadow>
            <cylinderGeometry args={[0.07, 0.07, CY + 0.2, 8]} />
          </mesh>
          <mesh position={[s * (W / 2), CY + 1.1, D / 2]} rotation={[-Math.atan2(D - 0.3, 2.0), 0, 0]} material={steel}>
            <cylinderGeometry args={[0.025, 0.025, Math.hypot(D - 0.3, 2.0), 5]} />
          </mesh>
        </group>
      ))}
      {/* door wall: pale frame, transom, two leaves, one a little open */}
      {fe ? (
        // Fe's Kitchen (2-2b): the same door wall as a real frame, so the glass can be looked through
        <group>
          <mesh position={[0, 2.775, 0.1]} material={frameMat} castShadow>
            <boxGeometry args={[4.8, 0.65, 0.16]} />
          </mesh>
          {[-2.3, -1.46, 1.46, 2.3].map((x) => (
            <mesh key={x} position={[x, 1.225, 0.1]} material={frameMat} castShadow>
              <boxGeometry args={[Math.abs(x) > 2 ? 0.2 : 0.1, 2.45, 0.16]} />
            </mesh>
          ))}
          <mesh position={[0, 0.17, 0.1]} material={frameMat}>
            <boxGeometry args={[4.8, 0.06, 0.16]} />
          </mesh>
          <FeKitchenDoor />
        </group>
      ) : (
        <mesh position={[0, 1.55, 0.1]} material={frameMat} castShadow>
          <boxGeometry args={[4.8, 3.1, 0.16]} />
        </mesh>
      )}
      <mesh position={[0, 2.72, 0.19]} material={doorGlass}>
        <planeGeometry args={[4.4, 0.5]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.85, 1.3, 0.19]} material={fe ? seeGlass : doorGlass}>
          <planeGeometry args={[0.7, 2.3]} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.42, 0, 0.2]} rotation={[0, s === side && !fe ? -s * 0.22 : 0, 0]}>
          <group position={[-s * 0.71, 0, 0]}>
            {fe ? (
              // locked shut, and a frame rather than a slab: stiles and rails round clear glass
              <group>
                {[-0.62, 0.62].map((x) => (
                  <mesh key={x} position={[x, 1.3, 0.03]} material={frameMat} castShadow>
                    <boxGeometry args={[0.14, 2.5, 0.07]} />
                  </mesh>
                ))}
                {[[0.175, 0.25], [2.475, 0.15]].map(([y, hh]) => (
                  <mesh key={y} position={[0, y, 0.03]} material={frameMat}>
                    <boxGeometry args={[1.1, hh, 0.07]} />
                  </mesh>
                ))}
              </group>
            ) : (
              <mesh position={[0, 1.3, 0.03]} material={frameMat} castShadow>
                <boxGeometry args={[1.38, 2.5, 0.07]} />
              </mesh>
            )}
            <mesh position={[0, 1.35, fe ? 0.04 : 0.07]} material={fe ? seeGlass : doorGlass}>
              <planeGeometry args={[1.1, 2.1]} />
            </mesh>
            <mesh position={[0, 1.1, 0.12]} material={steel}>
              <boxGeometry args={[1.0, 0.07, 0.06]} />
            </mesh>
            {s !== (fe ? -side : side) && <Decal art="tailgate" p={[0, 1.62, 0.085]} s={[0.36, 0.36]} glow={0.2} />}
          </group>
        </group>
      ))}
      {b.id === 'B23' && !OLD_FE && <B23Reader />}
      {/* monument sign beside the walk, clear of everything */}
      <group position={[side * (W / 2 + 1.5), 0, D + 0.4]} rotation={[0, -side * 0.18, 0]}>
        <mesh position={[0, 0.14, 0]} material={plinthMat} castShadow>
          <boxGeometry args={[1.7, 0.28, 0.6]} />
        </mesh>
        <mesh position={[0, 1.24, 0]} material={frameMat} castShadow>
          <boxGeometry args={[1.5, 1.95, 0.26]} />
        </mesh>
        {[1, -1].map((s) => (
          <mesh key={s} position={[0, 1.24, s * 0.135]} rotation={[0, s > 0 ? 0 : Math.PI, 0]} material={monumentMat}>
            <planeGeometry args={[1.42, 1.89]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

// Full-height glass atrium with a white steel grid: the lobby and entrance.
function Atrium({ b, h, trimMat, accent, blade }) {
  const a = atriumOf(b)
  const grid = useMemo(() => {
    if (!a) return []
    const out = []
    const ah = h + 1.2
    const front = a.nx !== 0 ? a.d : a.w // width of the face looking away from the building
    const side = a.nx !== 0 ? a.w : a.d
    // three outer faces: front, and the two sides
    const faces = [
      { n: [a.nx, a.nz], len: front, off: a.nx !== 0 ? a.w / 2 : a.d / 2 },
      { n: [a.nz, a.nx], len: side, off: front / 2 },
      { n: [-a.nz, -a.nx], len: side, off: front / 2 },
    ]
    for (const f of faces) {
      const rotY = Math.atan2(f.n[0], f.n[1])
      // along-face direction
      const ux = Math.abs(f.n[1])
      const uz = Math.abs(f.n[0])
      const cols = Math.round(f.len / 1.5)
      for (let i = 0; i <= cols; i++) {
        const t = -f.len / 2 + (i * f.len) / cols
        out.push({ x: a.x + f.n[0] * (f.off + 0.04) + ux * t, y: ah / 2, z: a.z + f.n[1] * (f.off + 0.04) + uz * t, rotY, sx: 0.16, sy: ah, sz: 0.2 })
      }
      for (let y = 0; y <= ah; y += FLOOR_H / 2) {
        out.push({ x: a.x + f.n[0] * (f.off + 0.04), y, z: a.z + f.n[1] * (f.off + 0.04), rotY, sx: f.len, sy: 0.13, sz: 0.18 })
      }
    }
    return out
  }, [a, h])
  const ref = useRef()
  useLayoutEffect(() => {
    if (!ref.current || !grid.length) return
    const m = new THREE.Object3D()
    grid.forEach((g, i) => {
      m.position.set(g.x, g.y, g.z)
      m.rotation.set(0, g.rotY, 0)
      m.scale.set(g.sx, g.sy, g.sz)
      m.updateMatrix()
      ref.current.setMatrixAt(i, m.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [grid])
  const glass = useMemo(() => {
    const t = lobbyReflection.clone()
    t.wrapT = THREE.RepeatWrapping
    t.repeat.set(1, Math.max(1, Math.round((h + 1.2) / (FLOOR_H / 2))))
    t.needsUpdate = true
    const m = new THREE.MeshStandardMaterial({ color: '#9fc0b4', map: t, roughness: 0.1, metalness: 0.3, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.1 })
    if (b.id === 'B22' && !OLD_FE) m.onBeforeCompile = cutFeDoor
    return m
  }, [h, b.id])
  const gridMat = useMemo(() => {
    if (b.id !== 'B22' || OLD_FE) return steel
    const m = steel.clone()
    m.onBeforeCompile = cutFeDoor
    return m
  }, [b.id])
  const bladeMat = useMemo(() => new THREE.MeshStandardMaterial({ color: blade, roughness: 0.95 }), [blade])
  if (!a) return null
  const ah = h + 1.2
  const bh = h + 2.8
  const rot = a.nx !== 0 ? (a.nx > 0 ? Math.PI / 2 : -Math.PI / 2) : 0
  const frontOff = a.nx !== 0 ? a.w / 2 : a.d / 2
  return (
    <group>
      <mesh position={[a.x, ah / 2, a.z]} material={glass} castShadow receiveShadow>
        <boxGeometry args={[a.w, ah, a.d]} />
      </mesh>
      {/* coloured stucco blade wall slicing past the lobby and above the roof */}
      {a.nx !== 0 ? (
        <mesh position={[a.x - a.nx * 1.6, bh / 2, a.z - a.d / 2 - 0.3]} material={bladeMat} castShadow receiveShadow>
          <boxGeometry args={[a.w + 4.2, bh, 0.55]} />
        </mesh>
      ) : (
        <mesh position={[a.x + a.w / 2 + 0.3, bh / 2, a.z - 1.6]} material={bladeMat} castShadow receiveShadow>
          <boxGeometry args={[0.55, bh, a.d + 4.2]} />
        </mesh>
      )}
      <instancedMesh ref={ref} args={[undefined, gridMat, grid.length]} castShadow>
        <boxGeometry />
      </instancedMesh>
      {/* sloped glass roof leaning back onto the building */}
      <mesh position={[a.x, ah + 0.6, a.z]} rotation={a.nx !== 0 ? [0, 0, -a.nx * 0.28] : [0.28, 0, 0]} castShadow material={steel}>
        <boxGeometry args={[a.w + 0.6, 0.18, a.d + 0.6]} />
      </mesh>
      <group position={[a.x + a.nx * frontOff, 0, a.z + a.nz * frontOff]} rotation={[0, rot, 0]}>
        <Entrance b={b} accent={accent} width={a.nx !== 0 ? a.d : a.w} />
      </group>
    </group>
  )
}

// Enclosed glass sky bridges on the second floor.
function SkyBridgesGlass() {
  return BRIDGES.map((br, i) => {
    const len = Math.abs(br.z1 - br.z0)
    const z = (br.z0 + br.z1) / 2
    const y = FLOOR_H + 1.6
    return (
      <group key={i} position={[br.x, y, z]}>
        <mesh material={atriumGlass} castShadow receiveShadow>
          <boxGeometry args={[2.8, 3.0, len]} />
        </mesh>
        <mesh position={[0, -1.6, 0]} material={steel} castShadow>
          <boxGeometry args={[3.2, 0.3, len]} />
        </mesh>
        <mesh position={[0, 1.6, 0]} material={steel} castShadow>
          <boxGeometry args={[3.2, 0.25, len]} />
        </mesh>
        {Array.from({ length: Math.floor(len / 1.6) + 1 }, (_, k) => (
          <mesh key={k} position={[0, 0, -len / 2 + k * 1.6]} material={steel}>
            <boxGeometry args={[2.95, 3.0, 0.1]} />
          </mesh>
        ))}
      </group>
    )
  })
}

// A partly collapsed corner: tilted roof slab and rubble.
function Ruin({ b, rnd, wallMat, trimMat }) {
  const h = b.floors * FLOOR_H
  const rubble = useMemo(() => {
    const arr = []
    for (let i = 0; i < 26; i++) {
      const s = 0.3 + rnd() * 1.2
      arr.push({
        p: [b.x - b.w / 2 - 1 - rnd() * 5, s / 2, b.z - b.d / 2 + rnd() * b.d],
        r: [rnd() * 3, rnd() * 3, rnd() * 3],
        s,
      })
    }
    return arr
  }, [b, rnd])
  return (
    <group>
      <mesh position={[b.x - b.w / 2 - 2.2, h * 0.45, b.z]} rotation={[0.1, 0.05, -0.55]} castShadow receiveShadow material={trimMat}>
        <boxGeometry args={[6, 0.4, b.d * 0.9]} />
      </mesh>
      {rubble.map((r, i) => (
        <mesh key={i} position={r.p} rotation={r.r} castShadow receiveShadow material={i % 3 ? wallMat : trimMat}>
          <boxGeometry args={[r.s, r.s * 0.6, r.s * 0.8]} />
        </mesh>
      ))}
    </group>
  )
}

function BuildingsFable() {
  const wallMat = useMemo(() => {
    const t = panelTexture()
    t.repeat.set(3, 3)
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, metalness: 0.15 })
  }, [])
  const trimMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#bdb7a8', roughness: 0.6, metalness: 0.35 }), [])
  const vineMats = useMemo(
    () =>
      [1, 2, 3, 4].map(
        (s) =>
          new THREE.MeshStandardMaterial({
            map: vineTexture(s),
            alphaTest: 0.4,
            transparent: false,
            side: THREE.DoubleSide,
            roughness: 1,
          }),
      ),
    [],
  )
  return (
    <group>
      {BUILDINGS.map((b, i) => (
        <Building key={b.id} b={b} seed={100 + i} wallMat={wallMat} trimMat={trimMat} vineMats={vineMats} />
      ))}
      <Panes />
      {!OLD_MODELS && <BuildingVines floorH={FLOOR_H} />}
      {OLD_BRIDGES ? <SkyBridgesGlass /> : <SkyBridges />}
    </group>
  )
}

export function Buildings() {
  return OLD_MODELS ? <BuildingsOld /> : <BuildingsFable />
}
