// Stand-alone model viewer: open /models.html while `npm run dev` is running.
// Drag to orbit, scroll to zoom, buttons switch model and old/new version.
// Not part of the game; safe to delete together with models.html.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { PALETTE, SUN_DIR } from './palette.js'
import { DINO } from './world/layout.js'
import { Dino } from './world/Dino.jsx'
import { DinoFable } from './world/DinoFable.jsx'
import { BikeRack, Fountain } from './world/Props.jsx'
import { FountainFable } from './world/FountainFable.jsx'
import { Trees } from './world/TreesFable.jsx'
import { BikeRackFable } from './world/BikesFable.jsx'

const Q = new URLSearchParams(location.search)
const num = (k, d) => (Q.get(k) ? Q.get(k).split(',').map(Number) : d)

const VIEWS = {
  dino: { cam: [-9, 4.2, 9.5], look: [0, 3.6, 0] },
  plaza: { cam: [6.5, 2.6, 8], look: [0, 2.4, 0] },
  bike: { cam: [2.3, 1.35, 2.9], look: [0.1, 0.45, 0.2] },
}

function Scene({ model, version }) {
  const sun = SUN_DIR.map((v) => v * 30)
  return (
    <>
      <color attach="background" args={[PALETTE.fog]} />
      <fog attach="fog" args={[PALETTE.fog, 30, 120]} />
      <hemisphereLight args={[PALETTE.hemiSky, PALETTE.hemiGround, 1.45]} />
      <directionalLight
        position={sun} color={PALETTE.sun} intensity={3.2} castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14}
        shadow-camera-top={14} shadow-camera-bottom={-14} shadow-bias={-0.0004}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[300, 300]} />
        <meshStandardMaterial color={model === 'dino' ? '#9c978a' : '#8f8a6a'} roughness={1} />
      </mesh>
      {model === 'dino' && (
        <group position={[-DINO.x, 0, -DINO.z]}>{version === 'old' ? <Dino /> : <DinoFable />}</group>
      )}
      {model === 'plaza' && (version === 'old' ? <Fountain /> : <FountainFable />)}
      {model === 'plaza' && <Trees />}
      {model === 'bike' && (version === 'old' ? <BikeRack x={0} z={0} r={0} /> : <BikeRackFable x={0} z={0} r={0} variant={Q.has('var') ? Number(Q.get('var')) : 1} />)}
    </>
  )
}

function Viewer() {
  const [model, setModel] = useState(Q.get('m') || 'dino')
  const [version, setVersion] = useState(Q.get('v') || 'new')
  const view = VIEWS[model]
  const cam = num('cam', view.cam)
  const look = num('look', view.look)
  const B = ({ on, children, ...p }) => <button className={on ? 'on' : ''} {...p}>{children}</button>
  return (
    <>
      <Canvas key={model} shadows camera={{ fov: 50, near: 0.1, far: 400, position: cam }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }} dpr={[1, 2]}>
        <Scene model={model} version={version} />
        <OrbitControls target={look} maxPolarAngle={Math.PI / 2 - 0.02} />
      </Canvas>
      {!Q.has('bare') && (
        <div className="bar">
          <B on={model === 'dino'} onClick={() => setModel('dino')}>老丹</B>
          <B on={model === 'bike'} onClick={() => setModel('bike')}>自行车</B>
          <B on={model === 'plaza'} onClick={() => setModel('plaza')}>喷泉和树</B>
          <span>|</span>
          <B on={version === 'old'} onClick={() => { if (model === 'plaza') location.search = '?m=plaza&v=old&oldmodels'; else setVersion('old') }}>旧版</B>
          <B on={version === 'new'} onClick={() => { if (model === 'plaza' && Q.has('oldmodels')) location.search = '?m=plaza&v=new'; else setVersion('new') }}>新版 (Fable)</B>
        </div>
      )}
    </>
  )
}

createRoot(document.getElementById('root')).render(<Viewer />)
