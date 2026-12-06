import { useMemo } from 'react'
import * as THREE from 'three'
import { DINO } from './layout.js'
import { mulberry32 } from './random.js'
import { plaqueTexture, signaturesTexture, stripesTexture } from './textures.js'

// 老丹: a weathered cast dinosaur skeleton on a concrete plinth, with a party
// hat, faded plastic flamingos and a lot of signatures on the back.
// Built from primitives: replace with a glTF model later.

const bone = new THREE.MeshStandardMaterial({ color: '#d8ccb0', roughness: 0.85 })
const boneDark = new THREE.MeshStandardMaterial({ color: '#b9a98a', roughness: 0.9 })
const moss = new THREE.MeshStandardMaterial({ color: '#6c7a3a', roughness: 1 })
const concrete = new THREE.MeshStandardMaterial({ color: '#a7a397', roughness: 0.95 })
const hole = new THREE.MeshStandardMaterial({ color: '#2a241c', roughness: 1 })
const pink = new THREE.MeshStandardMaterial({ color: '#e7a9b3', roughness: 0.55 })
const pinkFaded = new THREE.MeshStandardMaterial({ color: '#efc9c6', roughness: 0.6 })
const black = new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: 0.6 })

const UP = new THREE.Vector3(0, 1, 0)

// A cylinder from a to b (local coords).
function Bone({ a, b, r = 0.12, mat = bone }) {
  const { pos, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a)
    const vb = new THREE.Vector3(...b)
    const d = vb.clone().sub(va)
    return {
      pos: va.clone().add(vb).multiplyScalar(0.5),
      quat: new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()),
      len: d.length(),
    }
  }, [a, b])
  return (
    <group position={pos} quaternion={quat}>
      <mesh material={mat} castShadow receiveShadow>
        <cylinderGeometry args={[r * 0.8, r, len, 7]} />
      </mesh>
      <mesh material={mat} position={[0, len / 2, 0]} castShadow>
        <sphereGeometry args={[r * 1.25, 8, 6]} />
      </mesh>
    </group>
  )
}

function Skeleton() {
  // Spine control points, tail tip (+x) to head (-x). Units: metres above plinth top.
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(6.2, 0.9, 0.6),
        new THREE.Vector3(4.6, 1.9, 0.3),
        new THREE.Vector3(2.6, 3.0, 0),
        new THREE.Vector3(0.6, 3.5, 0),
        new THREE.Vector3(-1.4, 3.6, 0),
        new THREE.Vector3(-2.6, 3.9, 0),
        new THREE.Vector3(-3.3, 4.6, 0),
      ]),
    [],
  )
  const vertebrae = useMemo(() => {
    const out = []
    const n = 34
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const p = curve.getPoint(t)
      const tan = curve.getTangent(t)
      const thick = t < 0.35 ? 0.08 + t * 0.4 : 0.22
      out.push({ p, tan, thick, spine: t > 0.25 && t < 0.9 ? 0.25 + (1 - Math.abs(t - 0.6) * 2) * 0.3 : 0.1 })
    }
    return out
  }, [curve])
  // ribs hang between hips (x≈0.6) and shoulders (x≈-2.4)
  const ribs = useMemo(() => {
    const out = []
    for (let i = 0; i < 9; i++) {
      const t = 0.55 + i * 0.04
      const p = curve.getPoint(t)
      const size = 0.55 + Math.sin((i / 8) * Math.PI) * 0.45
      out.push({ p, size })
    }
    return out
  }, [curve])

  return (
    <group>
      {vertebrae.map((v, i) => (
        <group key={i} position={v.p} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), v.tan)}>
          <mesh material={i % 2 ? bone : boneDark} castShadow>
            <boxGeometry args={[0.16, v.thick * 1.4, v.thick * 1.4]} />
          </mesh>
          <mesh material={bone} position={[0, v.thick + v.spine / 2, 0]} castShadow>
            <boxGeometry args={[0.06, v.spine, 0.08]} />
          </mesh>
        </group>
      ))}
      {ribs.map((r, i) => (
        <mesh key={i} position={[r.p.x, r.p.y - r.size * 0.9, r.p.z]} rotation={[0, Math.PI / 2, Math.PI]} material={bone} castShadow>
          <torusGeometry args={[r.size * 0.9, 0.04, 5, 14, Math.PI]} />
        </mesh>
      ))}
      {/* pelvis */}
      <mesh position={[0.5, 3.1, 0]} rotation={[0, 0, 0.2]} material={boneDark} castShadow>
        <boxGeometry args={[1.5, 0.7, 0.9]} />
      </mesh>
      {/* legs: femur, shin, foot, both sides */}
      {[0.5, -0.5].map((z, i) => (
        <group key={z}>
          <Bone a={[0.5, 3.0, z]} b={[0.9 - i * 0.3, 1.7, z * 1.1]} r={0.17} />
          <Bone a={[0.9 - i * 0.3, 1.7, z * 1.1]} b={[0.2 - i * 0.2, 0.35, z * 1.1]} r={0.13} />
          <Bone a={[0.2 - i * 0.2, 0.35, z * 1.1]} b={[-0.6 - i * 0.2, 0.08, z * 1.15]} r={0.09} />
          <Bone a={[0.2 - i * 0.2, 0.35, z * 1.1]} b={[-0.5 - i * 0.2, 0.08, z * 1.5]} r={0.06} />
        </group>
      ))}
      {/* the famously tiny arms */}
      {[0.35, -0.35].map((z) => (
        <group key={z}>
          <Bone a={[-2.4, 3.4, z]} b={[-2.6, 2.95, z * 1.3]} r={0.05} />
          <Bone a={[-2.6, 2.95, z * 1.3]} b={[-2.9, 2.95, z * 1.3]} r={0.04} />
        </group>
      ))}
      <Skull />
      {/* moss creeping up the legs and tail */}
      <mesh position={[0.25, 0.2, 0.55]} material={moss} scale={[0.4, 0.25, 0.35]}>
        <icosahedronGeometry args={[1, 0]} />
      </mesh>
      <mesh position={[5.6, 1.2, 0.5]} material={moss} scale={[0.35, 0.18, 0.25]}>
        <icosahedronGeometry args={[1, 0]} />
      </mesh>
    </group>
  )
}

