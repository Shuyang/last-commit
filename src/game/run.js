import { G, INITIAL, useGame } from './store.js'
import { ABORT, abortRun } from './events.js'
import { stopCreditsMusic } from './music.js'
import { B23_F1, DEFAULT_APS, f1Office, ROOMS, RV_AP } from '../world/layout.js'
import { registerThings } from './things.js'
import { card, clearAllTargets, fade, sleep } from './director.js'
import { t } from './i18n.js'
import { player } from './events.js'
import { remoteShell } from './shell.js'
import { resetReplies } from './irc.js'
import * as ch1 from './chapters/ch1.js'
import * as ch2 from './chapters/ch2.js'
import * as ch3 from './chapters/ch3.js'
import * as ch4 from './chapters/ch4.js'
import * as ch5 from './chapters/ch5.js'
import * as ch6 from './chapters/ch6.js'
import './ambient.js' // Dimitri's short lines while walking (docs/script/ambient.md)

const KEY = 'lastcommit.save'

export function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    // saves from before the old names left the code (12-08): repo.todo 'priya' → 'asha', repo.linyao → repo.self
    const r = s?.snap?.repo
    if (r) {
      if (r.todo === 'priya') r.todo = 'asha'
      if ('linyao' in r) { r.self = r.linyao; delete r.linyao }
    }
    // saves from before 12-11 kept the RV's AP yellow through the ch3 smoke (no signal in the RV on Continue)
    if (s?.snap?.aps?.[RV_AP] === 'yellow') s.snap.aps[RV_AP] = 'on'
    // saves from inside the old B21 lobby (gone 12-14): stand in B23's ground-floor lobby instead
    if (s?.snap?.where === 'lobby') {
      s.snap.where = 'b23f1'
      s.snap.floorY = ROOMS.b23f1.y
      if (s.pos) s.pos = [ROOMS.b23f1.x + f1Office(...B23_F1.door)[0], ROOMS.b23f1.z + f1Office(...B23_F1.door)[1], 180]
    }
    // v2 saves from before the five-chapter merge (12-06): chapter 5 gained sections
    // (old 0 that night, 1 decision, 2 names, 3 vim, 4 commit → new 0, 2, 3, 4, 5)
    if (s && (s.v || 2) < 3 && s.chapter === 5 && s.section > 0) {
      s.section = [0, 2, 3, 4, 5][s.section] ?? s.section
      s.v = 3
    }
    return s
  } catch {
    return null
  }
}

// ---- checkpoints -------------------------------------------------------------
// Each chapter is split into numbered sections: `if (cp(n)) { ... }`. Reaching a
// section saves a snapshot of the game state and where the player stands. Continue
// skips the earlier sections and restores that snapshot, so quitting never sends the
// player further back than the start of the current section.
const SKIP = new Set(['set', 'flag', 'addMessage', 'addName', 'note', 'setAp', 'termPrint', 'termSet',
  'phase', 'locked', 'focus', 'hold', 'teleport', 'popup', 'card', 'caption', 'choice', 'suggest', 'freeInput',
  'toast', 'shot', 'target', 'loading', 'lang', 'signal', 'fastForward', 'zoom', 'skyMix', 'creditsJump', 'cinema', 'vimHandler', 'nightEdits', 'emitVim', 'bootLines', 'fade'])

function snapshot() {
  const s = G()
  const snap = {}
  for (const [k, v] of Object.entries(s)) if (!SKIP.has(k) && typeof v !== 'function') snap[k] = v
  return JSON.parse(JSON.stringify(snap))
}

const ITEM_FLAGS = new Set(['panelClean', 'wireSeen', 'tapeTaken', 'cableFixed', 'fuseTaken', 'ap22Opened', 'dimitriIntro', 'basementSeen', 'badgedOnce', 'pineSeen', 'cafeTalk', 'boardRead', 'tableSeen', 'cardRead', 'talkBoard', 'talkTable', 'talkCard', 'photoFound', 'cafeDone', 'petPin_adobo', 'petPin_latency', 'petPin_panic', 'petPin_echo', 'petPin_mop', 'petPin_dimitri', 'petVote', 'petVoted', 'b23Released', 'slideRead', 'slid', 'martianTaken', 'closetOpen'])

let resume = null // the save being continued, until its section is reached

function saveGame(chapter, section = 0) {
  const s = G()
  const data = { v: 3, chapter, section, nick: s.nick, firstNick: s.firstNick, names: s.names, flags: s.flags, notes: s.notes }
  if (section > 0) Object.assign(data, { snap: snapshot(), pos: [player.x, player.z, player.yaw || 0] })
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch (e) {
    console.warn('save failed', e)
  }
}

export function cp(n, { dark = false } = {}) {
  const ch = G().chapter
  if (resume && resume.chapter === ch && resume.section > 0) {
    if (n < resume.section) return false
    if (n === resume.section) {
      const { snap, pos } = resume
      resume = null
      G().set({ ...snap, loading: false, fade: 1, popup: null, card: null, shot: null, lidCue: null, lid: false, needTab: null, pick: null, target: null, teleport: { pos: [pos[0], pos[1]], yaw: pos[2] } })
      // the remote shell is a function, so it isn't in the snapshot
      if (G().term?.prompt?.startsWith('dimitri@')) G().termSet({ handler: remoteShell })
      // sections that open on a black screen fade in by themselves
      if (!dark) fade(0, 1200)
      return true
    }
  }
  resume = null
  saveGame(ch, n)
  return true
}

