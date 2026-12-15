import { G } from '../store.js'
import { ROOMS } from '../../world/layout.js'
import { card, fade, objective, sleep, teleport, waitFor, waitUse, hint } from '../director.js'

export const RV_IN = [ROOMS.rv.x + 0.5, ROOMS.rv.z + 0.6]

export function check(i, note) {
  const c = [...G().checklist]
  if (c[i]) c[i] = { ...c[i], done: true, note }
  G().set({ checklist: c })
}

export function checklist(...items) {
  G().set({ checklist: items.map((text) => ({ text, done: false })) })
}

// Start a day: black, date card, then fade in where the player wakes up.
export async function newDay({ date, label, clock, time = 'morning', where = 'rv', pos = RV_IN, yaw = 90, patch = {} }) {
  if (G().fade < 1) await fade(1, 900)
  G().set({ date, clock, time, where, floorY: 0, sitting: false, lying: false, teleport: { pos, yaw }, lid: false, ...patch })
  await card(label || date.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, '$1 年 $2 月 $3 日'), null, 2200)
  await fade(0, 1200)
}

export async function endChapter(title) {
  await fade(1, 2200)
  await sleep(1200)
  await card(title, null, 3000)
}

// Go to bed in the RV (optionally open the lid for the last chat first).
// Scene over, next beat is in the RV: fade and cut there, never a forced walk back.
export async function cutToRv({ label, clock, time, patch = {} } = {}) {
  await fade(1, 1200)
  G().set({ where: 'rv', floorY: 0, sitting: false, lying: false, lid: false, ...(clock ? { clock } : {}), ...(time ? { time } : {}), ...patch })
  teleport('rv', RV_IN, 90)
  if (label) await card(label, null, 2000)
  else await sleep(500)
  await fade(0, 1200)
}

// The story needs a Prismbook tab (IRC or terminal): cue until the player is there.
export async function toTab(tab) {
  G().set({ needTab: tab })
  await waitFor('tick', () => G().lid && G().tab === tab)
  G().set({ needTab: null })
}

// Wait for a terminal command, cueing "open the lid / Alt+2" while the player isn't in the terminal.
export async function termStep(name) {
  G().set({ needTab: 'term' })
  // e.g. after Continue: the terminal starts local, so say how to get back in
  if (G().flags.loggedIn && !G().term?.prompt?.startsWith('dimitri@')) hint('终端里输入 ssh dimitri@10.0.3.1 连回去')
  await waitFor('term', (d) => d === name)
  G().set({ needTab: null })
}

// A two-way choice on screen (number keys 1 / 2; Enter never picks). Resolves with the index.
export function pick(question, options) {
  return new Promise((resolve) => {
    G().set({ pick: { question, options, resolve: (i) => { G().set({ pick: null }); resolve(i) } } })
  })
}

export async function goToBed(text = '回 RV 休息') {
  objective(text)
  if (G().where !== 'rv') await cutToRv()
  await waitUse('rvbed', '躺下', { replace: true })
  lieDown()
  objective('')
}

// A multi-part objective that drops each part as it's done: const t = todo(['a', 'b']); t.done('a')
export function todo(items, prefix = '') {
  const left = [...items]
  const show = () => objective(left.length ? prefix + left.join(' · ') : '')
  show()
  return {
    done(x) {
      const i = left.indexOf(x)
      if (i >= 0) left.splice(i, 1)
      show()
    },
  }
}

// The story needs the Prismbook open: an on-screen cue ("new message · B") and a chime.
export async function openLid(text, cue = 'msg') {
  if (G().lid) return
  if (text) hint(text)
  // the tab is set before it opens (EN run 12-14: "press B" for a message opened on the terminal for a frame)
  G().set({ lidCue: cue, ...(cue === 'msg' ? { tab: 'irc' } : {}) })
  await waitFor('lid', (v) => v)
  // "new message" opens on the chat, not whatever tab was left open (playtest: notes tab)
  G().set({ lidCue: null, ...(cue === 'msg' ? { tab: 'irc' } : {}) })
}

export async function closeLid() {
  if (!G().lid) return
  G().set({ lidCue: 'close' })
  await waitFor('lid', (v) => !v)
  G().set({ lidCue: null })
}

// Basement cot (Shuyang 12-07: sitting didn't change the view). Glide onto the cot and drop the eye
// to seat (or pillow) height, facing the desk with the machine.
export function sitOnCot({ lying = false } = {}) {
  const b = ROOMS.basement
  // sit: on the cot's edge, eye at seat height, facing the desk. lie: head on the cot, looking up at
  // the ceiling where the machine's green light blinks (Shuyang 12-07: the two looked the same)
  const at = lying ? [b.x + 3.3, 3.2, b.z - 4.0] : [b.x + 2.85, 1.12, b.z - 4.62]
  const stand = lying ? [b.x + 4.9, b.z - 3.4] : [b.x + 4.6, b.z - 2.85]
  G().set({ sitting: true, lying, face: { at, stand, glide: true, dur: lying ? 1.6 : 1.2, n: Math.random() } })
}

// RV bed (12-07: it's a bed now, not a fold-down bench). Sit: on its edge, looking across the van at
// the table and the window. Lie: head on the pillow, looking up at the ceiling and the window.
export function sitOnRvBed() {
  const r = ROOMS.rv
  G().set({ sitting: true, lying: false, face: { at: [r.x + 0.35, 1.0, r.z + 2.6], stand: [r.x - 0.3, r.z - 2.3], glide: true, dur: 1.1, n: Math.random() } })
}

export function lieDown() {
  const r = ROOMS.rv
  G().set({ sitting: true, lying: true, face: { at: [r.x + 0.5, 2.25, r.z - 0.6], stand: [r.x - 0.65, r.z - 2.9], glide: true, dur: 1.6, n: Math.random() } })
}

// Let the HUD clock run forward to `to` ('HH:MM') over `ms`, a minute at a time, instead of jumping
// (zh blind run 12-15: 19:07 → 20:31 and 10:16 → 12:20 with no cue). Stops if something else sets the clock.
export async function passClock(to, ms = 6000) {
  const mins = (c) => { const [h, m] = String(c).split(':').map(Number); return h * 60 + m }
  const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
  let m = mins(G().clock)
  const end = mins(to)
  if (!(end > m)) return G().set({ clock: to })
  const step = Math.max(16, ms / (end - m))
  while (m < end) {
    const cur = mins(G().clock)
    if (Math.abs(cur - m) > 2) return // the story moved the clock itself (the 12 s minute tick is fine)
    m = Math.max(m, cur) + 1
    G().set({ clock: fmt(m) })
    await sleep(G().fastForward ? 1 : step)
  }
}
