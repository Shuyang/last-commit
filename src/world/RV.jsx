import { useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBox } from '@react-three/drei'
import { RV } from './layout.js'

// Lin Yao's RV trailer: white, a faded orange stripe, flat tyres on jacks,
// a dusty solar panel on the roof and a sticker by the door.

function stickerTexture() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 128
  const g = c.getContext('2d')
  g.fillStyle = '#efe9d8'
  g.fillRect(0, 0, 512, 128)
  g.strokeStyle = '#2f5e5a'
  g.lineWidth = 6
  g.strokeRect(6, 6, 500, 116)
  g.fillStyle = '#2f5e5a'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '700 42px "Helvetica Neue", Arial, sans-serif'
  g.fillText('HISTORIC SITE RANGER', 256, 46)
  g.font = '600 30px "Helvetica Neue", Arial, sans-serif'
  g.fillText('TEMPORARY QUARTERS', 256, 90)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function curtainTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  g.fillStyle = '#e8dcc0'
  g.fillRect(0, 0, 64, 64)
  g.fillStyle = 'rgba(176,72,56,0.55)'
  for (let i = 0; i < 64; i += 16) {
    g.fillRect(i, 0, 8, 64)
    g.fillRect(0, i, 64, 8)
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(3, 2)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

const body = new THREE.MeshStandardMaterial({ color: '#ece6d8', roughness: 0.6, metalness: 0.15 })
const stripe = new THREE.MeshStandardMaterial({ color: '#d8874a', roughness: 0.8 })
const dark = new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.8 })
const metal = new THREE.MeshStandardMaterial({ color: '#7d7a74', roughness: 0.5, metalness: 0.7 })
const glass = new THREE.MeshStandardMaterial({ color: '#2a3437', roughness: 0.1, metalness: 0.3 })
const asphalt = new THREE.MeshStandardMaterial({ color: '#77706a', roughness: 1 })
const paint = new THREE.MeshStandardMaterial({ color: '#cfc8b4', roughness: 1 })

const L = 8 // length along local z
const W = 2.45
const H = 2.7
const FLOOR = 0.75 // underside of the body above the ground (on jacks)

