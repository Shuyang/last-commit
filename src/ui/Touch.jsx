// On-screen controls for phones (user 12-07). Left: a stick to walk (to the rim = run). Anywhere
// else: drag to look, tap to go on (notes, cards, the opening text). Buttons for E and the
// Prismbook, a pause button, and, while typing in the terminal, a row of Tab / ↑ / ↓ / Esc.
import { useEffect, useRef } from 'react'
import { G, useGame } from '../game/store.js'
import { emit } from '../game/events.js'
import { key, touch } from '../game/touch.js'
import { holdOf, things } from '../game/director.js'
import { t } from '../game/i18n.js'

function Stick() {
  const base = useRef(null)
  const knob = useRef(null)
  const id = useRef(null)
  const R = 56
  const move = (e) => {
    const r = base.current.getBoundingClientRect()
    let x = e.clientX - (r.left + r.width / 2)
    let y = e.clientY - (r.top + r.height / 2)
    const k = Math.hypot(x, y) / R
    if (k > 1) { x /= k; y /= k }
    touch.mx = x / R
    touch.my = -y / R
    knob.current.style.transform = `translate(${x}px, ${y}px)`
  }
  const end = () => {
    id.current = null
    touch.mx = touch.my = 0
    if (knob.current) knob.current.style.transform = ''
  }
  return (
    <div
      className="t-stick"
      ref={base}
      onPointerDown={(e) => { id.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId) } catch {}; move(e) }}
      onPointerMove={(e) => { if (e.pointerId === id.current) move(e) }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div className="t-knob" ref={knob} />
    </div>
  )
}

// drag anywhere = look; a short tap = go on (closes a note, Enter on cards / the opening / montages)
function LookPad() {
  const last = useRef(new Map())
  const down = (e) => {
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch {}
    last.current.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() })
  }
  const moveP = (e) => {
    const p = last.current.get(e.pointerId)
    if (!p) return
    touch.dx += e.clientX - p.x
    touch.dy += e.clientY - p.y
    p.x = e.clientX
    p.y = e.clientY
  }
  const up = (e) => {
    const p = last.current.get(e.pointerId)
    last.current.delete(e.pointerId)
    if (!p) return
    const tap = Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 12 && performance.now() - p.t < 350
    if (!tap) return
    const s = G()
    if (s.popup) {
      s.set({ popup: null })
      emit('popupClosed')
    } else if (s.card || s.montage || s.shot || s.caption) key('Enter')
  }
  return <div className="t-look" onPointerDown={down} onPointerMove={moveP} onPointerUp={up} onPointerCancel={up} />
}

function press(code) {
  return {
    onPointerDown: (e) => { e.preventDefault(); e.stopPropagation(); key(code) },
    onPointerUp: (e) => { e.preventDefault(); key(code, 'keyup') },
    onPointerCancel: () => key(code, 'keyup'),
  }
}

// keys the phone keyboard lacks, sent to the focused input (terminal Tab, history; vim menus listen on window)
function TermKeys() {
  const send = (code) => (e) => {
    e.preventDefault()
    const el = document.activeElement && document.activeElement.tagName === 'INPUT' ? document.activeElement : window
    key(code, 'keydown', el)
  }
  return (
    <div className="t-termkeys">
      {[['Tab', 'Tab'], ['↑', 'ArrowUp'], ['↓', 'ArrowDown']].map(([l, c]) => (
        <button key={c} onPointerDown={send(c)}>{l}</button>
      ))}
    </div>
  )
}

export function TouchControls() {
  const s = useGame()
  // no pointer lock on a phone: anything that "lost the mouse" (story cuts, the Prismbook) just goes on;
  // only the pause button stops play
  const lost = s.phase === 'play' && !s.locked && !s.paused
  useEffect(() => { if (lost) G().set({ locked: true, afterLid: false }) }, [lost])
  if (s.phase !== 'play') return null
  const th = s.focus && things.get(s.focus)
  // not over the pause menu / "tap to go on" layer, the open Prismbook or an on-screen choice
  const playing = s.locked && !s.lid && !s.pick && (!s.cinema || !!s.card)
  const canOpen = s.locked && s.hasPrism && !s.lid && !s.popup && !s.shot && !s.card && !s.pick && s.fade <= 0.9 && !s.montage && !s.cinema && !s.ending && !s.lidLocked
  const canWalk = playing && !s.popup && !s.shot && !s.frozen && !s.sitting && !s.montage && !s.card && s.fade < 0.5
  return (
    <div className="touch-ui">
      {playing && <LookPad />}
      {canWalk && <Stick />}
      {canWalk && th && (
        <button className={'t-btn t-e' + (holdOf(th) ? ' hold' : '')} {...press('KeyE')}>
          E
        </button>
      )}
      {canWalk && s.where === 'outside' && !s.lying && (
        <button className="t-btn t-jump" onPointerDown={(e) => { e.preventDefault(); touch.jump = true }} aria-label={t('jump')}>
          ⤒
        </button>
      )}
      {/* whenever B would open it (same rules as GameUI tryOpenLid), also lying / sitting / frozen:
          the story often waits for the Prismbook there (user 12-07: lying down in ch1 left no button) */}
      {canOpen && (
        <button className={'t-btn t-b' + (s.lidCue === 'msg' || s.lidCue === 'open' ? ' cue' : '')} {...press('KeyB')}>
          ▤
        </button>
      )}
      {s.lid && !s.lidLocked && (
        <button className="t-btn t-close" onPointerDown={(e) => { e.preventDefault(); key('Escape') }}>
          ✕
        </button>
      )}
      {s.lid && s.tab === 'term' && <TermKeys />}
      {playing && !s.popup && !s.card && (
        <button className="t-btn t-pause" onPointerDown={(e) => { e.preventDefault(); G().set({ locked: false, paused: true }) }} aria-label={t('paused')}>
          ❚❚
        </button>
      )}
    </div>
  )
}
