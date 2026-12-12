// Parses the screenplay markdown in docs/script/*.md into playable sections.
//
// The script stays the single source of truth: edit the .md and the game
// changes. What the parser understands:
//   ## 1-8 标题 / ### 5-3a 标题 / ### 夜聊 1 · ...   -> sections
//   ``` code blocks ```                               -> IRC lines or screens
//   > [A] 选项                                         -> a choice
//   **[A]** / **[A] / [C]**                            -> that option's branch (its next code block)
//   **（回到主线）**                                    -> back to the main line
//   【可交互：看立牌】 followed by "> 文本" lines        -> examine text for an object
// Everything else (【场景】 notes, tables) is direction for the code, not data.

const MSG = /^<([^>]+)>\s?(.*)$/
const ACT = /^\*\s+(\S+)\s+(.*)$/
const STAMP = /^\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}|\d{2}-\d{2} \d{2}:\d{2})\]\s*(.*)$/

export function parseLine(raw) {
  let line = raw
  let stamp = null
  const st = line.match(STAMP)
  if (st) {
    stamp = st[1]
    line = st[2]
  }
  const m = line.match(MSG)
  // the bot was renamed (Shuyang 12-06: warden → ranger); older md lines still say warden-bot
  const nk = (n) => (n === 'warden-bot' ? 'ranger-bot' : n)
  if (m) return { kind: 'msg', nick: nk(m[1]), text: m[2], stamp }
  const a = line.match(ACT)
  if (a) return { kind: 'act', nick: nk(a[1]), text: a[2], stamp }
  return { kind: 'raw', text: raw }
}

function codeNode(lines, lang) {
  const parsed = lines.map(parseLine)
  const isIrc = parsed.some((l) => l.kind === 'msg' || l.kind === 'act')
  return isIrc ? { type: 'irc', lines: parsed } : { type: 'block', lang, text: lines.join('\n') }
}

function sectionId(heading, parent) {
  const m = heading.match(/^(\d+-\d+[a-z]?)\b/)
  if (m) return m[1]
  return parent ? `${parent}/${heading.trim()}` : heading.trim()
}

export function parseScript(md) {
  const lines = md.replace(/\r/g, '').split('\n')
  const sections = {}
  const order = []
  let cur = null
  let parentH2 = null
  // choice/branch state
  let choice = null // current choice node collecting options
  let branchKeys = null // keys waiting for their code block
  let interact = null // { label, lines }
  let afterOf = null // the interact whose block just closed: its trailing '>' lines go to .after

  const open = (id, title) => {
    cur = { id, title, nodes: [], interacts: {}, blocks: [] }
    sections[id] = cur
    order.push(id)
    choice = null
    branchKeys = null
    interact = null
    afterOf = null
  }
  const push = (node) => {
    if (!cur) return
    if (branchKeys && choice) {
      for (const k of branchKeys) (choice.branches[k] ||= []).push(node)
      branchKeys = null
      return
    }
    cur.nodes.push(node)
    if (node.type === 'block') cur.blocks.push(node)
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    let h
    if ((h = line.match(/^##\s+(.*)$/))) {
      const id = sectionId(h[1], null)
      parentH2 = id
      open(id, h[1])
      continue
    }
    if ((h = line.match(/^###\s+(.*)$/))) {
      open(sectionId(h[1], parentH2), h[1])
      continue
    }
    if (!cur) continue
    if (line.startsWith('```')) {
      afterOf = null
      const lang = line.slice(3).trim()
      const body = []
      i++
      while (i < lines.length && !lines[i].startsWith('```')) body.push(lines[i++])
      // keep a blank-free copy but preserve inner blank lines for screens
      while (body.length && body[body.length - 1].trim() === '') body.pop()
      const node = codeNode(body, lang)
      if (interact) {
        interact.block = node
        // '>' lines right after the block are its aftermath (2-2b: "The first-place photo is gone.")
        interact.after = []
        afterOf = interact
        interact = null
      }
      push(node)
      continue
    }
    const opt = line.match(/^>\s*\[([A-Z])\]\s*(.*)$/)
    if (opt) {
      if (!choice || choice.closed) {
        choice = { type: 'choice', options: [], branches: {}, closed: false }
        cur.nodes.push(choice)
      }
      choice.options.push({ key: opt[1], text: opt[2].trim() })
      continue
    }
    const br = line.match(/^\*\*((?:\[[A-Z]\]\s*\/?\s*)+)\*\*(.*)$/)
    if (br && choice) {
      branchKeys = [...br[1].matchAll(/\[([A-Z])\]/g)].map((x) => x[1])
      for (const k of branchKeys) choice.branches[k] ||= []
      choice.closed = true
      continue
    }
    if (/^\*\*（/.test(line) || /^\*\*\(/.test(line)) {
      branchKeys = null
      if (choice) choice.closed = true
      continue
    }
    const ia = line.match(/^【可交互[：:](.*?)】(.*)$/)
    if (ia) {
      afterOf = null
      interact = { label: ia[1].trim(), lines: [], note: ia[2].trim() }
      cur.interacts[interact.label] = interact
      continue
    }
    const quote = line.match(/^>\s?(.*)$/)
    if (quote && afterOf && !/^>\s*\[[A-Z]\]/.test(line)) {
      afterOf.after.push(quote[1])
      continue
    }
    if (afterOf && line.trim() !== '') afterOf = null
    else if (afterOf && line.trim() === '' && afterOf.after.length) afterOf = null
    if (quote && interact) {
      interact.lines.push(quote[1])
      continue
    }
    if (line.trim() === '' && interact && interact.lines.length) {
      interact = null
    }
  }
  for (const s of Object.values(sections)) {
    for (const n of s.nodes) if (n.type === 'choice') delete n.closed
  }
  return { sections, order }
}
