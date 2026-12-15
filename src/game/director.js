import { G } from './store.js'
import { emit, on, player, waitFor } from './events.js'
import { play } from './irc.js'
import { ircNodes } from '../story/script.js'
import { eggLines, gotLine, takeEgg, EGG_ART, eggStyle } from './names.js'

export { sleep } from './events.js'
import { sleep } from './events.js'
import { L } from './i18n.js'
import { inStair, STAIR_FOOT, STAIR_TOP } from './b23.js'

// ---- interactables -------------------------------------------------------
// The world registers what can be looked at; the story decides what's active.
// Registries live on globalThis: when a script md or another module changes while the
// dev server runs, Vite re-executes this file, and a fresh empty Map here made every
// E prompt vanish (the running chapter still held the old one).
export const things = (globalThis.__lcThings ||= new Map()) // id -> { id, pos:[x,y,z], range, prompt, where, text, hold, when }

// cards eat Enter: a key meant for the chat must not skip past a title card (playtest)
if (typeof window !== 'undefined' && !globalThis.__lcCardKey) {
  globalThis.__lcCardKey = true
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && G().card) {
      globalThis.__lcIntroKey?.(e) // the typed opening (1-0) takes Enter itself
      e.preventDefault()
      e.stopImmediatePropagation()
    }
  }, true)
}

// E range in three sizes (Shuyang 12-07, "你是怎么选trigger范围的"): small things 1.6 m, furniture and
// devices 2.2 m, big things and doors 3 m. A per-thing range is snapped to the nearest size; only
// far views (the plaza screen, > 4 m) and things with their own aim keep theirs.
const SIZES = [1.6, 2.2, 3]
const snap = (r) => (r > 4 ? r : SIZES.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a)))
export function thing(def) {
  const range = def.range == null ? 2.2 : def.aim ? def.range : snap(def.range)
  things.set(def.id, { where: 'outside', ...def, range })
}

// ids the story is currently waiting on (shown even if they have no text)
const wanted = (globalThis.__lcWanted ||= new Map()) // id -> { prompt, replace }

export function isActive(t) {
  if (wanted.has(t.id)) return true
  if (t.when && !t.when(G())) return false
  return !!(t.text || t.onUse || t.art) // art: close-up things (aec0295) have no text of their own
}

export function isWanted(id) {
  return wanted.has(id)
}

// hold may depend on state (a function of the store): the roof cable only needs a hold once there's tape
export const holdOf = (t) => (typeof t?.hold === 'function' ? t.hold(G()) : t?.hold)

export function promptFor(t) {
  return wanted.get(t.id)?.prompt || (typeof t.prompt === 'function' ? t.prompt(G()) : t.prompt)
}

// Wait until the player uses one of the ids. By default the thing's own text/onUse
// runs first; with replace the story handles it alone.
// early: a thing the player already looked at earlier in this chapter counts (Shuyang 12-06: let
// the player do things out of order; usedEarly() flags live in store.flags, so saves keep them).
export const usedKey = (id) => `used_${G().chapter}_${id}`
export const usedEarly = (id) => !!G().flags[usedKey(id)]
// Task timeline (user 12-07): doing something early only counts once the task was given. assign()
// stamps when a task is handed out (kept across Continue), usedSince() checks the use came after it.
// used_* flags hold the time of the use (older saves: true, which never counts as "after").
export function assign(task) {
  if (!G().flags['task_' + task]) G().flag('task_' + task, Date.now())
}
export const usedSince = (id, task) => {
  const u = G().flags[usedKey(id)]
  return typeof u === 'number' && u >= (G().flags['task_' + task] || Infinity)
}
export async function waitUse(id, prompt, { replace = false, early = false, since = null } = {}) {
  const ids = Array.isArray(id) ? id : [id]
  if (early) {
    const done = ids.find((i) => (since ? usedSince(i, since) : usedEarly(i)))
    if (done) return done
  }
  for (const i of ids) wanted.set(i, { prompt: prompt || things.get(i)?.prompt || '查看', replace })
  // one outdoor thing to find: the compass points at it (only shown from afar)
  const t = things.get(ids[0])
  const mark = t ? setTarget(t.pos[0], t.pos[2], 'use', t.where || 'outside') : null
  if (mark) mark.id = ids[0]
  const used = await waitFor('use', (d) => ids.includes(d))
  for (const i of ids) wanted.delete(i)
  clearTarget(mark)
  return used
}

