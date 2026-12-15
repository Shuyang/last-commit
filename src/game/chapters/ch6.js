// 第五章 · Last Commit, second half (docs/script/ch5-last-commit.md 5-16 … 5-19): the screen at B23's entrance.
// Runs as internal chapter 6 right after ch5.js; the player sees one chapter.
import { G } from '../store.js'
import { cp, setupChapter } from '../run.js'
import { caption, card, clearTarget, closeUp, fade, hint, objective, play, popup, setTarget, sleep, things, waitFor, waitUse } from '../director.js'
import { player } from '../events.js'
import { HAND_USERS, HAND_YEARS, humanRow, humansBody } from '../shell.js'
import { CREDITS_NAMES, NOT_STAFF, TOTAL, YEARS as NAME_YEARS, foundCount } from '../names.js'
import { block, examine, ircNodes } from '../../story/script.js'
import { PLAZA_SCREEN as SC } from '../../world/PlazaScreenFable.jsx'
import { openLid } from './common.js'
import { startCreditsMusic, stopCreditsMusic } from '../music.js'
import SCRIPT6_ZH from '../../../docs/script/ch5-last-commit.md?raw'
// the English ch5 has the same 【名单间隙】 table and 【名单放完】 block (script thread 12-07)
const SCRIPT6_EN = Object.values(import.meta.glob('../../../docs/script/en/ch5-last-commit.md', { query: '?raw', import: 'default', eager: true }))[0]
const script6 = () => (G().lang === 'en' && SCRIPT6_EN) || SCRIPT6_ZH

const ALL_ON = { plaza1: 'on', plaza2: 'on', south: 'on', lot: 'on', b22: 'on', north: 'on', b23: 'on' }
const SCREEN_AT = [SC.x, 7.2, SC.z]
// the ending's fixed view: a little lower and wider than straight at the screen, so the paving at
// its foot (and the fox, Shuyang 12-07: never saw it) is in frame
const VIEW_AT = [SC.x, 4.6, SC.z]
const VIEW_ZOOM = 60
// user 12-14: it went black right as it cleared the tree; it now keeps pulling back and up for ~8 s more
// user 12-15: it then ran into the planes and pines on the south walk; past the myrtle it now climbs
// steeply (over 20 m by the end, short of the z 11.7 pistaches and the z 17 pines), looking back at the screen
const MS = [SC.x, 4.6, SC.z]
const MYRTLE_PASS = [[4.9, 0, 3.0, -10.0, ...MS], [8.9, 0, 6.4, -4.2, ...MS], [11.2, 0, 7.0, -0.6, ...MS], [13.8, 0, 7.5, 3.4, ...MS], [16.8, 0, 11, 6.5, ...MS], [20.5, 0, 16, 9.5, ...MS], [24.5, 0, 21, 12, ...MS]]
const VIEW = [0, SC.z + 10.8] // on the SQUARE row of the paving letters, facing the screen (Shuyang 12-06; repaved 12-09)
// years for names found in the notebook, when the script gives one
const YEARS = { ...NAME_YEARS, ...HAND_YEARS }

// turn the player's head to the screen (a tester sat with their back to the climax)
function lookAtScreen() {
  G().set({ face: { at: SCREEN_AT, stand: null, n: Math.random() } })
}
function facingScreen() {
  const dx = SCREEN_AT[0] - player.x
  const dz = SCREEN_AT[2] - player.z
  const yaw = (Math.atan2(-dx, -dz) * 180) / Math.PI
  let d = Math.abs(yaw - (player.yaw || 0)) % 360
  if (d > 180) d = 360 - d
  return d < 35
}

// what the screen scrolls: humans.txt as committed in chapter 5
function creditsList() {
  const r = G().repo || {}
  const out = []
  for (const l of humansBody()) {
    out.push(l)
    if (r.dimitri && l.startsWith('Chidi Okafor')) out.push(humanRow('Dimitri Volkov', 'dimitri', 2004))
    if (r.todo === 'asha' && l.startsWith('Asha Raman')) out.push("# Asha's already up there. she always was")
  }
  const later = []
  let ian = null
  for (const n of (r.added || []).filter((x) => !/Dimitri/.test(x))) {
    // the last ranger goes right before Yao Xu (script 12-06)
    if (n === 'Ian C.') { ian = humanRow(n, HAND_USERS[n], 2046); continue }
    const y = YEARS[n]
    if (!y) {
      later.push(n)
      continue
    }
    let i = out.length - 1
    while (i > 0 && !(Number(out[i].slice(-4)) <= y)) i--
    out.splice(i + 1, 0, humanRow(n, HAND_USERS[n] || '', y)) // found by hand: no username (but the IRC rangers)
  }
  // names without a year follow Yiming; Yao Xu is last
  for (const n of later) out.push(humanRow(n, '', '')) // found by hand: no username, no year known
  if (ian) out.push(ian)
  if (r.self) out.push(humanRow('Yao Xu', G().nick, 2046))
  // Shuyang 12-06: no separate game credits; one more row after Yao Xu
  out.push(humanRow('Claude', 'claude', 2026))
  return out
}