export function RVTrailer() {
  const sticker = useMemo(stickerTexture, [])
  const curtain = useMemo(curtainTexture, [])
  return (
    <group>
      <ParkingLot />
      <group position={[RV.x, 0, RV.z]} rotation={[0, RV.rot, 0]}>
        <RoundedBox args={[W, H, L]} radius={0.35} smoothness={3} position={[0, FLOOR + H / 2, 0]} material={body} castShadow receiveShadow />
        {/* faded orange stripe along both sides */}
        {[1, -1].map((sx) => (
          <mesh key={sx} position={[sx * (W / 2 + 0.005), FLOOR + 1.0, 0]} rotation={[0, (sx * Math.PI) / 2, 0]} material={stripe}>
            <planeGeometry args={[L - 0.8, 0.22]} />
          </mesh>
        ))}
        {/* windows on the door side (+x) with checked curtains, one off its track */}
        {[[-2.4, 1.3], [1.9, 1.1]].map(([z, w], i) => (
          <group key={i} position={[W / 2 + 0.01, FLOOR + 1.75, z]} rotation={[0, Math.PI / 2, 0]}>
            <mesh material={glass}>
              <planeGeometry args={[w, 0.7]} />
            </mesh>
            <mesh position={[i === 0 ? -w * 0.3 : 0, 0, 0.005]} rotation={[0, 0, i === 0 ? 0.12 : 0]}>
              <planeGeometry args={[i === 0 ? w * 0.45 : w * 0.9, 0.66]} />
              <meshStandardMaterial map={curtain} roughness={1} />
            </mesh>
          </group>
        ))}
        {/* window at the front, other side */}
        <mesh position={[-W / 2 - 0.01, FLOOR + 1.75, 0.5]} rotation={[0, -Math.PI / 2, 0]} material={glass}>
          <planeGeometry args={[1.6, 0.7]} />
        </mesh>
        {/* door, slightly ajar, with the sticker beside it */}
        <mesh position={[W / 2 + 0.02, FLOOR + 1.0, 0.0]} rotation={[0, Math.PI / 2 - 0.08, 0]} castShadow>
          <boxGeometry args={[0.7, 1.9, 0.05]} />
          <meshStandardMaterial color="#e2dccd" roughness={0.6} />
        </mesh>
        <mesh position={[W / 2 + 0.02, FLOOR + 1.9, 0.0]} rotation={[0, Math.PI / 2, 0]} material={glass}>
          <planeGeometry args={[0.35, 0.4]} />
        </mesh>
        <mesh position={[W / 2 + 0.015, FLOOR + 1.45, 0.75]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.6, 0.15]} />
          <meshStandardMaterial map={sticker} roughness={0.8} />
        </mesh>
        {/* fold-down steps */}
        {[0.25, 0.5].map((y, i) => (
          <mesh key={y} position={[W / 2 + 0.3 - i * 0.15, y, 0]} material={metal} castShadow>
            <boxGeometry args={[0.35, 0.04, 0.6]} />
          </mesh>
        ))}
        {/* flat tyres sagging under the axle */}
        {[1, -1].map((sx) => (
          <group key={sx} position={[sx * (W / 2 - 0.1), 0.3, -0.4]}>
            <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.75]} material={dark} castShadow>
              <torusGeometry args={[0.28, 0.12, 8, 16]} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]} material={metal}>
              <cylinderGeometry args={[0.16, 0.16, 0.18, 10]} />
            </mesh>
          </group>
        ))}
        {/* four stabilising jacks */}
        {[[1, 3.4], [-1, 3.4], [1, -3.4], [-1, -3.4]].map(([sx, z], i) => (
          <group key={i} position={[sx * (W / 2 - 0.3), 0, z]}>
            <mesh position={[0, FLOOR / 2, 0]} material={metal} castShadow>
              <boxGeometry args={[0.08, FLOOR, 0.08]} />
            </mesh>
            <mesh position={[0, 0.02, 0]} material={metal}>
              <boxGeometry args={[0.25, 0.04, 0.25]} />
            </mesh>
          </group>
        ))}
        {/* A-frame tongue and tongue jack at the front (+z) */}
        {[1, -1].map((sx) => (
          <mesh key={sx} position={[sx * 0.4, FLOOR + 0.1, L / 2 + 0.7]} rotation={[0, sx * 0.5, 0]} material={metal} castShadow>
            <boxGeometry args={[0.08, 0.1, 1.6]} />
          </mesh>
        ))}
        <mesh position={[0, FLOOR / 2 + 0.1, L / 2 + 1.35]} material={metal}>
          <cylinderGeometry args={[0.05, 0.05, FLOOR + 0.2, 6]} />
        </mesh>
        {/* dusty solar panel and a vent on the roof */}
        <mesh position={[0, FLOOR + H + 0.12, -0.8]} rotation={[0.05, 0, 0]} castShadow>
          <boxGeometry args={[1.5, 0.05, 2.6]} />
          <meshStandardMaterial color="#56606b" roughness={0.55} metalness={0.4} />
        </mesh>
        <mesh position={[0, FLOOR + H + 0.12, 2.2]} material={body} castShadow>
          <boxGeometry args={[0.7, 0.2, 0.7]} />
        </mesh>
        {/* ladder at the rear (-z) */}
        {[-0.3, 0.3].map((dx) => (
          <mesh key={dx} position={[dx + 0.5, FLOOR + H / 2, -L / 2 - 0.08]} material={metal}>
            <boxGeometry args={[0.04, H, 0.04]} />
          </mesh>
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[0.5, FLOOR + 0.3 + i * 0.42, -L / 2 - 0.08]} material={metal}>
            <boxGeometry args={[0.6, 0.03, 0.03]} />
          </mesh>
        ))}
        {/* a folding chair by the steps */}
        <group position={[W / 2 + 1.3, 0, 1.4]} rotation={[0, -0.6, 0]}>
          <mesh position={[0, 0.42, 0]} castShadow>
            <boxGeometry args={[0.5, 0.04, 0.45]} />
            <meshStandardMaterial color="#3f6f73" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.72, -0.22]} rotation={[-0.2, 0, 0]} castShadow>
            <boxGeometry args={[0.5, 0.55, 0.03]} />
            <meshStandardMaterial color="#3f6f73" roughness={0.9} />
          </mesh>
          {[-0.22, 0.22].map((dx) => (
            <mesh key={dx} position={[dx, 0.21, 0]} rotation={[0.5, 0, 0]} material={metal}>
              <boxGeometry args={[0.03, 0.5, 0.03]} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  )
}

// Asphalt lot with faded parking lines; the cars are long gone.
function ParkingLot() {
  const lines = useMemo(() => {
    const out = []
    for (let i = 0; i <= 7; i++) out.push([-47.5, 15 + i * 2.8])
    for (let i = 0; i <= 7; i++) out.push([-36.5, 15 + i * 2.8])
    return out
  }, [])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-42, 0.15, 24]} receiveShadow material={asphalt}>
        <planeGeometry args={[13.6, 21.6]} />
      </mesh>
      {lines.map(([x, z], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.155, z]} material={paint}>
          <planeGeometry args={[4.6, 0.12]} />
        </mesh>
      ))}
    </group>
  )
}