function Skull() {
  const hat = useMemo(() => stripesTexture(), [])
  const teeth = useMemo(() => {
    const out = []
    for (let i = 0; i < 8; i++) {
      for (const z of [-0.22, 0.22]) out.push([-0.9 + i * 0.13, -0.28, z])
    }
    return out
  }, [])
  return (
    <group position={[-3.6, 4.9, 0]} rotation={[0, 0, -0.12]}>
      {/* cranium + snout */}
      <mesh material={bone} castShadow>
        <boxGeometry args={[1.0, 0.75, 0.6]} />
      </mesh>
      <mesh position={[-0.75, -0.08, 0]} material={bone} castShadow>
        <boxGeometry args={[0.8, 0.5, 0.48]} />
      </mesh>
      {/* eye sockets and the big window behind them */}
      {[0.31, -0.31].map((z) => (
        <group key={z}>
          <mesh position={[-0.12, 0.12, z]} material={hole}>
            <boxGeometry args={[0.2, 0.2, 0.02]} />
          </mesh>
          <mesh position={[0.28, -0.05, z]} material={hole}>
            <boxGeometry args={[0.3, 0.35, 0.02]} />
          </mesh>
        </group>
      ))}
      {/* lower jaw, slightly open */}
      <mesh position={[-0.55, -0.48, 0]} rotation={[0, 0, 0.18]} material={boneDark} castShadow>
        <boxGeometry args={[1.4, 0.16, 0.46]} />
      </mesh>
      {teeth.map((p, i) => (
        <mesh key={i} position={p} rotation={[Math.PI, 0, 0]} material={bone}>
          <coneGeometry args={[0.035, 0.14, 4]} />
        </mesh>
      ))}
      {/* party hat, tilted, faded */}
      <group position={[0.05, 0.62, 0.05]} rotation={[0.25, 0, 0.3]}>
        <mesh castShadow>
          <coneGeometry args={[0.24, 0.6, 14, 1, true]} />
          <meshStandardMaterial map={hat} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.32, 0]} castShadow>
          <icosahedronGeometry args={[0.07, 0]} />
          <meshStandardMaterial color="#e6d9b8" roughness={1} />
        </mesh>
      </group>
    </group>
  )
}