const HOLDS = [
  [/^Gordon Hartley/, 3.5],
  [/^Dimitri Volkov/, 7, true],
  [/^Julian Morales/, 3.5, true],
  [/^Lan Shen/, 3], [/^Olu Adeyemi/, 3], [/^Kenji Watanabe/, 3],
  [/^Shuyang Lin/, 2.5],
  [/^Asha Raman/, 5, true],
  [/^Yiming Chen/, 4],
  [/^Yao Xu/, 5],
]

// The names as a montage (Shuyang 12-06: no fast-forward). Each cut: black, the sky a little darker,
// the screen a few lines above the next name that matters; it scrolls at the normal slow speed up
// to that name and holds. The found and chosen names are seen in a close-up.
const SKY = ['dusk', 'sunset', 'blue', 'night']
const END_FOX = { pos: [1.1, SC.z + 4.2], yaw: Math.PI + 0.15, pose: 'sit', y: 0.02 } // at the screen's foot, in the glow, facing the player
// Dimitri can't keep quiet at some names (Shuyang 12-06: more Dimitri in the ending). Read from the
// md table 名单间隙: | `Name` | `<dimitri> …` / `<dimitri> …` |
const asidesFor = (md) => {
  const a = md.indexOf('【名单间隙')
  const b = md.indexOf('【名单放完', a)
  const out = []
  if (a < 0) return out
  for (const row of md.slice(a, b > 0 ? b : undefined).split('\n')) {
    const m = row.match(/^\|\s*`([^`]+)`\s*\|(.*)\|\s*$/)
    if (!m) continue
    const lines = [...m[2].matchAll(/`([^`]+)`/g)].map((x) => x[1])
    if (lines.length) out.push([new RegExp('^' + m[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), lines])
  }
  return out
}
const farewellFor = (md) => {
  const a = md.indexOf('【名单放完')
  if (a < 0) return []
  const m = md.slice(a).match(/```\n([\s\S]*?)```/)
  return m ? m[1].split('\n').map((l) => l.trim()).filter(Boolean) : []
}
// per language, read when the ending runs
let ASIDES = asidesFor(SCRIPT6_ZH)
let FAREWELL = farewellFor(SCRIPT6_ZH)
const loadEnding = () => { ASIDES = asidesFor(script6()); FAREWELL = farewellFor(script6()) }
// typed lines shown as captions at the bottom of the frame, one after another
async function typed(lines, ff, slow = 1) {
  for (const l of lines) {
    const ms = Math.max(700, (Math.max(1600, 900 + l.length * 90) * slow) / ff)
    if (/^\* \w+ has quit/.test(l)) {
      // he signs off, like Asha did in 2035: in the chat too, and off the member list
      G().addMessage?.({ nick: null, text: l.slice(2), kind: 'sys' })
      G().set({ dimitriHere: false, away: { ...G().away, dimitri: true } })
    }
    await caption(l, ms)
    await sleep(250 / ff)
  }
}
async function montageNames(lines) {
  // Shuyang 12-06 (2nd pass): the scroll never stops, not for Dimitri's asides, not for the cuts;
  // the camera never moves. A cut is a fade to black and back, the screen a few lines above the next
  // name that matters, the sky one step darker.
  const LH = 88
  const H = 720
  const ff = G().fastForward ? 8 : 1
  // Shuyang 12-07: shorter segments (the whole roll was ~9 min), and he starts talking the moment the
  // name comes in at the bottom of the screen, not when it reaches the middle
  const ENTER = H / 2 / LH - 0.4 // lines between the middle and the bottom edge (~3.7)
  const BEFORE = 5 // after a cut the next name is just below the bottom edge
  const AFTER = 3 // lines past the middle before the cut (and Dimitri has finished)
  const GAP = BEFORE + AFTER + 4 // names closer than this share one segment
  const want = (l) => HOLDS.some(([re]) => re.test(l)) || ASIDES.some(([re]) => re.test(l)) || /^Claude\b/.test(l)
  const targets = []
  lines.forEach((l, i) => { if (want(l)) targets.push(i) })
  if (!targets.length || targets[0] !== 0) targets.unshift(0)
  const cutsAt = targets.filter((t, k) => k > 0 && t - targets[k - 1] > GAP) // segment starts after the first
  const N = Math.max(1, cutsAt.length)
  const mid = () => {
    const sc = globalThis.__lcScreen
    return sc ? (sc.y - sc.h / 2) / sc.lh : 0
  }
  const sky = (j) => {
    const p = Math.min(3, (3 * j) / N)
    const a = Math.min(2, Math.floor(p))
    const k = Math.min(1, p - a)
    const mins = 19 * 60 + 50 + Math.round((75 * j) / N) // 19:50 → 21:05 (script 12-06)
    G().set({
      skyMix: { a: SKY[a], b: SKY[a + 1], k, n: j }, time: k < 0.5 ? SKY[a] : SKY[a + 1],
      clock: `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`,
    })
    // from the pink sky on (12-07: in better light, in the middle of the frame): the fox sits on the walk, right in front of the player, facing the screen
    if (p >= 1 && !G().fox) G().set({ fox: END_FOX, flags: { ...G().flags, foxScripted: true } })
  }
  sky(0)
  G().set({ frozen: true, creditsSpeed: 48 * ff }) // carries on from where the boot left it, no jump
  let talk = Promise.resolve()
  const start = mid()
  const said = new Set()
  let lastUp = false
  let j = 0
  for (let k = 0; k < targets.length; k++) {
    const t = targets[k]
    while (mid() < t - ENTER) await sleep(50)
    // each aside once (r26: a name copied by hand comes round again in the hand-copied block,
    // and Lan/Kenji/Olu/Yiming were said twice)
    const aside = ASIDES.find(([re]) => re.test(lines[t] || ''))
    if (aside && !said.has(aside)) {
      said.add(aside)
      // asides queue up behind each other; the names keep moving. One whose name has long scrolled
      // past by the time it would start is dropped (r26: lines lagged the screen by 5-10 s), except
      // Claude's, which is the last thing he says
      const last = /^Claude\b/.test(lines[t] || '')
      if (last) lastUp = true // anything still waiting in the queue gives way to it
      talk = talk.then(async () => {
        if (!last && (lastUp || mid() - t > 4)) return
        await typed(aside[1], ff)
        // script eb368c2: Kenji and Asha are next to each other; two or three seconds of nothing after
        // his line before "……Asha"
        if (/^Kenji\b/.test(lines[t] || '')) await sleep(2600 / ff)
      })
    }
    const next = targets[k + 1]
    if (next == null || next - t <= GAP) continue
    // end of a segment: let the name drift up and Dimitri finish, then cut
    // (the opening segment: a few seconds of plain names first, they start mid-list)
    const until = k === 0 ? Math.max(t + AFTER, start + 6) : t + AFTER
    while (mid() < until) await sleep(50)
    await talk
    await fade(1, 700)
    j++
    sky(j)
    G().set({ creditsJump: { y: (next - BEFORE) * LH + H / 2, n: j } })
    await sleep(150)
    await fade(0, 900)
  }
  await talk
  while (mid() < lines.length + 5) await sleep(50)
}

