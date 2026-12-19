import { useEffect, useRef, useState } from 'react'
import { chargeSpot, chargeWhere, G, needsCharge, plugged, useGame } from '../game/store.js'
import { ROOMS } from '../world/layout.js'
import { CG, cgSrc, artSrc } from '../game/cg.js'
import { PET_KEYS, PET_SLOTS } from '../world/feTextures.js'
import { emit, player } from '../game/events.js'
import { compassAim, holdOf, things, promptFor, use } from '../game/director.js'
import { keys, L, t, useT } from '../game/i18n.js'
import { Prismbook } from './Prismbook.jsx'
import { isMuted, toggleMute } from '../game/audio.js'
import { TitleScreen } from './Title.jsx'
import { quitToTitle } from '../game/run.js'
import { IS_TOUCH } from '../game/touch.js'
import { replyPending } from '../game/irc.js'

export function lockPointer() {
  // phones have no pointer lock: "locked" just means playing (not paused)
  if (IS_TOUCH) return G().set({ locked: true, afterLid: false, paused: false })
  const c = document.querySelector('canvas')
  try {
    const r = c?.requestPointerLock?.()
    if (r && r.catch) r.catch(() => {})
  } catch (e) {}
}

let lidClosedAt = 0
export function setLid(open) {
  const s = G()
  if (s.lid === open) return
  if (open) {
    if (!s.hasPrism) return
    // ran flat (user 12-09): no opening it until it's charged back to 5%
    if (s.prismOn && s.flat) {
      const msg = plugged(s) ? '充电中：充到 5% 就能打开 Prismbook' : `Prismbook 没电了：${chargeWhere(s)}`
      s.set({ toast: msg })
      setTimeout(() => G().toast === msg && G().set({ toast: null }), 2500)
      return
    }
    if (!s.prismOn) {
      s.set({ toast: t('noPower') })
      setTimeout(() => G().toast === t('noPower') && G().set({ toast: null }), 2000)
      return
    }
    // locked shut (montages, the ending's names roll): B must not open it, because Esc can't
    // close it again while it's locked (Shuyang 12-06: "Esc 合上盖子" stuck on screen in the ending)
    if (s.lidLocked) return
    if (s.noLid) {
      s.set({ toast: s.noLid })
      setTimeout(() => G().set({ toast: null }), 2200)
      return
    }
    // a "new message" cue opens on the chat, whoever set it (EN retest 12-14d: it opened on the terminal)
    // and a story waiting on a tab opens on it (EN re-check 12-15: "switch back to IRC" opened the terminal)
    s.set({ lid: true, ...(s.lidCue === 'msg' || s.pendingCue ? { tab: 'irc' } : s.needTab ? { tab: s.needTab } : {}) })
    document.exitPointerLock?.()
  } else {
    if (s.lidLocked) return
    s.set({ lid: false, afterLid: true })
    lidClosedAt = globalThis.__lcLidClosedAt = performance.now()
    lockPointer()
  }
  emit('lid', open)
}

// B in play: open the Prismbook (setLid shows a toast when the story doesn't allow it).
function tryOpenLid() {
  const s = G()
  if (s.phase !== 'play' || s.lid || s.popup || s.pick || s.shot || s.card || s.fade > 0.9 || s.ending || s.montage || s.cinema) return
  if (!s.hasPrism) return
  setLid(true)
}