function Flamingo({ position, rotation = 0, tipped = false, faded = false }) {
  const mat = faded ? pinkFaded : pink
  return (
    <group position={position} rotation={tipped ? [Math.PI / 2 - 0.15, rotation, 0] : [0, rotation, 0]}>
      <group position={[0, tipped ? 0.1 : 0, 0]}>
        {/* wire legs */}
        <mesh position={[0, 0.35, 0]} material={black}>
          <cylinderGeometry args={[0.01, 0.01, 0.7, 4]} />
        </mesh>
        <mesh position={[0.04, 0.35, 0.02]} rotation={[0, 0, 0.12]} material={black}>
          <cylinderGeometry args={[0.01, 0.01, 0.7, 4]} />
        </mesh>
        {/* body */}
        <mesh position={[0, 0.78, 0]} scale={[0.34, 0.18, 0.15]} material={mat} castShadow>
          <sphereGeometry args={[1, 12, 8]} />
        </mesh>
        <mesh position={[0.28, 0.84, 0]} rotation={[0, 0, 0.6]} scale={[0.12, 0.05, 0.1]} material={mat}>
          <sphereGeometry args={[1, 8, 6]} />
        </mesh>
        {/* S-shaped neck */}
        <mesh position={[-0.27, 0.95, 0]} rotation={[0, 0, 0.6]} material={mat}>
          <cylinderGeometry args={[0.035, 0.045, 0.3, 6]} />
        </mesh>
        <mesh position={[-0.3, 1.18, 0]} rotation={[0, 0, -0.5]} material={mat}>
          <cylinderGeometry args={[0.03, 0.035, 0.28, 6]} />
        </mesh>
        <mesh position={[-0.22, 1.33, 0]} material={mat}>
          <sphereGeometry args={[0.06, 8, 6]} />
        </mesh>
        <mesh position={[-0.3, 1.29, 0]} rotation={[0, 0, 2.1]} material={black}>
          <coneGeometry args={[0.03, 0.13, 5]} />
        </mesh>
      </group>
    </group>
  )
}

export function Dino() {
  const plaque = useMemo(plaqueTexture, [])
  const sigs = useMemo(signaturesTexture, [])
  const flamingos = useMemo(() => {
    const rnd = mulberry32(99)
    const out = []
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rnd() * 0.3
      out.push({
        p: [Math.cos(a) * (4.4 + rnd() * 0.8), 0.12, Math.sin(a) * (2.4 + rnd() * 0.6)],
        r: rnd() * 6,
        tipped: i === 2 || i === 6,
        faded: rnd() < 0.5,
      })
    }
    return out
  }, [])
  return (
    <group position={[DINO.x, 0, DINO.z]}>
      {/* plinth */}
      <mesh position={[0, 0.55, 0]} material={concrete} castShadow receiveShadow>
        <boxGeometry args={[6.4, 1.1, 2.6]} />
      </mesh>
      <mesh position={[0, 1.13, 0]} material={concrete} castShadow receiveShadow>
        <boxGeometry args={[6.6, 0.06, 2.8]} />
      </mesh>
      {/* signatures on the back */}
      <mesh position={[3.205, 0.55, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.55, 1.0]} />
        <meshStandardMaterial map={sigs} roughness={0.95} />
      </mesh>
      {/* plaque on a little stand in front */}
      <group position={[-3.75, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.4, 0]} material={concrete} castShadow>
          <boxGeometry args={[0.9, 0.8, 0.25]} />
        </mesh>
        <mesh position={[0, 0.86, 0.04]} rotation={[-0.6, 0, 0]} castShadow>
          <boxGeometry args={[0.85, 0.53, 0.04]} />
          <meshStandardMaterial color="#6d5a3a" metalness={0.6} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.875, 0.064]} rotation={[-0.6, 0, 0]}>
          <planeGeometry args={[0.8, 0.5]} />
          <meshStandardMaterial map={plaque} metalness={0.5} roughness={0.5} />
        </mesh>
      </group>
      <group position={[-0.2, 1.16, 0]}>
        <Skeleton />
      </group>
      {flamingos.map((f, i) => (
        <Flamingo key={i} position={f.p} rotation={f.r} tipped={f.tipped} faded={f.faded} />
      ))}
    </group>
  )
}