// ---- compass target --------------------------------------------------------
// Where the current objective is, for the compass at the top of the screen.
let markN = 0
export function setTarget(x, z, kind = 'go', where = 'outside') {
  const m = { x, z, kind, where, n: ++markN }
  marks.push(m)
  G().set({ target: m })
  return m
}
// several things can be wanted at once (e.g. fountain and B21 door): when one is done,
// the compass goes back to the one still open
const marks = []
export function clearTarget(m) {
  if (!m) return
  const i = marks.findIndex((x) => x.n === m.n)
  if (i >= 0) marks.splice(i, 1)
  if (G().target?.n === m.n) G().set({ target: marks[marks.length - 1] || null })
}
// the outside door of each interior, and the way out from inside
export const ROOM_DOOR = { rv: 'rvdoor', b23f1: 'b23door', office: 'b23door', basement: 'b23stairs', roof: 'ladder' }
export const ROOM_EXIT = { rv: 'rvexit', b23f1: 'b23exit', basement: 'basementexit', roof: 'ladderdown' }

// Where the compass should point for a target that may be in another place than the player:
// out of the room first, then to the door of the room the target is in.
const RV_FRONT = [-42.6, 26.6] // a step out from the RV door, east side
export function compassAim(t, where) {
  const tw = t.where || 'outside'
  if (tw === where) return { x: t.x, z: t.z }
  // B23's two floors (user 12-14): the office is up the stair from the lobby, everything else down it
  if (where === 'office') return STAIR_TOP
  if (where === 'b23f1' && tw === 'office') return STAIR_FOOT
  if (where !== 'outside') {
    const ex = things.get(ROOM_EXIT[where])
    return ex ? { x: ex.pos[0], z: ex.pos[2] } : null
  }
  // the spot in front of the door, not the door in the wall (playtest r26: the RV mark sat on the body)
  const ex = tw === 'rv' ? RV_FRONT : null
  if (ex) return { x: ex[0], z: ex[1] }
  const door = things.get(ROOM_DOOR[tw])
  return door ? { x: door.pos[0], z: door.pos[2] } : { x: t.x, z: t.z }
}

export function unwant(id) {
  wanted.delete(id)
  // a waitUse that lost a race (e.g. the RV bench while the player walked about) must not leave its compass mark behind
  for (const m of marks.filter((x) => x.id === id)) clearTarget(m)
}
export function clearAllTargets() {
  marks.length = 0
  G().set({ target: null })
}

let busy = false
// Called by the HUD when E is pressed (or held long enough) on a thing.
export async function use(id) {
  if (busy) return
  const t = things.get(id)
  const w = wanted.get(id)
  busy = true
  // turn to face it (and, for things with something to read, step round to the front: stand)
  if (t && !holdOf(t) && t.face !== false) G().set({ face: { at: t.lookAt || t.pos, stand: t.stand || null, n: Math.random() } })
  try {
    if (t?.stand) await new Promise((r) => setTimeout(r, 480))
    if (!w || !w.replace) {
      if (t?.onUse && (!t.when || t.when(G()) || w)) await t.onUse()
      else if (t?.art) {
        // a close-up of something with writing on it: its own art (user 12-13), narration around it
        const val = (v) => (typeof v === 'function' ? v(G()) : v)
        await closeUp(val(t.art), { lead: val(t.lead) || [], after: val(t.after) || [], title: t.title })
      } else if (t?.text) {
        const lines = typeof t.text === 'function' ? t.text(G()) : t.text
        if (lines?.length) await popup(lines, t.title)
      }
      // a name hidden on it (the name hunt, no hints): copied on the first look
      const egg = eggLines(id)
      if (egg) {
        const n = takeEgg(id)
        const got = gotLine(n)
        const art = EGG_ART[id]
        if (art) await closeUp(art, { lead: egg.lines[0], after: got ? [got] : [] })
        else await popup(got ? [...egg.lines, '', got] : egg.lines, null, eggStyle(id))
      }
    }
  } finally {
    busy = false
  }
  if (t) G().flag(usedKey(id), Date.now())
  if (w) emit('use', id)
}

