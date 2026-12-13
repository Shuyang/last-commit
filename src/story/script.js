// Loads the screenplay straight from docs/script so the game follows the script.
import { parseScript } from './parse.js'
import ch1 from '../../docs/script/ch1-baodao.md?raw'
import ch2 from '../../docs/script/ch2-xunyuan.md?raw'
import ch3 from '../../docs/script/ch3-xiguan.md?raw'
import ch4 from '../../docs/script/ch4-zuihoudetijiao.md?raw'
import ch5 from '../../docs/script/ch5-last-commit.md?raw' // chapters 5 + 6 merged (12-06); ch6.js plays 5-16 … 5-19

import { G } from '../game/store.js'

const zh = {}
for (const md of [ch1, ch2, ch3, ch4, ch5]) Object.assign(zh, parseScript(md).sections)
// English script (user 12-07): docs/script/en/<same file name>.md, same section ids and the same
// shape (blocks, nodes, choices, 【可交互：label】 keys in Chinese). Missing sections fall back to zh.
const EN_MD = import.meta.glob('../../docs/script/en/ch*.md', { query: '?raw', import: 'default', eager: true })
const en = {}
for (const md of Object.values(EN_MD)) Object.assign(en, parseScript(md).sections)
export const EN_SCRIPT = Object.keys(en).length > 0

export function section(id) {
  const s = (G().lang === 'en' && find(en, id)) || find(zh, id)
  if (!s) {
    console.warn('[script] missing section', id)
    return { id, nodes: [], interacts: {}, blocks: [] }
  }
  return s
}
function find(all, id) {
  // exact id, then a subsection given by its prefix ('5-11/第一节' → '5-11/第一节 · 她')
  const s = all[id] || Object.values(all).find((x) => x.id.startsWith(id + ' ') || x.id.startsWith(id + '/')) || Object.values(all).find((x) => x.id.endsWith(id) || x.id.includes(id))
  return s || null
}

// IRC node lists only (choices included), optionally a slice of them.
export function ircNodes(id, from = 0, to) {
  return section(id).nodes.filter((n) => n.type !== 'block').slice(from, to)
}

export function block(id, index = 0) {
  // English game, no en/ section yet: the zh md's <!-- EN: --> comment stands in for its first block
  if (index === 0 && G().lang === 'en' && !find(en, id)) {
    const e = blockEn(id)
    if (e) return e
  }
  return section(id).blocks[index]?.text ?? ''
}

// The English text of a block, kept in the md as an <!-- EN: … --> comment right after it.
const RAW = [ch1, ch2, ch3, ch4, ch5].join('\n')
export function blockEn(id) {
  const at = RAW.search(new RegExp(`^##\\s+${id.replace(/[-/]/g, '\\$&')}\\b`, 'm'))
  if (at < 0) return ''
  const rest = RAW.slice(at + 3)
  const end = rest.search(/^##\s/m)
  const m = (end < 0 ? rest : rest.slice(0, end)).match(/<!--\s*EN:\s*\n([\s\S]*?)-->/)
  return m ? m[1].trim() : ''
}

export const hasEn = (id) => !!find(en, id)

// The raw md of a section (English file first in the English game).
const RAW_EN = Object.values(EN_MD).join('\n')
function cutSection(raw, id) {
  const at = raw.search(new RegExp(`^##\\s+${id.replace(/[-/]/g, '\\$&')}\\b`, 'm'))
  if (at < 0) return ''
  const rest = raw.slice(at + 3)
  const end = rest.search(/^##\s/m)
  return end < 0 ? rest : rest.slice(0, end)
}
// A 【小游戏 · …】 part of a section (2-2b pet board): its '>' lines, its backticked strings and its
// table rows whose first cell is backticked ({ key, cells: [[...' / ' parts]] }).
export function miniGame(id, label, { zh = false } = {}) {
  let sec = (!zh && G().lang === 'en' && cutSection(RAW_EN, id)) || cutSection(RAW, id)
  if (!sec.includes(label)) sec = cutSection(RAW, id) // en file without this part: zh
  const i = sec.indexOf(label)
  if (i < 0) return { quotes: [], rows: [], lines: [], table: [], text: '' }
  let rest = sec.slice(i + label.length)
  const end = rest.search(/^【/m)
  if (end >= 0) rest = rest.slice(0, end)
  const lines = rest.split('\n')
  const quotes = lines.filter((l) => l.startsWith('>')).map((l) => l.replace(/^>\s*/, '').replace(/`/g, ''))
  const cells = (l) => l.split('|').map((x) => x.trim()).filter(Boolean)
  const rows = lines.filter((l) => /^\|\s*`/.test(l)).map((l) => {
    const c = cells(l)
    return { key: c[0].replace(/`/g, ''), cells: c.slice(1).map((x) => x.split(' / ').map((y) => y.replace(/`/g, '').trim())) }
  })
  const plain = lines.filter((l) => /^\|/.test(l) && !/^\|\s*(---|照片|投给)/.test(l)).map(cells)
  return { quotes, rows, lines, table: plain, text: rest }
}

// '>' lines that follow an interact's code block (the card, the board): its aftermath
export function examineAfter(id, label) {
  const it = section(id).interacts[label] || find(zh, id)?.interacts[label]
  return (it?.after ?? []).map((l) => l.replace(/`/g, ''))
}

// examine() without the lines that are the object's own text (a close-up shows those in its art):
// a zh line with no Chinese in it is in-world text; the en file has the same lines in the same order
const CJK = /[\u3400-\u9fff]/
export function examineNarr(id, label) {
  const zhLines = (find(zh, id)?.interacts[label]?.lines ?? []).map((l) => l.replace(/`/g, ''))
  return examine(id, label).filter((_, i) => CJK.test(zhLines[i] ?? '一'))
}

export function examine(id, label) {
  const s = section(id)
  const it = s.interacts[label] || find(zh, id)?.interacts[label] // en file missing this label: zh
  return (it?.lines ?? []).map((l) => l.replace(/`/g, ''))
}

export const scriptSections = zh