// Between checkpoints, keep the saved spot up to date every few seconds, so Continue
// puts the player back where they quit (the story resumes from the section start).
setInterval(() => {
  const s = G()
  if (s.phase !== 'play' || resume || s.shot || s.montage || s.frozen || s.fade > 0.5 || s.teleport) return
  let save
  try {
    save = JSON.parse(localStorage.getItem(KEY))
  } catch {
    return
  }
  if (!save?.snap || save.chapter !== s.chapter) return
  save.pos = [player.x, player.z, player.yaw || 0]
  save.snap.where = s.where
  save.snap.floorY = s.floorY
  save.snap.sitting = false
  // things picked up or fixed out of order (12-06 freedom): keep them, so Continue
  // doesn't ask for them again. Story flags stay at the section start.
  for (const [k, v] of Object.entries(s.flags || {})) if (k.startsWith('used_') || k.startsWith('task_') || k.startsWith('amb_') || ITEM_FLAGS.has(k)) save.snap.flags[k] = v
  if (s.flags.cableFixed) save.snap.charging = s.charging
  localStorage.setItem(KEY, JSON.stringify(save))
}, 3000)

// While continuing, chapter intros (title card etc.) are skipped too.
export const resuming = () => !!(resume && resume.section > 0 && resume.chapter === G().chapter)

// Chapters are imported up front (Shuyang 12-07: from chapter select the game went back to the
// title after each chapter; a lazy chunk that fails to load, or the dev server reloading the page
// when it first sees a chapter, both ended the run). They are small; the world is what's heavy.
const CHAPTERS = {
  1: () => ch1, 2: () => ch2, 3: () => ch3, 4: () => ch4, 5: () => ch5, 6: () => ch6,
}

// Common state at the start of a chapter, so chapter select works on its own.
// straight on from the chapter before in this session (not a chapter picked on the title screen):
// the battery carries over instead of jumping to the chapter's preset (EN blind run: 100→36→45→78→36)
export const carryBattery = (n, v) => (G().phase === 'play' && G().chapter === n - 1 ? G().battery : v)
export function setupChapter(n, patch = {}) {
  resetReplies()
  clearAllTargets()
  G().set({
    chapter: n,
    phase: 'play',
    hasPrism: n > 1,
    lying: false,
    dimitriHere: true, // on the member list from first boot, away until ch1 1-8 ("* dimitri is back")
    prismOn: n > 1,
    screen: n > 1 ? 'main' : 'off',
    charging: n > 1,
    lid: false,
    lidCue: null,
    tab: 'irc',
    termOpen: n >= 4,
    aps: { ...DEFAULT_APS, ...(n >= 2 ? {} : {}) },
    messages: [],
    checklist: [],
    hints: [],
    objective: '',
    suggest: null,
    choice: null,
    inputLocked: null,
    freeInput: null,
    smoke: 0,
    time: 'morning',
    where: 'outside',
    floorY: 0,
    shot: null,
    sitting: false,
    frozen: false,
    drop: null, // ch1 supply drone flight in progress { t0 }
    track: null, // { at: () => [x,y,z] } camera eases onto a moving thing
    lunchShot: null, // ch2 2-5a 6/21 beat: open box on the fountain rim + a far courier
    cloudShot: null, // ch2 2-5a 6/27 beat: sunset cloud bank (SupplyDrone.jsx CloudBank)
    nestShot: null, // ch2 2-5a 6/17 beat: nest in the open north AP box (StoryProps ApNest)
    noLid: null,
    hush: false, // ch1 1-10's last quiet seconds
    lidLocked: false,
    ircGhost: null,
    signalCap: null,
    battery: 60,
    topic: "campus watch | leave a message | stop asking what's for lunch in here",
    away: { dimitri: n === 1 },
    // ch2's /whois hint is done once ch2 is over (older saves still carry it)
    ...(n >= 3 ? { notes: (G().notes || []).filter((x) => !x.includes('/whois')) } : {}),
    ...patch,
  })
}

let running = false
let newGame = false
export const isNewGame = () => newGame
export async function startGame(ch, save, opts = {}) {
  if (running) return
  running = true
  newGame = !!opts.newGame
  registerThings()
  if (save) G().set({ nick: save.nick, firstNick: save.firstNick, names: save.names || [], flags: save.flags || {}, notes: save.notes || [] })
  resume = save && save.section > 0 && save.snap ? save : null
  G().set({ phase: 'play', fade: 1, loading: true })
  try {
    for (let c = ch; c <= 6; c++) {
      if (!resume) saveGame(c)
      const mod = await CHAPTERS[c]()
      if (!mod.default) {
        await card(t('ch')[c], '（这一章还没做完）', 4000)
        break
      }
      await mod.default()
    }
    await fade(1, 1500)
    await sleep(1500)
  } catch (e) {
    if (e === ABORT) return // quitToTitle already reset everything
    console.error(e)
  }
  quitToTitle()
}

// Back to the title without reloading the page (the world, textures and shaders stay loaded).
export function quitToTitle() {
  abortRun()
  running = false
  resume = null
  stopCreditsMusic(1)
  clearAllTargets()
  const keep = { lang: G().lang }
  useGame.setState({ ...INITIAL, ...keep, phase: 'title', fade: 0, loading: false }, true)
  document.exitPointerLock?.()
}
