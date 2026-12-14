import zhMd from '../../docs/script/ambient.md?raw'
const EN_AMB = Object.values(import.meta.glob('../../docs/script/en/ambient.md', { query: '?raw', import: 'default', eager: true }))[0]
import { G } from './store.js'
import { player } from './events.js'
import { RV } from '../world/layout.js'
import { apAt } from './Systems.jsx'
import { ircBusy } from './irc.js'
import { chime } from './audio.js'

// Short messages from Dimitri while the player walks around (docs/script/ambient.md).
// The md table gives the lines; the trigger cells are prose, so each id's condition is
// written out below. Rules (from the md): he only knows which AP the Prismbook is on;
// stay 3 s; ≥1 bar, he is online, no chat running, no terminal open, not holding E;
// each id once (flag amb_<id>, kept by saves); ≥90 s between two; no queueing.

// | `id` | chapters | trigger | `<nick> line` / `<nick> line` |
const parseAmb = (md) => {
  const out = []
  for (const row of md.split('\n')) {
    const m = /^\|\s*`(a-[\w-]+)`\s*\|/.exec(row)
    if (!m) continue
    const cells = row.split('|').map((c) => c.trim())
    const lines = [...(cells[4] || '').matchAll(/`(<[^>]+>[^`]*)`/g)].map((x) => x[1])
    if (lines.length) out.push({ id: m[1], lines })
  }
  return out
}
const AMB_ZH = parseAmb(zhMd)
const AMB_EN = EN_AMB ? parseAmb(EN_AMB) : []
// per language; an id missing from the English table keeps the Chinese line
export const ambientList = () => (G().lang === 'en' ? AMB_ZH.map((a) => AMB_EN.find((b) => b.id === a.id) || a) : AMB_ZH)

const plaza = (ap) => ap === 'plaza1' || ap === 'plaza2'
// in front of B22 (x 11..33, south face z -6), on its path or the paving below it
const b22Front = (x, z) => x > 9 && x < 35 && z > -7 && z < 1.5
const rvDist = () => Math.hypot(player.x - RV.x, player.z - RV.z)

const WHEN = {
  // from chapter 2 (day 2) on: Yao has just seen a fox (FoxFable.jsx FoxPatrol marks __lcFoxSeenAt while
  // one is in view within 14 m: the south-walk campus fox, or the 6/29 one once it gets up and trots off)
  'a-fox': (s) => s.chapter >= 2 && performance.now() - (globalThis.__lcFoxSeenAt ?? -1e9) < 20000,
  // behind the B24 ruin (B24 spans x 20..34, z 12..24), off every path: its south side
  // (plaza2 reaches it from ch1) or its east side (only b22 reaches, from ch2)
  'a-b24': (s, ap) => s.chapter <= 3 && !!ap && ((player.x > 19 && player.z > 24.5 && player.z < 34) || (player.x > 34 && player.z > 8 && player.z < 30)),
  'a-plaza': (s, ap) => s.chapter === 2 && s.date === '2046-06-15' && plaza(ap),
  'a-cafe': (s, ap) => s.chapter === 2 && s.aps.b22 === 'on' && ap === 'b22' && b22Front(player.x, player.z),
  // walking out from the RV: further from it than when the 3 s began
  'a-roof': (s, ap) => s.chapter === 2 && (s.date === '2046-06-15' || s.date === '2046-06-29') && ap === 'lot' && rvDist() > 4,
  'a-north': (s, ap) => ap === 'north' && (s.chapter === 3 || (s.chapter === 2 && s.date >= '2046-06-29' && s.flags.foxScripted === false)),
  // before going up to 2F (the office visit marks it done, see tick)
  'a-friday': (s, ap) => s.chapter === 3 && s.date === '2046-07-04' && ap === 'b23',
  'a-coin': (s, ap) => s.chapter === 5 && s.date === '2046-08-02' && plaza(ap),
  // first time inside B23's ground-floor lobby (from chapter 3, the front door fails open; user 12-14)
  'a-lobby': (s) => s.chapter >= 3 && s.where === 'b23f1',
  // landed off the slide: 2F's AP to the lobby's in four seconds (3 s wait as usual after landing)
  'a-slide': (s) => s.chapter >= 3 && s.where === 'b23f1' && !!s.flags.slid && Date.now() - s.flags.slid < 60000,
  'a-curry': (s, ap) => s.chapter === 5 && s.flags['amb_a-cafe'] && ap === 'b22' && b22Front(player.x, player.z),
}
const MOVING_OUT = { 'a-roof': true }

// whole stretches with no ambient lines (md rules)
function season(s) {
  switch (s.chapter) {
    case 1: return !!s.flags.dimitriMet // only after 1-8 ends
    case 2: return true
    case 3: return s.date < '2046-07-24' // from 7/24 evening on: nothing
    case 5: return s.date === '2046-08-02' && s.time !== 'night' // not in the pre-dawn part
    case 6: return !s.flags.used_6_screenbreaker // 2nd half of chapter 5: until the screen is fixed
    default: return false // chapter 4: he is silent
  }
}

function quiet(s) {
  return s.phase === 'play' && (s.where === 'outside' || s.where === 'b23f1') && s.signal >= 1 &&
    s.dimitriHere !== false && !s.away?.dimitri &&
    !ircBusy() && !s.suggest && !s.choice && !s.pick && !s.popup && !s.card && !s.shot &&
    !s.montage && !s.cinema && !s.frozen && !(s.fade > 0.05) && !s.teleport && !s.lidCue &&
    !s.freeInput && !s.caption && !(s.hold > 0) && !s.lying && !(s.lid && s.tab === 'term')
}

let last = -Infinity // when the last one played (performance.now)
let cand = null // { id, t0, d0 }
let showing = false

function tick() {
  const s = G()
  if (showing || !s.flags) return
  if (s.chapter === 3 && s.where === 'office' && !s.flags['amb_a-friday']) s.flag('amb_a-friday') // upstairs: too late
  if (!season(s) || !quiet(s) || performance.now() - last < 90000) return void (cand = null)
  const ap = apAt(player.x, player.z, s.where)
  const hit = ambientList().find((a) => !s.flags['amb_' + a.id] && WHEN[a.id]?.(s, ap))
  if (!hit) return void (cand = null)
  if (cand?.id !== hit.id) return void (cand = { id: hit.id, t0: performance.now(), d0: rvDist() })
  if (performance.now() - cand.t0 < 3000) return
  if (MOVING_OUT[hit.id] && rvDist() < cand.d0 + 1) return void (cand = { ...cand, t0: performance.now(), d0: rvDist() })
  cand = null
  show(hit)
}

const MOVE = /^(Key[WASD]|Arrow|Shift|Space)/
async function show(a) {
  showing = true
  last = performance.now()
  G().flag('amb_' + a.id)
  const say = (l) => {
    const m = /^<([^>]+)>\s?(.*)$/.exec(l)
    if (m) G().addMessage({ nick: m[1] === 'yaox' ? G().nick : m[1], text: m[2], kind: 'msg', mine: m[1] === 'yaox' })
  }
  // a key press only hurries the line on screen (user 12-13: one key used to drop every line after it
  // into the chat, so 'B25 的楼顶以前能上去' was the last one shown); the story taking the caption or
  // leaving play ends the whole thing
  let skip = false
  let stop = false
  const key = (e) => {
    // any key hurries, except walking (he writes while the player is on the move)
    if (!e.repeat && !MOVE.test(e.code)) skip = true
  }
  window.addEventListener('keydown', key, true)
  try {
    try { chime() } catch {}
    for (const l of a.lines) {
      say(l)
      if (stop) continue
      skip = false
      // reading time: CJK by character, English by word (EN blind run: lines timed out mid-read)
      const cjk = (l.match(/[\u3400-\u9fff]/g) || []).length
      const words = l.replace(/[\u3400-\u9fff]/g, ' ').split(/\s+/).filter(Boolean).length
      const ms = Math.min(7000, Math.max(2600, 1400 + cjk * 130 + words * 330))
      const t0 = performance.now()
      const open = G().lid // Prismbook open: the line is just in the chat
      if (!open) G().set({ caption: l })
      // a key right as the line appears doesn't count: at least 0.8 s on screen
      while (!stop && (performance.now() - t0 < 800 || (!skip && performance.now() - t0 < ms))) {
        await new Promise((r) => setTimeout(r, 100))
        if (!open && G().caption !== l) stop = true // the story took the caption line
        if (G().phase !== 'play') stop = true
      }
      if (G().caption === l) G().set({ caption: null })
      if (!stop) await new Promise((r) => setTimeout(r, 350))
    }
  } finally {
    window.removeEventListener('keydown', key, true)
    if (a.lines.includes(G().caption)) G().set({ caption: null })
    last = performance.now()
    showing = false
  }
}

if (!globalThis.__lcAmbient) globalThis.__lcAmbient = setInterval(() => tick(), 250)
export const ambientDebug = { tick, reset: () => { last = -Infinity; cand = null }, show: (id) => show(ambientList().find((a) => a.id === id)), list: () => ambientList() }
globalThis.__lcAmbientDebug = ambientDebug
