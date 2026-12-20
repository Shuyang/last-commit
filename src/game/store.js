import { create } from 'zustand'

// the language is in the URL: …/last-commit/en/ or …/zh/ (user 12-07), else the last one picked
export function urlLang() {
  const m = typeof location !== 'undefined' && location.pathname.match(/\/(en|zh)\/?(?:index\.html)?$/)
  return m ? m[1] : null
}
// the same page in the other language (shareable), switched without a reload
export function langUrl(l) {
  const base = location.pathname.replace(/(en|zh)\/?(index\.html)?$/, '').replace(/\/?$/, '/')
  return base + l + '/' + location.search + location.hash
}

// All game state in one place. The director (story) and the UI both read it.
const ALIAS = { 沈岚: 'Lan Shen' } // the dino signature in 汉字 is Lan's (script 12-06)
const canon = (n) => ALIAS[n] || n
export function samePerson(a, b) {
  a = canon(a)
  b = canon(b)
  if (a === b) return true
  const [ga, ...fa] = a.split(' ')
  const [gb, ...fb] = b.split(' ')
  if (ga !== gb || !fa.length || !fb.length) return false
  const x = fa.join(' ')
  const y = fb.join(' ')
  const abbr = (s) => /^[A-Z]\.$/.test(s)
  if (abbr(x)) return y.startsWith(x[0])
  if (abbr(y)) return x.startsWith(y[0])
  return false
}

export const useGame = (globalThis.__lcStore ||= create((set, get) => ({
  // flow
  phase: 'title', // title | play | ending | credits
  chapter: 1,
  date: '2046-06-14',
  clock: '07:10',
  time: 'morning', // morning | day | dusk | night
  smoke: 0, // 0 clear .. 4 thick
  where: 'outside', // outside | rv | lobby | office | basement | roof
  // player
  nick: 'yaox',
  firstNick: 'yao',
  frozen: false,
  drop: null, // ch1 supply drone: { t0 } while it flies (SupplyDrone.jsx)
  lunchShot: null, // ch2 2-5a lunch beat (SupplyDrone.jsx LunchShot)
  cloudShot: null, // ch2 2-5a 6/27 beat: sunset cloud bank (SupplyDrone.jsx CloudBank)
  nestShot: null, // ch2 2-5a 6/17 beat: nest in the open north AP box (StoryProps ApNest)
  track: null, // { at: () => [x,y,z], speed }: the camera eases onto a moving thing (Player.jsx)
  locked: false,
  afterLid: false,
  paused: false, // the pause menu is up (only after a deliberate Esc in play)
  face: null, // { at:[x,y,z], stand:[x,z]|null }: Player glides to face an item the player used // the lid was just closed and the mouse isn't captured yet: a light "click to continue", not the pause menu
  // Prismbook
  hasPrism: false,
  prismOn: false, // has it booted (battery connected)
  lid: false,
  tab: 'irc', // irc | term | notes
  battery: 31,
  flat: false, // ran down to 0%: won't open again until it's charged back to 5% (user 12-09)
  charging: false,
  lidCue: null,
  needTab: null, // 'irc' | 'term': the story is waiting on that Prismbook tab (HUD cue)
  pick: null, // { question, options, resolve } on-screen choice (common.js pick) // 'msg' | 'open' | 'close' | 'signal' | 'tab': what the story is waiting on the Prismbook for
  signal: 0, // 0..4 bars, computed by the world
  aps: {}, // id -> 'on' | 'off' | 'yellow'
  messages: [], // { nick, text, kind, stamp }
  suggest: null, // the player's next scripted line, waiting for Enter
  choice: null, // { options: [{key,text}], resolve }
  inputLocked: null, // string shown instead of the input
  freeInput: null, // handler for free typing (bot, /commands)
  away: { dimitri: false },
  // terminal
  term: { lines: [], cwd: '~', prompt: '$', handler: null, input: '', hint: null },
  termUnlocked: false,
  // notebook
  objective: '',
  hints: [],
  names: [], // { name, from }
  notes: [], // free notes the story writes
  checklist: [],
  // presentation
  fade: 0, // 0 visible .. 1 black
  card: null, // { title, sub } chapter/date card over black
  caption: null, // bottom caption text
  popup: null, // { title, lines, style }
  montage: false,
  // choices made, for the final diff
  flags: {},
  lang: urlLang() || localStorage.getItem('lastcommit.lang') || 'en', // user 12-20: English by default (bare /last-commit/ and itch.io)
  // engine plumbing
  teleport: null, // { pos:[x,z] or [x,y,z], yaw } consumed by the Player
  floorY: 0, // ground height for the player (RV roof is higher)
  shot: null, // { pos:[x,y,z], look:[x,y,z] } camera override for montages
  fastForward: false,
  focus: null, // id of the interactable in view
  hold: 0, // 0..1 progress while holding E
  screen: 'off', // Prismbook screen: off | boot | ldap | main
  ldap: { value: '', error: null },
  bootLines: [],
  toast: null,
  sitting: false,
  topic: '',
  ending: null,
  target: null, // { x, z, kind } compass marker for the current objective
  loading: false,

  set: (patch) => set((s) => {
    // the Prismbook clock never steps back a few minutes on the same day (EN run 12-14: 20:16 → 20:15 when a
    // script's fixed time landed after a chat's stamps or the walking clock); new days and big jumps go through
    if (patch && patch.clock && s.clock && (patch.date == null || patch.date === s.date)) {
      const m = (c) => +c.slice(0, 2) * 60 + +c.slice(3, 5)
      const back = m(s.clock) - m(patch.clock)
      if (back > 0 && back < 45) { const { clock, ...rest } = patch; return rest }
    }
    return patch
  }),
  flag: (k, v = true) => set((s) => ({ flags: { ...s.flags, [k]: v } })),
  addMessage: (m) => set((s) => ({ messages: [...s.messages.slice(-300), m] })),
  // the same person found twice (Fatima A. on the roster, Fatima Al-Sayed on the dino; 沈岚 on the
  // dino, Lan Shen in humans.txt) is one name; the fuller spelling wins
  addName: (name, from) =>
    set((s) => {
      if (!s.hasPrism) return {} // nowhere to write it yet (Shuyang 12-07)
      const i = s.names.findIndex((n) => samePerson(n.name, name))
      if (i < 0) return { names: [...s.names, { name: canon(name), from }] }
      const old = s.names[i].name
      if (canon(name).length <= canon(old).length) return {}
      const names = [...s.names]
      names[i] = { ...names[i], name: canon(name) }
      return { names }
    }),
  note: (text) => set((s) => (s.notes.includes(text) ? {} : { notes: [...s.notes, text] })),
  setAp: (id, state) => set((s) => ({ aps: { ...s.aps, [id]: state } })),
  termPrint: (text) =>
    set((s) => ({ term: { ...s.term, lines: [...s.term.lines.slice(-600), ...String(text).split('\n')] } })),
  termSet: (patch) => set((s) => ({ term: { ...s.term, ...patch } })),
})))