// ---- presentation --------------------------------------------------------
export function objective(text) {
  G().set({ objective: text })
}

export function hint(text) {
  // a hint belongs to the Prismbook state it was given in (user 12-14: "合上 Prismbook" stayed on screen
  // after it was closed): Guide only shows it while the lid is still that way
  G().set({ hints: [...G().hints.slice(-4), text], hintLid: !!G().lid })
}

// A close-up of a thing: its in-world art big, a narration line above (lead) and below (lines).
// art 'petBoard' = the Fe's Kitchen board with the pinned prints (GameUI PetBoardView).
export function closeUp(art, { lead = [], after = [], title } = {}) {
  return popup(after, title, 'art', { art, lead: Array.isArray(lead) ? lead : [lead] })
}

export async function popup(lines, title, style, extra = {}) {
  G().set({ popup: { lines: Array.isArray(lines) ? lines : String(lines).split('\n'), title, style, ...extra } })
  await waitFor('popupClosed')
}

// time to read a line: CJK by character, English by word
export function readMs(l) {
  const cjk = (l.match(/[\u3400-\u9fff]/g) || []).length
  const words = l.replace(/[\u3400-\u9fff]/g, ' ').split(/\s+/).filter(Boolean).length
  return Math.min(7000, Math.max(2600, 1400 + cjk * 130 + words * 330))
}
export async function caption(text, ms = 3000) {
  G().set({ caption: text })
  // English runs longer than the Chinese the timing was set for (EN blind run: lines timed out)
  await sleep(G().lang === 'en' ? Math.max(ms, readMs(L(text))) : ms)
  if (G().caption === text) G().set({ caption: null })
}

export async function fade(to, ms = 1200) {
  // the picture is coming back: the "loading" line has had its time (r26: it lingered after Continue)
  if (to < 1 && G().loading) G().set({ loading: false })
  const from = G().fade
  const t0 = performance.now()
  while (true) {
    const k = Math.min(1, (performance.now() - t0) / ms)
    G().set({ fade: from + (to - from) * k })
    if (k >= 1) break
    await sleep(16)
  }
}

export async function card(title, sub, ms = 2800) {
  // chapter title cards stay a little longer, they were easy to miss
  if (/^第.章 ·/.test(title)) ms = Math.max(ms, 3800)
  G().set({ card: { title, sub, end: /^第.章 完$/.test(title) }, loading: false })
  await sleep(ms)
  G().set({ card: null })
}

// Opening (1-0, script 12-07): white print text typed out on black, one character at a time,
// paragraph after paragraph, earlier ones stay. Enter finishes the paragraph being typed; once all
// are typed, Enter goes on.
export async function introType(paras) {
  let enter = null
  globalThis.__lcIntroKey = () => enter?.()
  const pressed = () => new Promise((r) => { enter = r })
  const shown = []
  const show = (typing) => G().set({ card: { type: [...shown], typing }, loading: false })
  const { keyClick } = await import('./audio.js')
  try {
    await sleep(1200)
    for (const p of paras) {
      let done = false
      const skip = pressed().then(() => { done = true })
      shown.push('')
      for (let i = 1; i <= p.length && !done; i++) {
        shown[shown.length - 1] = p.slice(0, i)
        show(true)
        if (p[i - 1].trim()) keyClick()
        const ch = p[i - 1]
        await Promise.race([sleep(G().fastForward ? 5 : ch === '\n' ? 380 : /[，。,.]/.test(ch) ? 260 : /[\u3000-\u9fff]/.test(ch) ? 95 : 48), skip])
      }
      shown[shown.length - 1] = p
      show(false)
      await Promise.race([sleep(G().fastForward ? 50 : 1300), skip])
    }
    show(false)
    let go = false
    pressed().then(() => { go = true })
    while (!go) await sleep(100) // sleep, so quitting to the title still cancels this
  } finally {
    globalThis.__lcIntroKey = null
    G().set({ card: null })
  }
  await sleep(400)
}

export function teleport(where, pos, yaw = 0) {
  G().set({ where, teleport: { pos, yaw } })
}

