// Loads the screenplay straight from docs/script so the game follows the script.
import { parseScript } from './parse.js'
import ch1 from '../../docs/script/ch1-baodao.md?raw'
import ch2 from '../../docs/script/ch2-xunyuan.md?raw'
import ch3 from '../../docs/script/ch3-xiguan.md?raw'
import ch4 from '../../docs/script/ch4-zuihoudetijiao.md?raw'
import ch5 from '../../docs/script/ch5-last-commit.md?raw' // chapters 5 + 6 merged (12-06); ch6.js plays 5-16 … 5-19

const all = {}
for (const md of [ch1, ch2, ch3, ch4, ch5]) Object.assign(all, parseScript(md).sections)

export function section(id) {
  // exact id, then a subsection given by its prefix ('5-11/第一节' → '5-11/第一节 · 她')
  const s = all[id] || Object.values(all).find((x) => x.id.startsWith(id + ' ') || x.id.startsWith(id + '/')) || Object.values(all).find((x) => x.id.endsWith(id) || x.id.includes(id))
  if (!s) {
    console.warn('[script] missing section', id)
    return { id, nodes: [], interacts: {}, blocks: [] }
  }
  return s
}

// IRC node lists only (choices included), optionally a slice of them.
export function ircNodes(id, from = 0, to) {
  return section(id).nodes.filter((n) => n.type !== 'block').slice(from, to)
}

export function block(id, index = 0) {
  return section(id).blocks[index]?.text ?? ''
}

export function examine(id, label) {
  return (section(id).interacts[label]?.lines ?? []).map((l) => l.replace(/`/g, ''))
}

export const scriptSections = all
