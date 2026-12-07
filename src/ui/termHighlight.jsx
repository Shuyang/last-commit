import { L } from '../game/i18n.js'
// Syntax colours for the Prismbook terminal (Shuyang 12-06: "terminal里面要加语法高亮").
// Line based, with a little state: the command on the last prompt line decides how the
// output below it is read (ls, cat of a .js/.md/.txt/.log, git log/show/diff, vim).
// Palette: the poster colours, few of them (classes in styles.css, .tk-*).
import React from 'react'

const PROMPT = /^([\w.-]+@[\w.-]+)(:)([^$\s]*)(\$)(\s?)(.*)$/
const PASSWORD = /^([\w.-]+@[\d.]+'s password:)(\s?)(.*)$/

function modeFor(cmd) {
  const [c, ...a] = cmd.trim().split(/\s+/)
  const arg = a.filter((x) => !x.startsWith('-')).pop() || ''
  if (c === 'ls' || c === 'll' || c === 'dir') return 'ls'
  if (c === 'git' && a[0] === 'commit' && !a.some((x) => x === '-m' || x === '-am')) return 'commitmsg'
  if (c === 'git') return a[0] === 'log' ? 'gitlog' : a[0] === 'show' || a[0] === 'diff' ? 'diff' : a[0] === 'status' ? 'status' : 'plain'
  if (c === 'vim' || c === 'vi' || c === 'nano') return /\.js$/.test(arg) ? 'vimjs' : 'vim'
  if (c === 'cat' || c === 'less' || c === 'more') {
    if (/\.js$/.test(arg)) return 'js'
    if (/\.md$|README/i.test(arg)) return 'md'
    if (/\.log$/.test(arg)) return 'irclog'
    if (/humans\.txt$/.test(arg)) return 'humans'
    if (/^\.|rc$|config/.test(arg.split('/').pop())) return 'conf'
    return 'plain'
  }
  return 'plain'
}

const S = (cls, text, k) => <span key={k} className={'tk-' + cls}>{text}</span>

const KW = /^(const|let|var|function|return|if|else|for|while|of|in|new|await|async|export|import|from|default|true|false|null|undefined|this|break|continue|try|catch)$/
function js(line) {
  const out = []
  const re = /(\/\/.*$)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|(\s+)|([^\s\w$'"`]+)/g
  let m
  let k = 0
  while ((m = re.exec(line))) {
    if (m[1]) out.push(S('com', m[1], k++))
    else if (m[2]) out.push(S('str', m[2], k++))
    else if (m[3]) out.push(S('num', m[3], k++))
    else if (m[4]) out.push(KW.test(m[4]) ? S('kw', m[4], k++) : line[re.lastIndex] === '(' ? S('fn', m[4], k++) : m[4])
    else out.push(m[0])
  }
  return out
}

function md(line) {
  if (/^#{1,6}\s/.test(line)) return S('head', line)
  const parts = line.split(/(`[^`]+`)/)
  const body = parts.map((p, i) => (p.startsWith('`') && p.endsWith('`') && p.length > 1 ? S('str', p, i) : p))
  const b = /^(\s*)([-*]|\d+\.)(\s)/.exec(line)
  if (b && typeof body[0] === 'string') return [b[1], S('kw', b[2], 'b'), body[0].slice(b[0].length - b[3].length), ...body.slice(1)]
  if (/^>\s/.test(line)) return S('com', line)
  return body
}

function diffLine(line) {
  if (/^commit [0-9a-f]/.test(line)) return [S('kw', 'commit ', 0), S('hash', line.slice(7), 1)]
  if (/^(Author|Date|Merge):/.test(line)) {
    const i = line.indexOf(':') + 1
    return [S('dim', line.slice(0, i), 0), line.slice(i).replace(/<[^>]+>/, '\u0000').split('\u0000').flatMap((p, j, arr) => (j < arr.length - 1 ? [p, S('dim', /<[^>]+>/.exec(line)[0], 'e' + j)] : [p]))]
  }
  if (/^(diff --git|index |--- |\+\+\+ )/.test(line)) return S('meta', line)
  if (/^@@/.test(line)) return S('hunk', line)
  if (/^\+/.test(line)) return S('add', line)
  if (/^-/.test(line)) return S('del', line)
  if (/^ {4}\S/.test(line)) return S('msg', line)
  return line
}

function lsLine(line) {
  if (/^ls: |^\S+:$/.test(line)) return /^ls: /.test(line) ? S('err', line) : S('dim', line)
  return line.split(/(\s{2,})/).map((w, i) => {
    if (!w.trim()) return w
    if (w.endsWith('/') || /^(credits|ircd|notes|Downloads|Notes|src|logs?)$/.test(w)) return S('dir', w, i)
    if (w.startsWith('.')) return S('dim', w, i)
    if (/\.(js|sh|py)$/.test(w)) return S('code', w, i)
    if (/\.(md|txt|log)$/.test(w)) return S('doc', w, i)
    return w
  })
}

function hash(line) {
  const m = /^([0-9a-f]{7})(\s)(.*)$/.exec(line)
  return m ? [S('hash', m[1], 0), m[2], m[3]] : diffLine(line)
}

function ircLog(line) {
  const m = /^(\[[^\]]+\]\s*)?(<[^>]+>|\*\s.*)?(.*)$/.exec(line)
  if (!m) return line
  const out = []
  if (m[1]) out.push(S('dim', m[1], 0))
  if (m[2]) out.push(m[2].startsWith('*') ? S('dim', m[2], 1) : S(/dimitri/.test(m[2]) ? 'nickd' : /bot/.test(m[2]) ? 'nickb' : 'nickp', m[2], 1))
  out.push(m[3])
  return out
}

function humans(line) {
  if (/^\s*#/.test(line)) return S('com', line)
  if (/^\.\.\./.test(line)) return S('dim', line)
  const m = /^(.*?)(\s+)(\d{4})\s*$/.exec(line)
  return m ? [m[1], m[2], S('num', m[3], 'y')] : line
}

function vim(line, code) {
  if (/^"[^"]+"/.test(line)) return S('bar', line)
  if (/^:(wq?|q!?|x)$/.test(line)) return S('dim', line)
  if (/^\+/.test(line)) return S('add', line)
  if (/^-/.test(line)) return S('del', line)
  if (code || /^\s*\/\//.test(line)) return js(line)
  if (/^\s*#/.test(line)) return S('com', line)
  return line
}

function prompt(m) {
  return [S('user', m[1], 'u'), S('dim', m[2], 'c'), S('path', m[3], 'p'), S('dim', m[4], 'd'), m[5], S('cmd', m[6], 'x')]
}

export function promptParts(p) {
  const m = PROMPT.exec(p || '')
  return m ? [S('user', m[1], 'u'), S('dim', m[2], 'c'), S('path', m[3], 'p'), S('dim', m[4], 'd')] : p
}

// one React node per line
export function highlight(lines) {
  let mode = 'plain'
  return lines.map((l, i) => {
    l = L(l) // the game's own Chinese narration lines, in English when the game is (en.js)
    let body
    const p = PROMPT.exec(l)
    const pw = !p && PASSWORD.exec(l)
    if (p) {
      mode = modeFor(p[6])
      body = prompt(p)
    } else if (pw) {
      body = [S('user', pw[1], 'u'), pw[2], S('dim', pw[3], 'x')]
    } else if (!l) {
      body = '\u00a0'
    } else if (/^\[.*\]$|^（.*）$/.test(l.trim()) && !/^\[\d{4}-/.test(l)) {
      body = S('say', l) // 许遥's own narration in the terminal
    } else if (/^(bash|fatal|error|ssh|cat|cd|git): |command not found|Permission denied/.test(l)) {
      body = S('err', l)
    } else {
      switch (mode) {
        case 'ls': body = lsLine(l); break
        case 'js': body = js(l); break
        case 'md': body = md(l); break
        case 'gitlog': body = hash(l); break
        case 'diff': body = diffLine(l); break
        case 'irclog': body = ircLog(l); break
        case 'humans': body = humans(l); break
        case 'vim': body = vim(l, false); break
        case 'vimjs': body = vim(l, true); break
        case 'status': body = /^\s+(modified|new file|deleted):/.test(l) ? S('del', l) : /^(On branch|Changes|  \(use)/.test(l) ? S('dim', l) : l; break
        case 'commitmsg': body = /^#/.test(l) ? S('com', l) : /^-- INSERT --|^hint:|^——/.test(l) ? S('dim', l) : /^\[main /.test(l) ? hash(l) : l; break
        default: body = /^\+/.test(l) ? S('add', l) : l
      }
    }
    return <div key={i}>{body}</div>
  })
}

// IRC message text: commands, `code`, addresses, file names and commit hashes stand out a little;
// the bot's checklist boxes too. Nothing else is touched (it's people talking).
const IRC_TOKEN = /(`[^`]+`)|((?:^|(?<=\s))[!/][a-z]+\b(?:\s+(?:dimitri|ranger-bot|[\w-]+)(?=\s|$))?)|(\bssh\s+[\w.-]+@[\w.-]*\w)|(\b\d{1,3}(?:\.\d{1,3}){3}\b)|(\b[\w-]+\.(?:txt|js|md|log)\b)|(\b(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7}\b)|(\[[ x]\])/g
export function ircText(text, bot) {
  if (!text) return text
  const out = []
  let last = 0
  let k = 0
  for (const m of text.matchAll(IRC_TOKEN)) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const t = m[0]
    if (m[1]) out.push(S('icode', t.slice(1, -1), k++))
    else if (m[2]) out.push(S('icmd', t, k++))
    else if (m[3] || m[4]) out.push(S('iaddr', t, k++))
    else if (m[5]) out.push(S('ifile', t, k++))
    else if (m[6]) out.push(S('hash', t, k++))
    else if (m[7]) out.push(S(t === '[x]' ? 'add' : bot ? 'dim' : 'dim', t, k++))
    last = m.index + t.length
  }
  if (!out.length) return text
  if (last < text.length) out.push(text.slice(last))
  return out
}