export async function lid(open = true) {
  if (G().lid === open) return
  await waitFor('lid', (v) => v === open)
}

export async function irc(id, opts = {}) {
  const nodes = ircNodes(id, opts.from, opts.to)
  if (!opts.auto) await lid(true)
  // a chat opens on the chat (playtest: the lid reopened on the notes page for !checkin)
  if (G().tab === 'notes') G().set({ tab: 'irc' })
  return play(nodes, opts)
}

export function near(x, z, r) {
  return Math.hypot(player.x - x, player.z - z) < r
}

export async function reach(x, z, r = 3) {
  const m = setTarget(x, z)
  while (!near(x, z, r) || G().where !== 'outside') await waitFor('tick')
  clearTarget(m)
}

export async function arrive(where) {
  // the office is reached on foot through the lobby and up the stair: aim at its top, done once off it
  if (where === 'office') {
    const m = G().where !== 'office' ? setTarget(STAIR_TOP.x, STAIR_TOP.z, 'go', 'office') : null
    while (G().where !== 'office' || inStair(player.x, player.z)) await waitFor('tick')
    return clearTarget(m)
  }
  const door = things.get(ROOM_DOOR[where])
  const ex = where === 'rv' ? RV_FRONT : null
  const m = door && G().where !== where ? setTarget(ex ? ex[0] : door.pos[0], ex ? ex[1] : door.pos[2], 'go', 'outside') : null
  while (G().where !== where) await waitFor('tick')
  clearTarget(m)
}

export function setScene(patch) {
  G().set(patch)
}

export { emit, on, waitFor, play }

// Time skip: the Prismbook screen scrolls through days of chat on its own, cut with a
// few wordless shots of the campus. groups: [{ nodes, date, shot, patch }]
export async function timeSkip(groups) {
  const back = { x: player.x, z: player.z, where: G().where, floorY: G().floorY }
  // stand up first: a montage that starts in bed showed a tilted RV under the lid (playtest)
  G().set({ frozen: true, lidLocked: true, inputLocked: '……', montage: true, lying: false, sitting: false })
  let k = 0
  let lastDate = null
  for (const g of groups) {
    if (g.patch) G().set(g.patch)
    // every new day gets its own date card, so the days don't blur together
    if (g.date && g.date !== lastDate) {
      lastDate = g.date
      const d = new Date(g.date + 'T12:00:00')
      await fade(1, 450)
      G().set({ lid: false, shot: null, date: g.date })
      await card(`${d.getMonth() + 1} 月 ${d.getDate()} 日`, '星期' + '日一二三四五六'[d.getDay()], 1700)
      // a day with only a chat: the RV in the evening behind the lid, not wherever the player stood
      if (!g.shot) {
        G().set({ shot: { pos: [-40.5, 1.5, 30.5], look: [-44, 1.2, 26], drift: [0.02, 0, -0.03] } })
        await fade(0, 400)
      }
    }
    if (g.shot) {
      await fade(1, 500)
      G().set({ lid: false, shot: g.shot, clock: g.clock || '10:30' })
      await fade(0, 600)
      if (g.caption) caption(g.caption, 3000)
      await sleep(g.hold || 3800)
      // a chat that follows stays on this shot, under the lid (playtest: cutting back to the
      // player's own spot in between was disorienting)
      if (!g.nodes) {
        await fade(1, 500)
        G().set({ shot: null })
        await fade(0, 400)
      }
    }
    if (g.nodes) {
      G().set({ lid: true, tab: 'irc', date: g.date || G().date, inputLocked: null, clock: '19:05' })
      // say what this is: the montage chat reads like a stuck scene otherwise (playtest)
      if (!k) hint('那几天晚上的聊天。按 Enter 读下一行')
      const day = (g.date || '').slice(5)
      let mins = 19 * 60 + 5
      // same pace as every other chat: Yao Xu's lines wait for Enter, Enter on empty skips ahead
      await play(g.nodes, {
        manual: true,
        // evening of that day, always moving forward a few minutes per line
        stamp: () => {
          mins += 3 + ((k++ * 7) % 9)
          G().set({ clock: `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}` })
          return `[${day} ${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}]`
        },
      })
      // the day ends when the player says so
      G().set({ suggest: '（下一天 →）' })
      await waitFor('sent')
      G().set({ suggest: null, inputLocked: '……' })
    }
  }
  G().set({ lid: false, shot: null, lidLocked: false, inputLocked: null, frozen: false, montage: false, where: back.where, floorY: back.floorY, teleport: { pos: [back.x, back.z], yaw: 0 } })
}

