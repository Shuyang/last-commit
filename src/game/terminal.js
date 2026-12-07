import { G } from './store.js'
import { ssh, remoteShell, completeRemote, completeWith } from './shell.js'

// The Prismbook's local shell (before chapter 4 connects it to B23).
export function termWrite(text) {
  G().termPrint(text)
}

export async function termLine(line) {
  const s = G()
  // an Enter right after a number key already picked: don't echo an empty menu prompt (playtest)
  if (!line.trim() && /^choose \[/.test(s.term.prompt || '')) return
  termWrite(`${s.term.prompt} ${s.term.secret ? '*'.repeat(line.length) : line}`)
  if (s.term.busy) { G().termSet({ stop: true }); return }
  if (s.term.handler) return s.term.handler(line.trim())
  return localShell(line.trim())
}

export function localShell(line) {
  const [c0, ...args] = line.trim().split(/\s+/)
  const cmd = (c0 || '').toLowerCase()
  const s = G()
  switch (cmd) {
    case '':
      return
    case 'help':
      return termWrite('ls  whoami  date  ssh <host>  clear  help')
    case 'ls':
      return termWrite('Downloads  Notes  .ian_was_here')
    case 'whoami':
      return termWrite(s.nick)
    case 'date':
      return termWrite(`${s.date} ${s.clock}`)
    case 'clear':
      return G().termSet({ lines: [] })
    case 'cat':
      if (args[0] === '.ian_was_here') return termWrite('如果你能看到这个，说明你会用终端。那你比我强。—Ian')
      return termWrite(`cat: ${args[0] || ''}: No such file or directory`)
    case 'ssh':
      return ssh(args[0])
    default:
      if (cmd === 'vim' || cmd === 'git') return termWrite(`${cmd}: command not found\n（这是 Prismbook 自己的终端。先 ssh dimitri@10.0.3.1 连到那台机器。）`)
      return termWrite(`${cmd}: command not found`)
  }
}

// Tab in the terminal: complete commands and file names, like a real shell.
export function termComplete(text) {
  const s = G()
  if (s.term.secret || s.term.raw) return {}
  if (s.term.handler === remoteShell) return completeRemote(text)
  if (s.term.handler) return {}
  return completeWith(text, {
    cmds: ['ls', 'whoami', 'date', 'ssh', 'clear', 'help', 'cat'],
    args: { ssh: ['dimitri@10.0.3.1', '10.0.3.1'], cat: ['.ian_was_here'] },
    files: ['Downloads', 'Notes', '.ian_was_here'],
  })
}
