import { Suspense, useEffect, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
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
import { OutsideWorld } from './world/OutsideWorldFable.jsx'
import { Groundskeeper } from './world/GroundskeeperFable.jsx'
import { SupplyDrop } from './world/SupplyDrone.jsx'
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
import { IS_TOUCH } from './game/touch.js'
import { TouchControls } from './ui/Touch.jsx'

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
  { name: 'jump', keys: ['Space'] },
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

// Big screens (user 12-07): the HUD, text and Prismbook were sized for a laptop, so on a large
// display they looked tiny. Scale the whole UI layer with the viewport (1 at ~1440×880 CSS px).
function uiScale() {
  const r = Math.min(window.innerWidth / 1440, window.innerHeight / 880)
  // phones (portrait ≈ 390×750, user 12-07): shrink the laptop-sized UI to the width
  if (IS_TOUCH) return 1 // phones: CSS under html.touch sizes things instead (text stays readable)
  return Math.max(1, Math.min(2.6, r))
}
function UiScale({ children }) {
  const [k, setK] = useState(uiScale)
  useEffect(() => {
    const on = () => setK(uiScale())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  useEffect(() => { globalThis.__lcUiScale = k }, [k])
  return <div className="ui-scale" style={{ zoom: k }}>{children}</div>
}

// phones ran hot (user 12-07): draw at most 30 frames a second there (frameloop 'demand' + a timer)
function FrameCap({ fps }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    // the Prismbook fills a phone screen: the world behind it only needs a frame now and then
    let n = 0
    const id = setInterval(() => {
      if (document.hidden) return
      if (G().lid && n++ % 15) return
      invalidate()
    }, 1000 / fps)
    return () => clearInterval(id)
  }, [invalidate, fps])
  return null
}

export default function App() {
  const focusNote = useGame((s) => s.focus === 'note')
  return (
    <KeyboardControls map={KEYS}>
      <Canvas
        shadows={TEST ? false : 'percentage'}
        camera={{ fov: 70, near: 0.1, far: 700 }}
        gl={LITE ? { antialias: true, toneMapping: THREE.ACESFilmicToneMapping } : { antialias: false }}
        dpr={TEST ? 0.15 : IS_TOUCH ? [1, 1.5] : [1, 2]}
        frameloop={IS_TOUCH ? 'demand' : 'always'}
      >
        <Suspense fallback={null}>
          <Atmosphere />
          <Ground />
          <Buildings />
          {!TEST && <Trees />}
          {!TEST && <Grass />}
          <Props noteHighlighted={focusNote} />
          <StoryProps />
          {!TEST && <OutsideWorld />}
          {!TEST && <Groundskeeper />}
          <SupplyDrop />
          <Rooms />
          {!LITE && <Effects />}
          <Player />
          <Systems />
          {IS_TOUCH && <FrameCap fps={30} />}
        </Suspense>
        <PointerLockControls minPolarAngle={0.35} maxPolarAngle={Math.PI - 0.35} selector="#no-auto-lock" onLock={() => { if (G().lid) return void document.exitPointerLock?.(); G().set({ locked: true, afterLid: false, paused: false }) }} onUnlock={onUnlock} />
      </Canvas>
      <UiScale>
        <GameUI />
      </UiScale>
      {/* outside the UI scale: thumb-sized whatever the screen */}
      {IS_TOUCH && <TouchControls />}
    </KeyboardControls>
  )
}