export const G = () => useGame.getState()
// the state as it was before any game started (quitting to the title resets to it)
export const INITIAL = (globalThis.__lcInitial ||= { ...useGame.getState() })

// on a charger: the RV (solar, not under heavy smoke: 3-4 the battery stays at 34%) or the wired basement
// Under smoke the panel still trickles up to 10%, so a flat Prismbook can always be revived (no soft-lock).
// ch1: the Prismbook lies in the RV while the panel charges it, wherever the player walks (EN retest 12-14d)
export const plugged = (s) => !!s.charging && ((!s.hasPrism && s.chapter === 1) || (s.where === 'rv' && (!(s.smoke >= 3) || s.battery < 10)) || (s.where === 'basement' && !!(s.flags.basementWired || s.flags.basementSeen)))
// flat and away from a charger: the HUD sends the player back (objective + compass)
export const needsCharge = (s) => !!s.flat && !plugged(s)
// user 12-14: name the ONE right place. The RV can't really charge in heavy smoke, so then it's the
// basement once it's wired; inside B23 the basement is the near one; otherwise the RV.
// basementSeen: the cot's socket works from the first visit (EN run 12-14: "head back to the RV" in the ch3 shelter)
export const chargeSpot = (s) => ((s.flags?.basementWired || s.flags?.basementSeen) && (s.smoke >= 3 || ['office', 'b23f1', 'basement'].includes(s.where)) ? 'basement' : 'rv')
export const chargeWhere = (s) => (chargeSpot(s) === 'basement' ? '去 B23 地下室充电' : '回 RV 充电')