function useKeys() {
  const holdRef = useRef(null)
  useEffect(() => {
    const down = (e) => {
      const s = G()
      if (s.phase !== 'play') return
      // the Prismbook was closed with Esc, and Esc never counts as a user gesture, so the mouse
      // couldn't be locked again then. Any other key does count: lock it now, no click needed
      // (Shuyang 12-07: "合上 prismbook 之后经常会出现点击继续")
      // (not for B: it opens the Prismbook, and a lock granted after the lid opened kept the mouse captured)
      if (!s.lid && !s.locked && !s.paused && e.code !== 'Escape' && e.code !== 'KeyB' && !s.popup) lockPointer()
      // B opens the Prismbook, Esc closes it. Esc during play releases the mouse
      // (the browser does that) and shows the pause / quit menu.
      if (e.code === 'Tab') {
        e.preventDefault()
        return
      }
      // a popup is on top of everything (also over the open Prismbook): E / Enter / Space / Esc close it,
      // and the key never reaches the IRC or terminal input underneath
      if (s.popup && ['KeyE', 'Enter', 'NumpadEnter', 'Space', 'Escape'].includes(e.code)) {
        e.preventDefault()
        e.stopPropagation()
        if (!e.repeat) {
          G().set({ popup: null })
          emit('popupClosed')
        }
        return
      }
      // Esc right after closing the lid with Esc (a double press or key repeat) must not open the pause menu
      if (!s.lid && e.code === 'Escape' && (e.repeat || performance.now() - lidClosedAt < 600)) {
        e.preventDefault()
        return
      }
      if (!s.lid && e.code === 'Escape' && !s.locked && !s.paused) {
        // a fresh Esc while waiting for the click: now the player really wants the menu
        G().set({ afterLid: false, paused: true })
        return
      }
      if (s.lid) {
        if (e.code === 'Escape' && !e.repeat) setLid(false)
        // Enter with the chat / terminal input not focused (user 12-14: after Esc and B mid-chat Enter
        // did nothing): focus it and send, as if it had been focused all along
        else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !/^(INPUT|TEXTAREA|BUTTON)$/.test(document.activeElement?.tagName || '')) {
          const inp = document.querySelector('.irc-form input, .term-form input')
          if (inp) {
            e.preventDefault()
            inp.focus()
            inp.form?.requestSubmit?.()
          }
        }
        return
      }
      if (e.code === 'KeyB') {
        // never let this "b" land in the IRC / terminal input that gets focus when the lid opens
        e.preventDefault()
        if (!e.repeat) tryOpenLid(true)
        return
      }
      if (e.code === 'KeyM' && !e.repeat) {
        const m = toggleMute()
        s.set({ toast: m ? t('soundOff') : t('soundOn') })
        setTimeout(() => G().set({ toast: null }), 1500)
        return
      }
      // not while a story choice is up (zh blind run 12-15: E under the '回 RV' menu opened a popup on top of it)
      if (e.code === 'KeyE' && !e.repeat && !s.pick) {
        const id = s.focus
        const th = id && things.get(id)
        if (!th) return
        const hv = holdOf(th)
        if (hv) {
          const t0 = performance.now()
          const dur = (hv === true ? 1.4 : hv) * 1000
          clearInterval(holdRef.current)
          holdRef.current = setInterval(() => {
            const k = (performance.now() - t0) / dur
            if (G().focus !== id) {
              clearInterval(holdRef.current)
              G().set({ hold: 0 })
              return
            }
            if (k >= 1) {
              clearInterval(holdRef.current)
              G().set({ hold: 0 })
              use(id)
            } else G().set({ hold: k })
          }, 30)
        } else use(id)
      }
    }
    const up = (e) => {
      if (e.code === 'KeyE') {
        clearInterval(holdRef.current)
        if (G().hold) G().set({ hold: 0 })
      }
    }
    const click = () => {
      const s = G()
      if (s.popup) {
        G().set({ popup: null })
        emit('popupClosed')
      }
    }
    window.addEventListener('keydown', down, true)
    window.addEventListener('keyup', up)
    window.addEventListener('mousedown', click)
    return () => {
      window.removeEventListener('keydown', down, true)
      window.removeEventListener('keyup', up)
      window.removeEventListener('mousedown', click)
    }
  }, [])
}

// Wi-Fi strength (user 12-13: a fan of arcs, not phone bars): the dot is 1 bar, each arc one more
export function Bars({ n }) {
  const on = (i) => (i <= n ? 'on' : '')
  return (
    <svg className={`wifi ${n ? '' : 'none'}`} viewBox="0 0 24 18" width="22" height="16" aria-label={`Wi-Fi ${n}/4`}>
      <path className={on(4)} d="M1.5 6.2 A15 15 0 0 1 22.5 6.2" />
      <path className={on(3)} d="M5 9.6 A10 10 0 0 1 19 9.6" />
      <path className={on(2)} d="M8.5 13 A5 5 0 0 1 15.5 13" />
      <circle className={on(1)} cx="12" cy="16" r="1.7" />
      {!n && <path className="x" d="M17 12.5 L22 17.5 M22 12.5 L17 17.5" />}
    </svg>
  )
}

export function Battery({ v, charging }) {
  return (
    <span className={`batt ${v <= 15 ? 'low' : ''}`}>
      <span className="cell"><span style={{ width: `${v}%` }} /></span> {v}%{charging ? ' ⚡' : ''}
    </span>
  )
}

