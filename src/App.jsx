import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { KeyboardControls, PointerLockControls } from '@react-three/drei'
import * as THREE from 'three'
import { Atmosphere } from './Atmosphere.jsx'
import { Player } from './Player.jsx'
import { Buildings } from './world/BuildingsFable.jsx'
import { Ground, Grass } from './world/Nature.jsx'
import { Trees } from './world/TreesFable.jsx'
import { Props } from './world/Props.jsx'
import { Rooms } from './world/Rooms.jsx'
import { StoryProps } from './world/StoryProps.jsx'
import { Effects } from './Effects.jsx'
import { Systems } from './game/Systems.jsx'
import { GameUI } from './ui/GameUI.jsx'
import './game/audio.js'
import { G, useGame } from './game/store.js'
import { emit, player } from './game/events.js'
import { use } from './game/director.js'
import { startGame } from './game/run.js'
import { termLine } from './game/terminal.js'
import { freeLine } from './game/bot.js'

// ?lite turns off post-processing for slower machines
const Q = new URLSearchParams(location.search)
// ?test: bare world for scripted playthroughs in a headless browser
const TEST = Q.has('test')
const LITE = Q.has('lite') || TEST

const KEYS = [
  { name: 'forward', keys: ['KeyW', 'ArrowUp'] },
  { name: 'backward', keys: ['KeyS', 'ArrowDown'] },
  { name: 'left', keys: ['KeyA', 'ArrowLeft'] },
  { name: 'rightKey', keys: ['KeyD', 'ArrowRight'] },
  { name: 'run', keys: ['ShiftLeft', 'ShiftRight'] },
]

// for debugging in the console
if (typeof window !== 'undefined') window.__lc = { G, emit, use, player, startGame, termLine, freeLine }

// Esc while a note is open: the browser drops the pointer lock and eats the key, so close the
// note here and show "click to continue" instead of the pause menu (testers: Esc on a note paused)
function onUnlock() {
  const s = G()
  if (s.popup) {
    s.set({ locked: false, popup: null, afterLid: true })
    emit('popupClosed')
    return
  }
  // only a deliberate Esc in play opens the pause menu. The lock also goes when the Prismbook opens or
  // closes (the browser releases it with the Esc that closes it), on story cuts, etc.: no menu then.
  const justClosed = performance.now() - (globalThis.__lcLidClosedAt || -1e9) < 1200
  s.set({ locked: false, paused: s.phase === 'play' && !s.lid && !s.pick && !s.afterLid && !justClosed })
}

export default function App() {
  const focusNote = useGame((s) => s.focus === 'note')
  return (
    <KeyboardControls map={KEYS}>
      <Canvas
        shadows={TEST ? false : 'percentage'}
        camera={{ fov: 70, near: 0.1, far: 700 }}
        gl={LITE ? { antialias: true, toneMapping: THREE.ACESFilmicToneMapping } : { antialias: false }}
        dpr={TEST ? 0.15 : [1, 2]}
      >
        <Suspense fallback={null}>
          <Atmosphere />
          <Ground />
          <Buildings />
          {!TEST && <Trees />}
          {!TEST && <Grass />}
          <Props noteHighlighted={focusNote} />
          <StoryProps />
          <Rooms />
          {!LITE && <Effects />}
          <Player />
          <Systems />
        </Suspense>
        <PointerLockControls minPolarAngle={0.35} maxPolarAngle={Math.PI - 0.35} selector="#no-auto-lock" onLock={() => G().set({ locked: true, afterLid: false, paused: false })} onUnlock={onUnlock} />
      </Canvas>
      <GameUI />
    </KeyboardControls>
  )
}
