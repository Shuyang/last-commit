import { G, plugged, useGame } from './store.js'
import { emit, on, waitFor } from './events.js'

import { sleep } from './events.js'

// A reply is waiting (a choice, or a line of Yao's to send) but the Prismbook got closed: keep the
// "new message" cue and its chime up until it's open again (user 12-07: closed it before replying,
// went to the dinosaur, and nothing happened)
export const replyPending = (s) => s.phase === 'play' && !s.lid && !s.montage && !s.cinema && (!!s.choice || s.suggest != null)
if (!globalThis.__lcPendingHook) {
  globalThis.__lcPendingHook = true
  on((type) => {
    if (type !== 'tick') return
    const s = G()
    if (replyPending(s)) { if (!s.lidCue) s.set({ lidCue: 'msg', pendingCue: true }) }
    else if (s.pendingCue) s.set({ pendingCue: false, ...(s.lidCue === 'msg' ? { lidCue: null } : {}) })
  })
}

// Wait until the lid is open and there is signal (for live conversations).
// While waiting, the HUD shows why (lidCue): lid closed, no signal, or the terminal tab.
// opts: a chat that turns auto while waiting here (ch4: logged in mid-chat from the terminal) stops
// waiting at once; it plays out by itself and needs neither the IRC tab nor the lid.
export async function online(opts = {}) {
  let cue = null
  // a montage plays the days' chats wherever the player happened to stand: no signal check there
  // (playtest blocker: Continue into the ch4 montage, no signal at that spot, lid locked open)
  // the end credits (cinema): nothing to open, so no "new message · B" cue (EN run: it contradicted "just watch")
  if (G().cinema) return
  while (!(G().lid && (G().signal > 0 || G().montage) && G().tab !== 'term') && !opts.auto) {
    const s = G()
    const want = !s.lid ? 'msg' : s.signal <= 0 && !s.montage ? 'signal' : 'tab'
    if (want !== cue) G().set({ lidCue: (cue = want) })
    await waitFor('tick')
  }
  if (cue) G().set({ lidCue: null })
}

function subst(text) {
  const { nick, firstNick } = G()
  // one pass (EN retest 12-14d: a first try typed as "yaox" was then swapped again for the nick)
  return text.replace(/\byaox?\b/g, (w) => (w === 'yaox' ? nick : firstNick))
}

const PLAYER = 'yaox'
let replyQueue = Promise.resolve()
// a new chapter / quit to title: whatever waited for Enter is gone
export const resetReplies = () => { replyQueue = Promise.resolve() }

export function say(nick, text, extra = {}) {
  G().addMessage({ nick: nick === PLAYER ? G().nick : nick, text: subst(text), kind: 'msg', mine: nick === PLAYER, ...extra })
}

function sys(text, extra = {}) {
  G().addMessage({ text: subst(text), kind: 'sys', ...extra })
}

// Enter on an empty input line skips the wait before the next message.
let hurried = false
export function hurry() {
  hurried = true
}

async function pause(ms, opts) {
  const step = 100
  let t = 0
  hurried = false
  while (t < ms) {
    if (hurried && !opts.auto) {
      hurried = false
      return
    }
    if (!opts.auto) await online(opts)
    await sleep(step)
    t += step * (G().fastForward ? 4 : 1) * (opts.speed || 1)
  }
}

function delayFor(text) {
  return Math.min(2600, Math.max(650, 450 + text.length * 55))
}

// battery / wifi status lines in the script show what the HUD shows (boot screen and IRC alike);
// null for any other line, '' for a script 'charging' line (the battery line says it when true)
export function liveStatus(t) {
  if (/^battery:\s*\d+%/.test(t)) {
    const n = Math.round(G().battery)
    const k = Math.round(n / 10)
    return `battery: ${n}%  ${'▮'.repeat(k)}${'▯'.repeat(10 - k)}${plugged(G()) ? '  charging' : ''}`
  }
  if (/^charging/.test(t)) return ''
  if (/^wifi:/.test(t)) {
    const n = Math.max(0, Math.min(4, G().signal | 0))
    return `wifi: Logoog-Campus-Guest  ${n}/4` // drawn as the Wi-Fi arcs (Prismbook WifiLine), not phone bars
  }
  return null
}