// Compass strip at the top: cardinal directions (north = -z, the way you first look
// into campus), with a marker for where the current objective is.
// flat Prismbook away from a charger: the mark points home to the RV instead of the story's target
const CHARGE_AT = {
  rv: { x: ROOMS.rv.x, z: ROOMS.rv.z, where: 'rv', kind: 'go' },
  basement: { x: ROOMS.basement.x, z: ROOMS.basement.z, where: 'basement', kind: 'go' },
}
const aimAt = (s) => {
  if (!(s.prismOn && needsCharge(s))) return s.target
  const at = CHARGE_AT[chargeSpot(s)]
  return s.where === at.where ? s.target : at
}
const DIRS8 = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
const TICKS = Array.from({ length: 24 }, (_, i) => i * 15)
const SPAN = 75 // degrees visible either side of centre
function Compass() {
  const target = useGame(aimAt)
  const ok = useGame((s) => s.phase === 'play' && !s.lid && !s.shot && !s.popup && (s.where === 'outside' || s.where === 'roof' || !!aimAt(s)))
  const ref = useRef(null)
  useEffect(() => {
    if (!ok) return
    let raf
    const wrap = (d) => ((d + 540) % 360) - 180
    const loop = () => {
      const el = ref.current
      if (el) {
        const yaw = player.yaw || 0
        // a heading H (clockwise from north) sits at yaw + H relative to the view
        el.querySelectorAll('[data-h]').forEach((n) => {
          const rel = wrap(yaw + Number(n.dataset.h))
          n.style.left = `${50 + (rel / SPAN) * 48}%`
          n.style.opacity = Math.abs(rel) > SPAN ? 0 : 1 - Math.max(0, Math.abs(rel) - SPAN * 0.7) / (SPAN * 0.3)
        })
        const t = aimAt(G())
        const mark = el.querySelector('.mark')
        if (t && mark) {
          // in another place (room / roof)? point at its door / the way out
          const where = G().where
          const goal = compassAim(t, where === 'roof' ? 'roof' : where) || t
          // straight at the target (user 12-07: no routing round buildings; players find their way)
          const aim = goal
          const dx = aim.x - player.x
          const dz = aim.z - player.z
          const dg = t.distTo || goal
          const dist = Math.hypot(dg.x - player.x, dg.z - player.z)
          const to = (Math.atan2(-dx, -dz) * 180) / Math.PI
          const rel = wrap(yaw - to)
          const hide = dist < (t.kind === 'use' ? 2.5 : 4)
          mark.style.opacity = hide ? 0 : 1
          const k = Math.max(-1, Math.min(1, rel / SPAN))
          mark.style.left = `${50 + k * 40}%`
          mark.dataset.edge = Math.abs(rel) > SPAN ? (rel > 0 ? 'r' : 'l') : ''
          mark.querySelector('.dist').textContent = `${Math.round(dist)} m`
        }
      }
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [ok])
  if (!ok) return null
  return (
    <div className="compass" ref={ref}>
      {TICKS.map((h) => (h % 45 ? <i key={h} className="tick" data-h={h} /> : null))}
      {DIRS8.map((d, i) => (
        <b key={d} className={`card-dir ${d.length === 1 ? 'main' : ''} ${d === 'N' ? 'north' : ''}`} data-h={i * 45}>{d}</b>
      ))}
      <span className="centre" />
      {target && (
        <div className="mark">
          ◆<span className="dist" />
        </div>
      )}
    </div>
  )
}

// Shown on the black screen while the next chapter's world loads.
function Loading() {
  const loading = useGame((s) => s.loading)
  useT()
  if (!loading) return null
  return <div className="loading">{t('loading')}</div>
}

function Status() {
  const s = useGame()
  if (!s.hasPrism || s.lid) return null
  return (
    <div className="status">
      <Bars n={s.signal} /> {s.prismOn && <Battery v={s.battery} charging={plugged(s)} />}
    </div>
  )
}

function Prompt() {
  const focus = useGame((s) => s.focus)
  const hold = useGame((s) => s.hold)
  // EN run 12-14: the E prompt sat over menus, close-ups and cards; nothing to press E on then
  const covered = useGame((s) => !!(s.popup || s.pick || s.card || s.lid || s.shot || s.cinema || s.montage))
  useT()
  const th = !covered && focus && things.get(focus)
  if (!th) return null
  const text = promptFor(th)
  return (
    <div className="prompt">
      {holdOf(th) ? <>{t('hold')} <kbd>E</kbd> · </> : <kbd>E</kbd>}{' '}
      {L(typeof text === 'function' ? text(G()) : text)}
      {hold > 0 && <span className="holdbar"><span style={{ width: `${hold * 100}%` }} /></span>}
    </div>
  )
}

function Popup() {
  const p = useGame((s) => s.popup)
  useT()
  if (!p) return null
  if (p.style === 'photo') {
    // a picture the story opens (cg.js); a framed placeholder until the visuals thread draws it
    const cg = CG[p.cg] || {}
    const src = cgSrc(p.cg)
    return (
      <div className="popup-wrap">
        <div className="photo-box">
          {src ? <img src={src} alt="" /> : <div className="photo-ph">{L(cg.alt || '')}</div>}
          {p.title && <div className="photo-cap">{L(p.title)}</div>}
          <div className="close-hint">{t('close')}</div>
        </div>
      </div>
    )
  }
  if (p.art) {
    const src = p.art === 'petBoard' ? null : artSrc(p.art)
    return (
      <div className="popup-wrap">
        <div className="art-box">
          {p.title && <h3>{L(p.title)}</h3>}
          {(p.lead || []).filter(Boolean).map((l, i) => <p key={'l' + i} className="art-lead">{L(l)}</p>)}
          {p.art === 'petBoard' ? <div className="art-board"><PetBoardView /></div> : src && <img className="art-img" src={src} alt="" />}
          {p.lines.map((l, i) => <p key={i} className="art-after">{L(l) || ' '}</p>)}
          <div className="close-hint">{t('close')}</div>
        </div>
      </div>
    )
  }
  // four kinds only (user 12-19): dark line box (narration, things out of reach), close-up art (above),
  // handwriting with no art ('note'), the printed page ('print'); photos above
  const cls = p.style === 'print' ? 'print-paper' : p.style === 'note' ? 'note-paper' : 'line-box'
  return (
    <div className="popup-wrap">
      <div className={cls}>
        {p.title && <h3>{L(p.title)}</h3>}
        {p.lines.map((l, i) => (
          <p key={i} className={(p.style === 'note' || p.style === 'print') && /^[（(].*[）)]$|：$/.test(l) ? 'note-narr' : undefined}>{L(l) || ' '}</p>
        ))}
        <div className="close-hint">{t('close')}</div>
      </div>
    </div>
  )
}

// All on-screen guidance in one place (Shuyang 12-07: "instruction 出现的位置很混乱"):
// - the objective (what to do) is top-left, while the Prismbook is closed;
// - one line for "do this now" (Prismbook cue > short hint > toast), bottom centre, never under a caption;
// - while the Prismbook is open there is a single bar above it: cue > hint > objective. Never two at once.
function Guide() {
  // a flat Prismbook comes first: nothing else can go on without it (user 12-09)
  const flat = useGame((s) => (s.flat && s.prismOn ? (plugged(s) ? '充电中：充到 5% 就能打开 Prismbook' : `Prismbook 没电了：${chargeWhere(s)}`) : null))
  const o = useGame((s) => (replyPending(s) ? '老季还在等你回话：打开 Prismbook（B）' : s.objective))
  const hints = useGame((s) => s.hints)
  const lid = useGame((s) => s.lid)
  const need = useGame((s) => s.needTab)
  const tab = useGame((s) => s.tab)
  const toast = useGame((s) => s.toast)
  const caption = useGame((s) => s.caption)
  const busy = useGame((s) => !!(s.popup || s.card || s.shot || s.cinema || s.pick))
  let cue = useGame((s) => s.lidCue)
  useT()
  const [shown, setShown] = useState(null)
  const last = hints[hints.length - 1]
  useEffect(() => {
    if (!last) return
    if (G().hintLid !== undefined && G().hintLid !== !!G().lid) return setShown(null) // given with the lid the other way
    setShown(last)
    const id = setTimeout(() => setShown(null), 6000)
    return () => clearTimeout(id)
  }, [last, hints.length])
  // a hint only lives with the Prismbook state it was given in
  const lidAt = useRef(lid)
  useEffect(() => {
    if (lidAt.current !== lid) setShown(null)
    lidAt.current = lid
  }, [lid])
  if (!cue && need) cue = !lid ? 'open' : tab !== need ? (need === 'term' ? 'termtab' : 'tab') : null
  if (flat && !lid) {
    return (
      <>
        {!busy && <div className="objective">{keys(flat)}</div>}
        {toast && !busy && !caption && <div className="guide cue">{keys(toast)}</div>}
      </>
    )
  }
  if (cue && lid !== (cue === 'close' || cue === 'signal' || cue === 'tab' || cue === 'termtab')) cue = null
  const cueText = cue && { msg: t('cueMsg'), open: t('cueOpen'), close: t('cueClose'), signal: t('cueSignal'), tab: t('cueTab'), termtab: t('cueTerm') }[cue]
  const same = (a, b) => a && b && a.replace(/[。.\s]/g, '') === b.replace(/[。.\s]/g, '')
  // "合上 Prismbook…" never stays up once it is closed, whoever set it and when
  const stale = shown && !lid && /合上 ?Prismbook/.test(shown)
  const tip = shown && !stale && !same(shown, o) ? shown : null
  if (lid) {
    const text = cueText || toast || tip || o
    if (!text || busy) return null
    return <div className={'guide top' + (cueText ? ' cue' : text === o ? ' goal' : '')}>{keys(text)}</div>
  }
  const line = cueText || toast || tip
  return (
    <>
      {o && !busy && <div className="objective">{keys(o)}</div>}
      {line && !busy && !caption && <div className={'guide' + (cueText ? ' cue' : '')}>{keys(line)}</div>}
    </>
  )
}

// An on-screen choice from the story (common.js pick): number keys or a click.
function Pick() {
  const p = useGame((s) => s.pick)
  const [nudge, setNudge] = useState(0)
  useEffect(() => {
    if (!p) return
    // free the mouse so the options can be clicked (Shuyang 12-07: only 1 / 2 worked); a click on one
    // takes the mouse back, so does a digit (any key re-locks)
    document.exitPointerLock?.()
    const k = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      // digits only: Enter is for chat and skipping, so it never picks (Shuyang 12-06)
      const n = e.code.startsWith('Digit') ? Number(e.code.slice(5)) - 1 : -1
      if (n >= 0 && n < p.options.length) { e.preventDefault(); p.resolve(n) }
      // Enter never picks (Shuyang 12-06), but it shouldn't look dead either (zh blind run 12-15: 15 presses):
      // the number keys pulse
      else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && p.options.length) setNudge((v) => v + 1)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [p])
  if (!p) return null
  const buttons = (
    <>
      {p.note && <div className="pick-note">{L(p.note)}</div>}
      <div className="pick-q">{L(p.question)}</div>
      {p.options.map((o, i) => (
        <button key={i} onClick={() => { p.resolve(i); lockPointer() }}>
          <kbd key={nudge} className={nudge ? 'nudge' : ''}>{i + 1}</kbd><span>{L(o)}</span>
        </button>
      ))}
    </>
  )
  // the pet board (user 12-13): the whole board big, each photo pinned onto its card as it's matched
  if (p.board) {
    const src = cgSrc(p.cg)
    return (
      <div className="pick with-board">
        <PetBoardView />
        {(p.cg || p.options.length > 0) && <div className="pick-side">
          {p.cg && (
            <div className="photo-box small">
              {src ? <img src={src} alt="" /> : <div className="photo-ph">{L(CG[p.cg]?.alt || '')}</div>}
              {p.caption && <div className="photo-cap">{L(p.caption)}</div>}
            </div>
          )}
          <div className="pick-opts">{buttons}</div>
        </div>}
      </div>
    )
  }
  // a picture asked about (the photo and its text first, then "which one?")
  if (p.cg) {
    const src = cgSrc(p.cg)
    return (
      <div className="pick with-photo">
        <div className="photo-box">
          {src ? <img src={src} alt="" /> : <div className="photo-ph">{L(CG[p.cg]?.alt || '')}</div>}
          {p.caption && <div className="photo-cap">{L(p.caption)}</div>}
        </div>
        <div className="pick-opts">{buttons}</div>
      </div>
    )
  }
  return <div className="pick">{buttons}</div>
}

// The pet board as one picture: the cards-only art with the pinned prints laid on their slots.
// A print pinned in the last second drops in (pin-in animation).
const PHOTO_W = 246 / 1280
const PHOTO_H = 178 / 920
function PetBoardView() {
  const flags = useGame((s) => s.flags)
  const fresh = useGame((s) => s.petPinned)
  const fail = useGame((s) => s.petFail)
  const vote = PET_KEYS.indexOf(flags.petVote)
  const voteFresh = useGame((s) => s.petVoteFresh)
  // four pins per print, at the board's PET_SLOTS[i].pins (fractions of the board), placed inside the print box
  const pinsOf = (i) => {
    const [fx, fy] = PET_SLOTS[i].photo
    const x0 = fx - PHOTO_W / 2
    const y0 = fy - PHOTO_H / 2
    return (PET_SLOTS[i].pins || []).map(([px, py], n) => <i key={n} style={{ left: `${((px - x0) / PHOTO_W) * 100}%`, top: `${((py - y0) / PHOTO_H) * 100}%`, animationDelay: `${n * 0.06}s` }} />)
  }
  const slotStyle = (i) => {
    const [fx, fy] = PET_SLOTS[i].photo
    return { left: `${(fx - PHOTO_W / 2) * 100}%`, top: `${(fy - PHOTO_H / 2) * 100}%`, width: `${PHOTO_W * 100}%`, height: `${PHOTO_H * 100}%` }
  }
  return (
    <div className="petboard">
      <img src={artSrc('fePetBoard') || ''} alt="" />
      {fail && fail.slot >= 0 && (
        <div key={'fail' + fail.slot} className="petboard-print fail" style={slotStyle(fail.slot)}>
          <img src={cgSrc('pet-' + fail.key) || ''} alt="" />
          {pinsOf(fail.slot)}
        </div>
      )}
      {fail && <div className="petboard-msg">{L(fail.msg)}</div>}
      {PET_KEYS.map((k, i) => {
        if (!i || !flags['petPin_' + k]) return null
        const [fx, fy] = PET_SLOTS[i].photo
        const st = { left: `${(fx - PHOTO_W / 2) * 100}%`, top: `${(fy - PHOTO_H / 2) * 100}%`, width: `${PHOTO_W * 100}%`, height: `${PHOTO_H * 100}%`, transform: `rotate(${((i * 37) % 7 - 3) * 0.5}deg)` }
        return (
          <div key={k} className={'petboard-print' + (fresh === k ? ' fresh' : '')} style={st}>
            <img src={cgSrc('pet-' + k) || ''} alt="" />
            {pinsOf(i)}
          </div>
        )
      })}
      {fresh && PET_KEYS.indexOf(fresh) > 0 && <div key={'glow' + fresh} className="petboard-glow" style={slotStyle(PET_KEYS.indexOf(fresh))} />}
      {vote >= 0 && <div key={'dot' + vote} className={'petboard-dot' + (voteFresh ? ' fresh' : '')} style={{ left: `${PET_SLOTS[vote].dot[0] * 100}%`, top: `${PET_SLOTS[vote].dot[1] * 100}%` }} />}
    </div>
  )
}

// phones have no M key: a sound switch in the pause menu
function SoundToggle() {
  const [m, setM] = useState(isMuted())
  return (
    <button className="btn ghost small" onClick={(e) => { e.stopPropagation(); setM(toggleMute()) }}>
      {m ? t('soundOff') : t('soundOn')}
    </button>
  )
}

function Pause() {
  const s = useGame()
  useT()
  // not over a popup or a card (playtest: the pause menu sat on top of the ch4 'charging' note)
  if (s.phase !== 'play' || s.locked || s.lid || s.shot || s.popup || s.card || s.pick || s.fade > 0.9) return null
  // just closed the Prismbook: the browser won't give the mouse back on Esc, so ask for a click, no menu
  // the menu only when the player asked for it (Esc in play); any other lost mouse (Prismbook closed by
  // the player or by the story, a cut, a reset) just asks for a key or click (Shuyang 12-07)
  if (!s.paused)
    return (
      // no text at all (Shuyang 12-07: "按任意键继续" was confusing too): the next key or click quietly
      // takes the mouse back. Browsers never let the Esc that closed the Prismbook do that itself.
      <div className="overlay resume-click" onClick={lockPointer} />
    )
  return (
    <div className="overlay pause" onClick={lockPointer}>
      <div className="title-card">
        <p className="eyebrow">{t('paused')}</p>
        <button className="btn">{t('clickResume')}</button>
        <Controls />
        {IS_TOUCH && <SoundToggle />}
        <button className="btn ghost small" onClick={(e) => { e.stopPropagation(); quitToTitle() }}>
          {t('back')}
        </button>
      </div>
    </div>
  )
}

export function Controls() {
  useT()
  if (IS_TOUCH)
    return (
      <ul className="controls">
        <li><kbd>◯</kbd> {t('move')}</li>
        <li><kbd>↔</kbd> {t('look')}</li>
        <li><kbd>⤒</kbd> {t('jump')}</li>
        <li><kbd>E</kbd> {t('use')}</li>
        <li><kbd>▤</kbd> {t('lidKey').replace(/[（(].*$/, '')}</li>
        <li><kbd>❚❚</kbd> {t('pause')}</li>
      </ul>
    )
  return (
    <ul className="controls">
      <li><kbd>W A S D</kbd> {t('move')}</li>
      <li><kbd>Shift</kbd> {t('run')}</li>
      <li><kbd>Space</kbd> {t('jump')}</li>
      <li><kbd>🖱</kbd> {t('look')}</li>
      <li><kbd>E</kbd> {t('use')}</li>
      <li><kbd>M</kbd> {t('sound')}</li>
      <li><kbd>B</kbd> {t('lidKey')}</li>
      <li><kbd>Esc</kbd> {t('pause')}</li>
    </ul>
  )
}

export function GameUI() {
  useKeys()
  const s = useGame()
  return (
    <>
      {s.phase === 'title' && <TitleScreen />}
      {s.phase === 'play' && !s.cinema && !s.lid && !s.popup && !s.shot && <div className={`crosshair ${s.focus ? 'active' : ''}`} />}
      {s.phase === 'play' && !s.cinema && !s.lid && !s.popup && !s.shot && !s.frozen && !s.sitting && !s.montage && !s.card && s.fade < 0.5 && <Prompt />}
      {s.phase === 'play' && <Guide />}
      {s.phase === 'play' && <Pick />}
      {!s.cinema && <Compass />}
      {!s.cinema && <Status />}
      {s.lid && !s.cinema && <Prismbook />}
      <Popup />
      {s.ticker && s.ticker.length > 0 && (
        // a montage's chat, typed over the picture (director.montage)
        <div className="ticker">
          {s.ticker.map((m, i) => (
            <div key={s.ticker.length - i + m.text} className={'tk ' + m.kind}>
              {m.stamp && <span className="stamp">{m.stamp} </span>}
              {m.kind === 'msg' ? <><span className={'nick ' + (m.mine ? 'me' : m.nick === 'dimitri' ? 'dim' : 'bot')}>&lt;{m.nick}&gt;</span> {m.text}</> : <span className="sys">* {m.nick ? m.nick + ' ' : ''}{m.text}</span>}
            </div>
          ))}
        </div>
      )}
      {s.montageDate && <div className="montage-date">{L(s.montageDate)}</div>}
      {s.caption && (() => {
        // '<nick> text' captions are lines typed in IRC (the ending's asides): show the nick like the chat does
        const m = /^<([^>]+)>\s?(.*)$/.exec(s.caption)
        return m
          ? <div className="caption typed"><span className={'nick ' + (m[1] === 'dimitri' ? 'dim' : 'me')}>&lt;{m[1] === 'yaox' ? (s.nick || m[1]) : m[1]}&gt;</span> {L(m[2])}</div>
          : <div className="caption">{L(s.caption)}</div>
      })()}
      {s.toast && s.phase !== 'play' && <div className="toast">{L(s.toast)}</div>}
      <div className="fade" style={{ opacity: s.fade, pointerEvents: s.fade > 0.95 ? 'auto' : 'none' }} />
      {s.card && s.card.type && (
        <div className="card intro">
          <div>{s.card.type.map((p, i) => <p key={i}>{p}{s.card.typing && i === s.card.type.length - 1 && <span className="caret">▍</span>}</p>)}</div>
          {!s.card.typing && <small className="intro-next">Enter ↵</small>}
        </div>
      )}
      {s.card && !s.card.type && (
        <div className={s.card.end ? 'card end' : 'card'}>
          <h2>{L(s.card.title)}</h2>
          {s.card.sub && <p>{L(s.card.sub)}</p>}
        </div>
      )}
      <Loading />
      <Pause />
      {s.rolling && <Credits lines={s.rolling} />}
    </>
  )
}

function Credits({ lines }) {
  return (
    <div className="credits">
      <div className="roll" style={{ animationDuration: `${lines.length * 1.6 + 12}s` }}>
        {lines.map((l, i) => (
          <p key={i}>{l || '\u00a0'}</p>
        ))}
      </div>
    </div>
  )
}