// Compact time skip (12-06 pacing pass): one title card at most, then shots with their day's chat
// typed over the picture (store.ticker, bottom left, IRC style), ~1.5 s a line, Enter hurries.
// No per-day date cards (the date sits small in a corner, store.montageDate), no "next day" step.
// groups: [{ date, shot, nodes, patch, later, caption, hold, clock }]
export async function montage(groups, { title, sub, pace = 1500 } = {}) {
  const back = { x: player.x, z: player.z, where: G().where, floorY: G().floorY }
  const ff = G().fastForward ? 6 : 1
  let hurry = false
  const onKey = (e) => { if (e.key === 'Enter' || e.key === ' ') hurry = true }
  window.addEventListener('keydown', onKey, true)
  const wait = async (ms) => {
    const t0 = Date.now()
    while (Date.now() - t0 < ms / ff && !hurry) await sleep(40)
    hurry = false
  }
  G().set({ frozen: true, lidLocked: true, lid: false, montage: true, lying: false, sitting: false, ticker: [] })
  await fade(1, 600)
  if (title) await card(title, sub || null, 2600)
  const { nick, firstNick } = G()
  const sub2 = (t) => t.replace(/\byaox?\b/g, (w) => (w === 'yaox' ? nick : firstNick)) // one pass
  for (const g of groups) {
    if (g.patch) G().set(g.patch)
    const d = g.date ? new Date(g.date + 'T12:00:00') : null
    G().set({
      shot: g.shot || { pos: [-40.5, 1.5, 30.5], look: [-44, 1.2, 26], drift: [0.02, 0, -0.03] },
      date: g.date || G().date, clock: g.clock || G().clock, ticker: [],
      montageDate: d ? `${d.getMonth() + 1} 月 ${d.getDate()} 日` : null,
    })
    await sleep(120)
    await fade(0, 700)
    // things that change while the shot is up: later [[ms, patch], ...] (ch2: the AP light goes green)
    for (const [ms, p] of g.later || []) setTimeout(() => G().montage && G().set(typeof p === 'function' ? p() : p), ms / ff)
    if (g.caption) caption(g.caption, 3500)
    const lines = (g.nodes || []).flatMap((n) => (n.type === 'irc' ? n.lines : []))
    if (!lines.length) await wait(g.hold || 3500)
    await wait(600)
    for (const l of lines) {
      const who = l.nick === 'yaox' ? nick : l.nick
      const text = sub2(l.text || '')
      // the corner date follows the chat's own stamps (EN blind run: 07-26 lines under "7 月 27 日")
      const sd = /^(?:\d{4}-)?(\d{2})-(\d{2})/.exec(l.stamp || '')
      if (sd) G().set({ montageDate: `${+sd[1]} 月 ${+sd[2]} 日` })
      const row = { nick: who, text, kind: l.kind || 'msg', stamp: l.stamp || null, mine: l.nick === 'yaox' }
      G().set({ ticker: [...G().ticker.slice(-5), row] })
      // the chat log keeps them too
      G().addMessage(l.kind === 'msg' || !l.kind ? { nick: who, text, kind: 'msg', mine: row.mine } : { nick: who, text, kind: l.kind })
      if (/is away/.test(text)) G().set({ away: { ...G().away, [l.nick]: true } })
      await wait(Math.max(pace, 700 + text.length * 45))
    }
    if (lines.length) await wait(g.hold || 1200)
    await fade(1, 600)
  }
  window.removeEventListener('keydown', onKey, true)
  G().set({ ticker: null, montageDate: null, shot: null, cloudShot: null, lunchShot: null, nestShot: null, lidLocked: false, inputLocked: null, frozen: false, montage: false, where: back.where, floorY: back.floorY, teleport: { pos: [back.x, back.z], yaw: 0 } })
}