async function playLine(l, opts) {
  if (l.kind === 'raw') {
    const t = l.text.trim()
    if (!t) return
    const b = t.match(/^battery:\s*(\d+)%/)
    if (b) {
      // the script's number would contradict the HUD: always show the real charge, and
      // "charging" only on a charger (EN blind run: "charging" outdoors, the HUD jumping to the line)
      const n = Math.round(G().battery)
      const k = Math.round(n / 10)
      sys(`battery: ${n}%  ${'▮'.repeat(k)}${'▯'.repeat(10 - k)}${plugged(G()) ? '  charging' : ''}`, { status: true })
      return
    }
    if (/^charging/.test(t)) return
    if (/^wifi:/.test(t)) {
      // same rule as the battery line: the boot screen shows the signal the status bar shows
      const n = Math.max(0, Math.min(4, G().signal | 0))
      sys(`wifi: Logoog-Campus-Guest  ${n}/4`, { status: true, wifi: n })
      return
    }
    sys(t)
    return
  }
  const stamp = opts.stamp ? opts.stamp() : l.stamp
  if (l.kind === 'msg' && l.text.startsWith('* ')) {
    await pause(600, opts)
    sys(l.text.slice(2), { stamp })
    return
  }
  if (l.kind === 'act') {
    await pause(500, opts)
    if (/is away/.test(l.text)) G().set({ away: { ...G().away, [l.nick]: true } })
    if (/is back/.test(l.text)) G().set({ away: { ...G().away, [l.nick]: false }, ...(l.nick === 'dimitri' ? { dimitriHere: true } : {}) })
    if (l.nick === 'dimitri' && /has joined/.test(l.text)) G().set({ dimitriHere: true })
    const nick = l.nick === PLAYER ? G().nick : l.nick
    G().addMessage({ kind: 'act', nick, text: subst(l.text), stamp })
    return
  }
  if (l.nick === PLAYER && /^\d+%$/.test(l.text.trim())) {
    // "how much battery?" answered with what the HUD actually shows
    l = { ...l, text: `${Math.round(G().battery)}%` }
  }
  if (l.nick === PLAYER) {
    if (opts.auto) {
      await pause(delayFor(l.text) * 0.8, opts)
      say(PLAYER, l.text, { stamp })
      return
    }
    if (!opts.manual) await online(opts)
    // user 12-11 "输完密码等了好久": the password went in while this line waited for the IRC tab, so the
    // 'sent' that ends it fired too early and the chat (and the chapter) sat there for good
    if (opts.auto) {
      say(PLAYER, l.text, { stamp })
      return
    }
    // one line in the input at a time (zh blind run 12-15: the ch5 machine talk's line still waited when
    // vim started 5-14n; the count answer replaced it and the one Enter sent both): queue behind it
    const prev = replyQueue
    let done
    replyQueue = new Promise((r) => (done = r))
    await prev
    try {
      G().set({ suggest: subst(l.text) })
      await waitFor('sent')
      G().set({ suggest: null })
      say(PLAYER, l.text, { stamp })
      await sleep(250)
    } finally {
      done()
    }
    return
  }
  await pause(delayFor(l.text), opts)
  if (l.nick === 'dimitri' && G().away.dimitri && !/is away/.test(l.text)) G().set({ away: { ...G().away, dimitri: false } })
  say(l.nick, l.text, { stamp })
}

// Play a list of parsed script nodes. Returns the keys picked at each choice.
let playing = 0
// a scripted chat is under way (ambient lines wait for it to end)
export const ircBusy = () => playing > 0
export async function play(nodes, opts = {}) {
  playing++
  try {
    return await playNodes(nodes, opts)
  } finally {
    playing--
  }
}
async function playNodes(nodes, opts = {}) {
  const picked = []
  for (const n of nodes) {
    if (n.type === 'irc') {
      for (const l of n.lines) await playLine(l, opts)
    } else if (n.type === 'block') {
      if (opts.blocks) for (const t of n.text.split('\n')) await playLine({ kind: 'raw', text: t }, opts)
    } else if (n.type === 'choice') {
      const key = await choose(n, opts)
      picked.push(key)
      const branch = n.branches[key] || []
      const opt = n.options.find((o) => o.key === key)
      const silent = /^[（(]/.test(opt.text)
      if (silent) await pause(opts.silentWait ?? 9000, opts)
      else {
        // the chosen option is the player's first line; send it right away
        const first = branch[0]?.type === 'irc' ? branch[0].lines[0] : null
        const rest = first && first.nick === PLAYER ? [{ ...branch[0], lines: branch[0].lines.slice(1) }, ...branch.slice(1)] : branch
        if (first && first.nick === PLAYER && first.kind === 'act') G().addMessage({ kind: 'act', nick: G().nick, text: subst(first.text) })
        else say(PLAYER, first && first.nick === PLAYER ? first.text : opt.text)
        await sleep(300)
        const sub = await playNodes(rest, opts)
        picked.push(...sub)
        continue
      }
      const sub = await playNodes(branch, opts)
      picked.push(...sub)
    }
  }
  return picked
}

export async function choose(n, opts = {}) {
  if (opts.auto) return n.options[0].key
  await online()
  const key = await new Promise((resolve) => {
    G().set({ choice: { options: n.options.filter((o) => !opts.only || opts.only.includes(o.key)), resolve } })
  })
  G().set({ choice: null })
  emit('chose', key)
  return key
}

// Wait for the player to type anything (or not) in the IRC box.
export function freeText(ms) {
  return new Promise((resolve) => {
    let done = false
    const t = ms ? setTimeout(() => finish(null), ms) : null
    const finish = (v) => {
      if (done) return
      done = true
      clearTimeout(t)
      G().set({ freeInput: null })
      resolve(v)
    }
    G().set({ freeInput: (text) => finish(text) })
  })
}

export const ircUtil = { say, sys, sleep }
export { useGame }