async function waitMiddle(index) {
  for (;;) {
    await sleep(50)
    const sc = globalThis.__lcScreen
    if (sc && (sc.y - sc.h / 2) / sc.lh >= index) return
  }
}

export default async function chapter6() {
  loadEnding()
  // straight on from ch5.js (player just came up the stairs): no cut, keep the chat
  const cont = !!G().fromCh5 && G().where === 'outside'
  const keep = cont ? { messages: G().messages, nick: G().nick, fade: 0, teleport: null, away: { dimitri: false } } : {}
  setupChapter(6, {
    date: '2046-08-02', clock: '19:00', time: 'dusk', battery: 100, fade: 1, where: 'outside',
    teleport: { pos: [1.2, SC.z - 1.5], yaw: 160 }, // just out of the B23 front door, under the back of the screen
    termOpen: true, sshAllowed: true, aps: ALL_ON, fromCh5: false,
    ...keep,
  })
  G().set({
    flags: { ...G().flags, basementOpen: true, basementWired: true, b23Open: true, loggedIn: true, screenOn: false },
    credits: null, creditsSpeed: 40, creditsOnce: false, screenCorner: null, timeEase: null,
  })
  if (!G().repo?.committed) G().set({ repo: { added: G().names.map((n) => n.name).filter((n) => !NOT_STAFF.has(n)), scroll: 'loop', todo: 'asha', dimitri: true, self: true, ...(G().repo || {}), committed: true, msg: G().repo?.msg || 'today' } })

  if (cp(0)) {
    if (G().fade > 0) await fade(0, 1400)

    // 6-1 out of the B23 door, right under the back of the screen
    G().set({ face: { at: [SC.x + 3, 1.9, SC.z], stand: null, n: 1 } }) // up at the gantry, not straight overhead (playtest)
    hint('抬头看看 B23 门口头顶上的大屏。')
    objective('B23 门口头顶上的大屏')
    await waitUse('screenback', '看大屏', { replace: true })
    G().flag('screenBack') // the panel and the plug answer only from here (EN run 12-14: their texts read as the next step)
    await popup(examine('5-16', '大屏背面 / 那格空位'))
    // then down to the cabinet leaning on the east leg (playtest: never saw it)
    const pp = things.get('screenpanel').pos
    G().set({ face: { at: [pp[0], 0.5, pp[2]], stand: null, n: Math.random() } })

    // 6-2 three steps under the gantry
    objective('东侧立柱底座上那块拆下来的灯箱，装回那格空位')
    const panel = things.get('screenpanel')
    panel.hold = 1.5
    await waitUse('screenpanel', '抬起来，装回去', { replace: true })
    panel.hold = false
    G().flag('screenPanel')
    // the cabinet in the slot is the visible change; let the camera rise to it (playtest: text only)
    G().set({ face: { at: [SC.x + 3, 5.7, SC.z], stand: null, n: Math.random() } })
    await popup(['它比看起来重。', '抱着它爬上检修梯，从背面推回右下角那格空位。', '咔。'])

    objective('立柱脚下那圈电缆，插头拔出来了')
    await waitUse('screenplug', '插上插头', { replace: true })
    await closeUp('stickyPlug', { lead: '插头上贴着一张便利贴，字迹被晒得发白：', after: ['（插回立柱上的接口。）'] })
    G().flag('screenPlugged')
    // optional: open the lid after the plug and he answers (5-17, not cued)
    ;(async () => {
      const t0 = Date.now()
      while (!G().flags.screenBreaker && Date.now() - t0 < 120000) {
        if (G().lid) { G().set({ tab: 'irc' }); await play(ircNodes('5-17')); return }
        await sleep(200)
      }
    })()

    objective('立柱上的 SCREEN SERVICE 配电盒：红色闸把')
    await waitUse('screenbreaker', '推上去', { replace: true })
    await popup(['推上去。', '钢架里的风扇转起来。灯箱一格一格，咔哒，咔哒。'])
    G().flag('screenBreaker')

    objective('')
  }
  if (cp(1)) {
    // 6-3 no walk (Shuyang 12-06): the breaker goes up, cut straight to the best view, the south edge
    // of the B23 entrance paving, ~11 m from the screen, and watch it boot from there
    const lines = creditsList()
    // Shuyang 12-06: move the camera there, don't jump; after this it stays put unless the player looks around
    G().set({ frozen: true, sitting: false, zoom: VIEW_ZOOM, face: { at: VIEW_AT, stand: VIEW, glide: true, dur: 4.5, n: Math.random() } })
    await sleep(4700)
    G().set({ flags: { ...G().flags, screenPlugged: true, screenPanel: true, screenBreaker: true, screenOn: true }, credits: ['No Signal'] })
    await sleep(2600)
    G().set({ credits: ['', '', ''] })
    await sleep(1000)
    G().set({ credits: lines, creditsSpeed: 30, creditsOnce: true })
    await sleep(2500)

    // short IRC, then Dimitri stays online and says nothing
    let chatDone = false
    let rolling = false
    ;(async () => {
      await openLid()
      if (rolling) return // the names already started: this chat is over
      G().set({ tab: 'irc' })
      // the farewell block in the same md section is shown as captions after the names, not here
      const n63 = ircNodes('5-18')
      const fw = FAREWELL[0] ? FAREWELL[0].replace(/^<[^>]+>\s*/, '') : null
      await play(n63.filter((n) => !(fw && n.type === 'irc' && n.lines?.[0]?.text === fw)))
      chatDone = true
    })()
    const t1 = Date.now()
    while (!chatDone && Date.now() - t1 < (G().lid ? 60000 : 25000)) await waitFor('tick')
    await sleep(4000)
    if (G().lid) {
      hint('合上 Prismbook，看屏幕。')
      G().set({ lidCue: 'close' })
      const t2 = Date.now()
      while (G().lid && Date.now() - t2 < 20000) await waitFor('tick')
      G().set({ lidCue: null })
    }
    // cinema: no HUD at all while the names roll (Shuyang 12-06: an Esc hint sat on screen the
    // whole time). Say once that there's nothing to do, as a caption, then nothing.
    rolling = true
    G().set({ lid: false, lidCue: null, lidLocked: true, objective: '', hints: [], zoom: VIEW_ZOOM, cinema: true })
    caption('（看着就好。不用做什么。）', 4000)
    startCreditsMusic() // the only music in the game (Shuyang 12-07)

    // the names roll; the sky goes gold → pink → deep blue → night
    G().set({ clock: '19:50' })
    await montageNames(lines)
    G().set({ time: 'night', clock: '21:05', skyMix: null })
    // loop: the roll wraps as soon as the last name is off the top (EN retest 12-14c: it sat black
    // through the whole goodbye, over a minute, and read as the stop ending)
    if ((G().repo || {}).scroll !== 'stop') (async () => {
      // once the last name is off the top, start again from the bottom
      for (let i = 0; i < 1200; i++) {
        const sc = globalThis.__lcScreen
        if (!sc || sc.y >= sc.n * sc.lh + sc.h - 1) break
        await sleep(50)
      }
      if (G().credits) G().set({ creditsOnce: false, creditsSpeed: 40, creditsJump: { y: 0, n: 'loop' + Math.random() } })
    })()
    // the goodbye: no 明天见, no 待会儿见
    await sleep(1500 / (G().fastForward ? 8 : 1))
    await typed(FAREWELL, G().fastForward ? 8 : 1, 1.35) // md: slower than the asides
    // the fox gets up and trots off into the dark of the walk
    if (G().fox) {
      G().set({ fox: { path: [END_FOX.pos, [7.5, SC.z + 14], [11, SC.z + 26], [9, SC.z + 40]], speed: 1.8, rest: [30, 40], shy: 0 } })
      setTimeout(() => G().set({ fox: null, flags: { ...G().flags, foxScripted: false } }), 9000)
    }
    await sleep(1500 / (G().fastForward ? 8 : 1))

    objective('')
    G().set({ zoom: null })
    const r = G().repo || {}
    const corner = `${r.hash || 'a7c04d6'} ${r.msg || 'today'}`
    G().set({ insectsInDark: true }) // the game credits roll with only wind and crickets
    if (r.scroll === 'stop') {
      // the screen goes black and the plaza dark; the glass shows the sky again, stars this time
      G().set({ credits: ['', '', ''], creditsSpeed: 0, screenCorner: corner, screenCornerA: 1 })
      caption('最后一个名字过去，屏幕黑了。像电影的 credits 一样。', 4000)
      await sleep(4500)
      for (let a = 1; a >= 0; a -= 0.05) { G().set({ screenCornerA: a }); await sleep(60) }
      G().set({ screenCorner: null, flags: { ...G().flags, screenOn: false } })
      await sleep(7000)
      await fade(1, 2000)
    } else {
      // loop: Gordon Hartley comes up again, and the camera pulls away from the plaza
      G().set({ creditsSpeed: 40, creditsOnce: false, screenCorner: corner, screenCornerA: 1 }) // already wrapping since the last name
      // make the scroll.js choice visible (playtest: "loop" looked the same as black)
      caption('最后一个名字过去，又从第一个开始。这样不会挂。', 4500)
      await sleep(3000)
      // pull back south and rise so the camera skims just over the crape myrtle's blossoms
      // instead of going through them (user 12-07); the tree is at (0, 0), crown top ≈ 6.2 m
      G().set({ frozen: true, shot: { pos: null, look: null, path: MYRTLE_PASS } })
      await sleep(4500)
      for (let a = 1; a >= 0; a -= 0.05) { G().set({ screenCornerA: a }); await sleep(60) }
      G().set({ screenCorner: null })
      await sleep(14500) // the black starts ~20 s into the pass, well past the tree
      await fade(1, 3000)
    }

    // Shuyang 12-06: no separate game credits (Claude is the last row of the list)
    G().set({ shot: null, credits: null, flags: { ...G().flags, screenOn: false } })
    stopCreditsMusic(9) // fades out over the last cards
    await card('still here.', '', G().fastForward ? 1500 : 6000)
    try { localStorage.setItem('lastcommit.cleared', '1') } catch {} // the title's Names page opens up
    for (const n of CREDITS_NAMES) G().addName(n, 'credits') // user 12-14: the last two names are found on the roll
    await card('', `names found: ${foundCount()} / ${TOTAL}`, G().fastForward ? 1500 : 6000) // EN run: 3.5 s went by unseen
    // a clear end before the title menu (playtest)
    await card('完', 'Last Commit', 4000)
    G().set({ shot: null, credits: null, lidLocked: false, timeEase: null, frozen: false, insectsInDark: false, cinema: false })
    localStorage.removeItem('lastcommit.save')
  }
}
