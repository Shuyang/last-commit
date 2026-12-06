import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { atriumOf, BRIDGES, BUILDINGS, FLOOR_H } from './layout.js'
import { PALETTE } from '../palette.js'
import { mulberry32 } from './random.js'
import { labelTexture, seamTexture, vineTexture, wallTexture } from './textures.js'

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
      else if (p.state === 'dusty') col.set('#a09a88')
      else col.set(PALETTE.glass)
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
      <meshStandardMaterial color="#5b544c" roughness={0.6} metalness={0.4} />
    </instancedMesh>
    <instancedMesh ref={ref} args={[undefined, undefined, panes.length]} castShadow={false} receiveShadow>
      <planeGeometry args={[PANE_W, PANE_H]} />
      <meshStandardMaterial roughness={0.12} metalness={0.25} side={THREE.DoubleSide} />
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
  const label = useMemo(() => labelTexture(b.label), [b.label])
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
      <StairTower b={b} h={h} accent={ACCENTS[seed % ACCENTS.length]} />
      <Atrium b={b} h={h} trimMat={trimMat} />
      {[[-1, -1], [1, 1]].map(([sx, sz], i) => (
        <mesh key={i} position={[b.x + sx * (b.w / 2 + 0.12), h / 2, b.z + sz * (b.d / 2 + 0.12)]} castShadow material={pipeMat}>
          <cylinderGeometry args={[0.08, 0.08, h, 6]} />
        </mesh>
      ))}
      {/* building number by the door, facing the plaza side */}
      <mesh
        position={b.x === 0 ? [b.x + 6.2, 3.0, b.z + b.d / 2 + 0.05] : [b.x - Math.sign(b.x) * (b.w / 2 + 0.05), 3.0, b.z + 6.2]}
        rotation={[0, b.x === 0 ? 0 : b.x > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}
      >
        <planeGeometry args={[1.6, 0.8]} />
        <meshStandardMaterial map={label} roughness={0.8} />
      </mesh>
      {vines}
      {b.ruined && <Ruin b={b} rnd={rnd} wallMat={wallMat} trimMat={trimMat} />}
    </group>
  )
}

const ACCENTS = ['#b5583a', '#3f6f73', '#c99a3e', '#7a5a7a', '#a8503a']
const pipeMat = new THREE.MeshStandardMaterial({ color: '#6a5446', roughness: 0.7, metalness: 0.5 })
const doorGlass = new THREE.MeshStandardMaterial({ color: '#1d2628', roughness: 0.1, metalness: 0.3 })

const roofMat = new THREE.MeshStandardMaterial({ color: '#9aa6ad', metalness: 0.55, roughness: 0.45 })
const atriumGlass = new THREE.MeshStandardMaterial({ color: '#2f4448', roughness: 0.08, metalness: 0.35 })
const steel = new THREE.MeshStandardMaterial({ color: '#d9d4c8', roughness: 0.5, metalness: 0.5 })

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
    </group>
  )
}

// Full-height glass atrium with a white steel grid: the lobby and entrance.
function Atrium({ b, h, trimMat }) {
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
        out.push({ x: a.x + f.n[0] * (f.off + 0.04) + ux * t, y: ah / 2, z: a.z + f.n[1] * (f.off + 0.04) + uz * t, rotY, sx: 0.1, sy: ah, sz: 0.14 })
      }
      for (let y = 0; y <= ah; y += FLOOR_H / 2) {
        out.push({ x: a.x + f.n[0] * (f.off + 0.04), y, z: a.z + f.n[1] * (f.off + 0.04), rotY, sx: f.len, sy: 0.08, sz: 0.12 })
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
  if (!a) return null
  const ah = h + 1.2
  const rot = a.nx !== 0 ? (a.nx > 0 ? Math.PI / 2 : -Math.PI / 2) : 0
  const frontOff = a.nx !== 0 ? a.w / 2 : a.d / 2
  return (
    <group>
      <mesh position={[a.x, ah / 2, a.z]} material={atriumGlass} castShadow receiveShadow>
        <boxGeometry args={[a.w, ah, a.d]} />
      </mesh>
      <instancedMesh ref={ref} args={[undefined, steel, grid.length]} castShadow />
      {/* sloped glass roof leaning back onto the building */}
      <mesh position={[a.x, ah + 0.6, a.z]} rotation={a.nx !== 0 ? [0, 0, -a.nx * 0.28] : [0.28, 0, 0]} castShadow material={steel}>
        <boxGeometry args={[a.w + 0.6, 0.18, a.d + 0.6]} />
      </mesh>
      {/* doors on the front face */}
      <group position={[a.x + a.nx * (frontOff + 0.12), 0, a.z + a.nz * (frontOff + 0.12)]} rotation={[0, rot, 0]}>
        <mesh position={[0, 1.3, 0]} material={doorGlass}>
          <planeGeometry args={[2.8, 2.6]} />
        </mesh>
        <mesh position={[0, 2.75, 0.6]} castShadow receiveShadow material={trimMat}>
          <boxGeometry args={[4.2, 0.2, 1.4]} />
        </mesh>
      </group>
    </group>
  )
}

// Enclosed glass sky bridges on the second floor.
function SkyBridges() {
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

export function Buildings() {
  const wallMat = useMemo(() => {
    const t = wallTexture()
    t.repeat.set(4, 2)
    return new THREE.MeshStandardMaterial({ map: t, color: PALETTE.wall, roughness: 0.92 })
  }, [])
  const trimMat = useMemo(() => new THREE.MeshStandardMaterial({ color: PALETTE.trim, roughness: 0.95 }), [])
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
      <SkyBridges />
    </group>
  )
}
