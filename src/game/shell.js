// The machine in the B23 basement (gw-credits-01), reached over ssh from the Prismbook.
// A tiny fake shell: a few files, a git history, and later (chapters 5-6) edits.
import { G } from './store.js'
import { L } from './i18n.js'
import { emit } from './events.js'
import { block, ircNodes } from '../story/script.js'
import { mulberry32 } from '../world/random.js'
import { CATALOG } from './names.js'

const out = (t) => G().termPrint(t)
import { sleep } from './events.js'

const PASSWORDS = ['紫薇', 'crape myrtle', 'crapemyrtle', 'lagerstroemia', 'crape-myrtle', 'lagerstroemia indica']

// ---- humans.txt ----------------------------------------------------------
// Name pools by culture: a given name and a family name always come from the same pool
// (user 12-06: no odd mixes like an Indian given name with a Chinese family name). The one
// deliberate mix is an English given name on an Asian or Latino family name, as is common in the Bay Area.
// [weight, given names, family names, tag]. Tags: en = the English given-name pool; asia = gets
// more common in later hire years; mix = an English given name on this family name is common.
// Asian names are ~47% overall (Chinese and Indian ~15% each), rising from ~40% in 1999 to ~55%
// by 2035 (GDD §6.2, Shuyang 12-06: Bay Area engineers).
const POOLS = [
  [22, ['Ben', 'Carla', 'Grace', 'Liam', 'Paula', 'Quinn', 'Sam', 'Tara', 'Jenna', 'Dana', 'Eli', 'Gus', 'Nina', 'Oscar', 'Megan', 'Ryan', 'Kevin', 'Laura', 'Mark', 'Emily', 'Jason', 'Heather', 'Scott', 'Rachel', 'Tyler', 'Amy', 'Brian', 'Katie', 'Greg', 'Holly'],
    ['Smith', 'Brown', 'Abernathy', 'Hartley', 'Jensen', 'Miller', 'Walsh', 'Baker', 'Turner', 'Reed', 'Foster', 'Murphy', 'Hughes', 'Carter', 'Price', 'Shaw', 'Hayes', 'Bennett', 'Coleman', 'Doyle'], 'en'],
  [16, ['Wei', 'Jun', 'Mei', 'Lan', 'Xin', 'Hao', 'Yan', 'Lei', 'Ting', 'Qiang', 'Jing', 'Yu', 'Fang', 'Bo', 'Rui', 'Lin', 'Yifan', 'Zhiwei', 'Xiaoyu', 'Haoyu', 'Jiaqi', 'Siyu', 'Peng', 'Yue', 'Chen', 'Tao'],
    ['Wang', 'Li', 'Zhang', 'Liu', 'Chen', 'Huang', 'Zhao', 'Zhou', 'Wu', 'Xu', 'Sun', 'Hu', 'Guo', 'He', 'Lin', 'Tang', 'Yang', 'Ma', 'Luo', 'Zheng', 'Feng', 'Song'], 'asia mix'],
  [16, ['Arjun', 'Priyanka', 'Rohan', 'Ananya', 'Vikram', 'Deepa', 'Sanjay', 'Kavya', 'Rahul', 'Neha', 'Aditya', 'Meera', 'Karthik', 'Divya', 'Nikhil', 'Shreya', 'Uma', 'Dev', 'Aravind', 'Pooja', 'Varun', 'Lakshmi', 'Siddharth', 'Anjali', 'Rajesh', 'Swati'],
    ['Patel', 'Singh', 'Sharma', 'Iyer', 'Reddy', 'Gupta', 'Nair', 'Rao', 'Menon', 'Krishnan', 'Joshi', 'Mehta', 'Kulkarni', 'Banerjee', 'Agarwal', 'Venkatesan', 'Chatterjee', 'Desai', 'Pillai'], 'asia'],
  [4, ['Hiro', 'Aiko', 'Yuki', 'Kenta', 'Haruka', 'Takeshi', 'Emi', 'Sora', 'Daiki', 'Naomi'], ['Tanaka', 'Nakamura', 'Sato', 'Suzuki', 'Ito', 'Yamamoto', 'Kobayashi', 'Mori'], 'asia mix'],
  [5, ['Min-jun', 'Ji-woo', 'Seo-yeon', 'Hyun', 'Soo-ah', 'Jae', 'Eun-ji', 'Dong-hyun', 'Ji-hoon', 'Ha-eun'], ['Kim', 'Park', 'Lee', 'Choi', 'Jung', 'Kang', 'Yoon', 'Han'], 'asia mix'],
  [4, ['Minh', 'Linh', 'Thanh', 'Huong', 'Quang', 'Thao', 'Duc', 'Lan', 'Tuan', 'Ngoc'], ['Nguyen', 'Tran', 'Le', 'Pham', 'Hoang', 'Vu', 'Do', 'Bui'], 'asia mix'],
  [3, ['Yu-ting', 'Chia-hao', 'Pei-shan', 'Wei-lun', 'Hsin-yi', 'Chun-hung', 'Ya-wen', 'Kuan-yu', 'Shu-fen', 'Po-han'], ['Chen', 'Lin', 'Huang', 'Chang', 'Tsai', 'Hsieh', 'Cheng', 'Kuo', 'Lai'], 'asia mix'],
  [3, ['Jose', 'Maria', 'Angelo', 'Kristine', 'Paolo', 'Joy', 'Rowena', 'Jericho', 'Lea', 'Ramon'], ['Santos', 'Reyes', 'Cruz', 'Bautista', 'Ocampo', 'Aquino', 'Villanueva', 'Mercado'], 'asia mix'],
  [9, ['Rafael', 'Sofia', 'Ximena', 'Rosa', 'Marco', 'Diego', 'Lucia', 'Carlos', 'Mariana', 'Javier', 'Elena', 'Andres', 'Camila', 'Mateo', 'Isabel', 'Tomas'],
    ['Garcia', 'Lopez', 'Ortiz', 'Santos', 'Silva', 'Hernandez', 'Ramirez', 'Castillo', 'Vargas', 'Reyes', 'Mendoza'], 'mix'],
  [2, ['Matthias', 'Jonas', 'Lena', 'Katrin', 'Felix', 'Anja'], ['Müller', 'Fischer', 'Becker', 'Schneider', 'Wagner']],
  [2, ['Camille', 'Pierre', 'Ines', 'Julien', 'Claire', 'Victor'], ['Dubois', 'Moreau', 'Lefevre', 'Laurent', 'Girard']],
  [1, ['Giulia', 'Marco', 'Chiara', 'Luca', 'Francesca'], ['Rossi', 'Bianchi', 'Romano', 'Ferrari', 'Conti']],
  [1, ['Sven', 'Lars', 'Ingrid', 'Erik', 'Astrid', 'Vera'], ['Lindqvist', 'Johansson', 'Nilsson', 'Berg', 'Larsen']],
  [1, ['Anouk', 'Joost', 'Femke', 'Daan'], ['Jansen', 'de Vries', 'Bakker', 'Visser']],
  [1, ['Katarina', 'Tomasz', 'Agnieszka', 'Piotr'], ['Kowalski', 'Novak', 'Wiśniewska', 'Zielinski']],
  [4, ['Ivan', 'Olga', 'Dmitri', 'Anya', 'Sergei', 'Natasha', 'Pavel', 'Irina'], ['Ivanov', 'Petrov', 'Sokolov', 'Volkova', 'Orlov', 'Morozova', 'Lebedev']],
  [5, ['Femi', 'Kofi', 'Chidi', 'Ama', 'Tunde', 'Ngozi', 'Kwame', 'Adaeze', 'Emeka', 'Abena'], ['Okafor', 'Mensah', 'Adeyemi', 'Owusu', 'Okonkwo', 'Boateng', 'Eze', 'Balogun']],
  [5, ['Omar', 'Farah', 'Yusuf', 'Nadia', 'Karim', 'Layla', 'Tariq', 'Samira', 'Hassan', 'Rania'], ['Haddad', 'Khan', 'Ahmed', 'Rahman', 'Nasser', 'Saleh', 'Aziz', 'Mansour']],
  [3, ['Jamal', 'Keisha', 'Andre', 'Tanya', 'Marcus', 'Imani', 'Darnell', 'Aaliyah'], ['Washington', 'Jackson', 'Robinson', 'Harris', 'Coleman', 'Brooks']],
]
function randomName(rnd, year = 2017) {
  const k = (year - 1999) / 36 // 0 … 1
  const w = POOLS.map(([wt, , , tag = '']) => wt * (tag.includes('asia') ? 0.82 + 0.36 * k : tag === 'en' ? 1.25 - 0.5 * k : 1))
  const total = w.reduce((a, x) => a + x, 0)
  let r = rnd() * total
  let i = 0
  while (r > w[i]) r -= w[i++]
  const [, given, family, tag = ''] = POOLS[i]
  const pick = (a) => a[Math.floor(rnd() * a.length)]
  const g = tag.includes('mix') && rnd() < 0.2 ? pick(POOLS[0][1]) : pick(given)
  return `${g} ${pick(family)}`
}
const FIXED = [
  ['Gordon Hartley', 1999], ['Aiko Nakamura', 1999], ['Sven Lindqvist', 2004], ['Chidi Okafor', 2004], ['Ruth Abernathy', 2004],
  ['Camille Moreau', 2005], ['Lan Shen', 2011], ['Olu Adeyemi', 2014], ['Kenji Watanabe', 2016], ['Asha Raman', 2016], ['Shuyang Lin', 2013],
]
// people found by hand around the campus who are NOT in the directory export: no generated row
// may look like them (a generated "Tina Hughes" would swallow "T. Hughes")
export const HAND_YEARS = { 'Julian Morales': 2004, 'Marisol Vega': 2003, 'T. Hughes': 2003, 'Ian C.': 2046 }
// script X5 (12-14): the two rangers who were on IRC keep their nicks from campus-watch.log
export const HAND_USERS = { 'Ian C.': 'ianc', 'Marguerite Dubois': 'mdubois' }
export const handRow = (n) => humanRow(n, HAND_USERS[n] || '', HAND_YEARS[n] ?? '')
const HAND_FAMILIES = new Set(['Morales', 'Vega', 'Hughes', 'Al-Sayed', 'Brandt', 'Rivera'])
let humansCache = null
// One line of humans.txt: name, LDAP username (blank when nobody could recover it), start year.
// (user 12-06: the credits show each person's username too; hand-collected names have none)
export function humanRow(name, user, year) {
  return `${name.padEnd(24)} ${(user || '').padEnd(10)} ${year ?? ''}`.trimEnd()
}

// Directory usernames (docs/GDD.md §6.2). Unique across the whole company (~200,000), not just this
// site: common first names went to people at other offices after 2003, common initial+surname after
// 2010. Six styles mixed by start year; a taken one falls to the next style, never a digit.
const fold = (x) => x.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase()
const KNOWN_USERS = {
  'Shuyang Lin': 'shuyang', 'Asha Raman': 'asha', 'Dimitri Volkov': 'dimitri', 'Yiming Chen': 'yimingc', 'Gordon Hartley': 'gordon',
  'Aiko Nakamura': 'aiko', 'Sven Lindqvist': 'sven', 'Chidi Okafor': 'chidi', 'Ruth Abernathy': 'ruth', 'Camille Moreau': 'cmoreau',
  'Lan Shen': 'lans', 'Olu Adeyemi': 'olu', 'Kenji Watanabe': 'kwatanabe', Claude: 'claude',
}
// usernames the player can't register: the people in the story, and the bot (script 12-06)
export const RESERVED = new Set([...Object.values(KNOWN_USERS), 'ianc', 'mdubois', 'ranger-bot', 'rangerbot', 'ranger'])
const NICKS = ['moose', 'pixel', 'bear', 'sparky', 'noodle', 'otter', 'kiwi', 'ziggy', 'mango', 'dash', 'tank', 'fuzz', 'patch', 'bits', 'zed',
  'moss', 'kite', 'rook', 'juno', 'bowtie', 'nacho', 'quokka', 'sprout', 'tofu', 'biscuit', 'lark', 'comet', 'wren', 'yeti', 'fern',
  'echo', 'rusty', 'sable', 'pip', 'orca', 'tango', 'gizmo', 'banjo', 'pickle', 'blink', 'zork', 'spud', 'mochi', 'boba', 'gecko', 'jinx',
  'puffin', 'radish', 'scout', 'tux', 'grep', 'lambda', 'maple', 'jazz', 'polar', 'meep', 'zap', 'doodle', 'chai', 'umami', 'wasabi']
// other offices had these before anyone here could ask (GDD §6.2)
const COMMON_FIRST = new Set(('john david michael james robert william richard thomas mark paul daniel chris kevin brian jason ryan eric steve ' +
  'scott mike matt andrew josh tyler jake sam ben alex nick tom dan greg derek sean adam kyle jeff peter gary ' +
  'mary jennifer linda sarah emily jessica ashley laura amanda rachel lisa anna maria emma olivia sophia hannah katie megan ' +
  'wei jing li yan min hui ying jun lei ming xin hong lin tao fang yu jie hao chen ' +
  'priyanka priya rahul amit raj ravi anil sunil vijay arjun rohan neha pooja anjali deepa kavya ananya aditya vikram sanjay ' +
  'jose juan carlos luis miguel javier diego maria ana sofia lucia carmen rosa elena isabel ' +
  'hiroshi takeshi kenji yuki yuko akiko sora ji minjun jiwoon hyun seo jin sung ' +
  'ahmed mohammed ali omar fatima sara nadia samira tariq hassan ' +
  'mei linh minh anh duc thao quang huong').split(' '))
const COMMON_FAM = new Set(('smith johnson williams brown jones miller davis wilson anderson taylor thomas moore martin jackson lee white harris ' +
  'clark lewis walker hall young allen king wright scott green baker adams nelson hill campbell mitchell roberts carter turner ' +
  'chen wang li zhang liu yang huang zhao wu zhou xu sun ma zhu hu guo he lin gao luo ' +
  'kim park choi jung kang cho yoon jang lim han ' +
  'patel singh kumar sharma gupta shah mehta iyer reddy nair rao joshi das ' +
  'garcia rodriguez martinez hernandez lopez gonzalez perez sanchez ramirez torres flores rivera gomez diaz cruz ortiz ' +
  'nguyen tran pham hoang phan vu vo dang bui do ho ngo duong ly ' +
  'tanaka suzuki takahashi watanabe ito yamamoto nakamura kobayashi sato').split(' '))
const hashStr = (x) => { let h = 2166136261; for (let i = 0; i < x.length; i++) h = Math.imul(h ^ x.charCodeAt(i), 16777619); return h >>> 0 }
//            F   I   IL  FL  FI  N
const MIX = [
  [2004, [70, 15, 7, 2, 3, 3]],
  [2010, [15, 15, 35, 15, 15, 5]],
  [2018, [4, 5, 38, 28, 20, 5]],
  [9999, [1, 4, 36, 36, 20, 3]],
]
const STYLES = ['F', 'I', 'IL', 'FL', 'FI', 'N']
export function usernameFor(name, year, taken = new Set()) {
  if (KNOWN_USERS[name]) { taken.add(KNOWN_USERS[name]); return KNOWN_USERS[name] }
  const parts = name.split(/[\s-]+/).map(fold).filter(Boolean)
  const g = parts[0] || 'x'
  const fam = parts.slice(1).join('') || g
  const y = year || 2035
  const rnd = (k) => (hashStr(name + '|' + k) % 10000) / 10000
  const letters = 'abcdefghijklmnoprstw'
  const initials = (k = 0) => (fam.length <= 3 ? g[0] + fam : g[0] + letters[(hashStr(name + 'mid') + k * 7) % letters.length] + fam[0])
  // taken by someone at another office
  const elsewhere = (u, style) => {
    if (style === 'F') return y > 2003 && (COMMON_FIRST.has(g) || (y > 2006 && rnd('F') < 0.85))
    if (style === 'IL') return y >= 2010 && COMMON_FAM.has(fam)
    if (style === 'I') return y > 2004 && rnd('I' + u) < 0.6
    return false
  }
  const form = {
    F: () => g, I: () => initials(), IL: () => g[0] + fam, FL: () => g + fam, FI: () => g + fam[0],
    N: () => NICKS[hashStr(name + 'nick') % NICKS.length],
  }
  const ok = (u, style) => u && /^[a-z]{3,10}$/.test(u) && !taken.has(u) && !elsewhere(u, style)
  const take = (u) => { taken.add(u); return u }
  // the style this person would have picked, by start year
  const mix = MIX.find(([until]) => y <= until)[1]
  let r = rnd('style') * 100
  let style = STYLES[STYLES.length - 1]
  for (let i = 0; i < STYLES.length; i++) { if (r < mix[i]) { style = STYLES[i]; break } r -= mix[i] }
  const first = form[style]()
  if (ok(first, style)) return take(first)
  if (style === 'N') for (let i = 1; i < NICKS.length; i++) { const u = NICKS[(hashStr(name + 'nick') + i * 11) % NICKS.length]; if (ok(u, 'N')) return take(u) }
  // collisions: F → FI → IL → FL → first + 2 of family → 2 of first + family → initials with another middle letter
  for (const [st, u] of [['F', g], ['FI', g + fam[0]], ['IL', g[0] + fam], ['FL', g + fam], ['X', g + fam.slice(0, 2)], ['X', g.slice(0, 2) + fam]]) if (ok(u, st)) return take(u)
  for (let k = 1; k < 40; k++) { const u = initials(k); if (ok(u, 'X')) return take(u) }
  for (let k = 3; k <= g.length; k++) { const u = (g.slice(0, k) + fam).slice(0, 10); if (ok(u, 'X')) return take(u) }
  let u = (g + fam).slice(0, 9)
  for (const c of letters) if (!taken.has(u + c)) return take(u + c)
  return take(u)
}

const TEAM_GIVEN = new Set(['Lan', 'Kenji', 'Olu', 'Asha', 'Dimitri', 'Yiming', 'Julian', 'Yao', 'Shuyang'])
export function humansBody() {
  if (humansCache) return humansCache
  const rnd = mulberry32(2035)
  const seen = new Set(FIXED.map((f) => f[0]))
  const rows = [...FIXED]
  while (rows.length < 2000) {
    const y = 1999 + Math.floor(Math.pow(rnd(), 0.8) * 36)
    const n = randomName(rnd, y)
    // EN run 12-14: "Lan Zhang 2034" read as a mistake for Lan Shen: no generated namesakes of the team
    if (seen.has(n) || HAND_FAMILIES.has(n.split(' ').slice(1).join(' ')) || CATALOG.some((c) => c[0] === n) || TEAM_GIVEN.has(n.split(' ')[0])) continue
    seen.add(n)
    rows.push([n, y])
  }
  rows.sort((a, b) => a[1] - b[1])
  rows.push(['Yiming Chen', 2035])
  const taken = new Set([...Object.values(KNOWN_USERS), 'yao', G().firstNick, G().nick].filter(Boolean))
  humansCache = rows.map(([n, y]) => humanRow(n, usernameFor(n, y, taken), y))
  return humansCache
}
const HEADER = ['# humans.txt', '# Logoog Bayside Campus · Mountain Park, CA · 1999 – 2035', '# everyone who ever worked here', '# in order of start date', '']
const TODO = ['', '# TODO: everyone else. directory gets wiped tomorrow at midnight. write down whoever we can find', '#       badge wall, signatures, mugs, lockers. people leave their names behind', '#       -- Asha, 08/28 22:10', '# TODO: me  —Asha']

// Is a name from the notebook already a row of the directory export? Matches the given name and
// the family name, either one may be an initial ("Kenji W.", "T. Hughes"); a nickname in quotes
// is ignored (Tom "Tommy" Brandt). Hand-found people who aren't in the export (the janitor, old
// signatures) get their own rows with a blank username (Shuyang 12-06).
const split = (n) => {
  const w = n.replace(/"[^"]*"/g, ' ').trim().split(/\s+/)
  return [w[0] || '', w.slice(1).join(' ')]
}
const part = (a, b) => {
  a = a.toLowerCase()
  b = b.toLowerCase()
  if (!a || !b) return false
  if (/^[a-z]\.$/.test(a)) return b[0] === a[0]
  if (/^[a-z]\.$/.test(b)) return a[0] === b[0]
  return a === b
}
export function inList(name) {
  const [g, f] = split(name)
  if (!f) return false
  return humansBody().some((l) => {
    const [rg, rf] = split(l.slice(0, 24).trim())
    return part(g, rg) && part(f, rf)
  })
}

// lines added in chapter 5 (vim) and 6
export function addedLines() {
  const r = G().repo || {}
  return r.added || []
}

// ---- files -----------------------------------------------------------------
function scrollJs() {
  const src = block('4-6', 1)
  const fix = (G().repo || {}).scroll
  if (fix === 'stop') return src.replace(/  \/\/ for now: scrolls once, exits, screen goes black\.\n\s*\/\/ figure it out tomorrow\./, '  // goes black at the end. like a movie. figured it out.')
  if (fix === 'loop') return src.replace(/while \(i < names\.length\) \{\n(\s+)show\(names\[i\]\)\n\s+i\+\+/, 'while (true) {\n$1show(names[i])\n$1i = (i + 1) % names.length  // loop back. so it never crashes. —D said so')
  return src
}

// 4-9 (script 9d36dd1): one log per channel. #hce (the team, 2009 – 2035-08-29) = every irc node
// but the last; #campus-watch (Dimitri's ranger channel, from 2043-03-18) = the last node
function logLines(nodes) {
  const lines = []
  for (const n of nodes) {
    for (const l of n.lines) {
      const st = l.stamp ? `[${l.stamp}] ` : ''
      if (l.kind === 'raw') { lines.push(l.text); continue }
      lines.push(l.kind === 'act' ? `${st}* ${l.nick.replace(/:$/, '')} ${l.text}` : `${st}<${l.nick}> ${l.text}`)
    }
    lines.push('')
  }
  return lines
}
const logNodes = () => ircNodes('4-9').filter((n) => n.type === 'irc')
function hceLog() {
  const n = logNodes()
  return ['[2009-04-01 10:00] * dimitri has joined #hce', '...', '(skipping to the last month: August 2035)', '', ...logLines(n.slice(0, -1))].join('\n')
}
function campusLog() {
  return logLines(logNodes().slice(-1)).join('\n')
}

// git commit stages everything on this machine (user 12-07): Dimitri wraps git in ~/.bashrc so
// `git commit` runs `git commit -a`. Real git can't alias a built-in, hence the shell function.
const BASHRC = [
  '# ~/.bashrc',
  'export EDITOR=vim',
  'export PS1="\\u@\\h:\\w\\$ "',
  'alias ll="ls -la"',
  '',
  "# 二十五年了，每次都忘 git add。commit 就是 commit -a，别跟我讲道理。 —D",
  'git() {',
  '  if [ "$1" = commit ]; then shift; command git commit -a "$@"',
  '  else command git "$@"; fi',
  '}',
]
const GIT_FN = BASHRC.slice(BASHRC.indexOf('git() {'))
const GITCONFIG = [
  '[user]', '\tname = Dimitri Volkov', '\temail = dimitri@logoog.com',
  '[core]', '\teditor = vim',
  '[alias]', '\tci = commit -a', '\tst = status', '\tlg = log --oneline',
  '\t# 想让 commit 本身也带 -a？git 不让覆盖自带命令。去看 ~/.bashrc',
  '[agent]', '\tautocommit = false',
]
const FILES = {
  '~/.bashrc': () => BASHRC.join('\n'),
  '~/.gitconfig': () => GITCONFIG.join('\n'),
  '~/.xscreensaver': () => block('4-3', 3).split('\n').slice(1).join('\n'),
  '~/credits/README.md': () => block('4-3', 2),
  '~/credits/scroll.js': scrollJs,
  '~/ircd/ircd.conf': () => ['# ircd.conf', 'servername  irc.campus.logoog.internal', 'network     Logoog Campus IRC (est. 2009)', 'listen      6667', 'channel     #hce', 'channel     #campus-watch', '# 别关。 —D'].join('\n'),
  '~/ircd/hce.log': hceLog,
  '~/ircd/campus-watch.log': campusLog,
}
FILES['~/credits/.git/HEAD'] = () => 'ref: refs/heads/main'
FILES['~/credits/.git/config'] = () => ['[core]', '\trepositoryformatversion = 0', '\tbare = false', '[user]', '\tname = Dimitri Volkov'].join('\n')
FILES['~/credits/.git/refs/heads/main'] = () => (LOG()[0] || '').slice(0, 7) + '…'
// Directory tree. A name ending in / is a subdirectory.
const DIRS = {
  '~': ['credits/', 'ircd/', '.bashrc', '.gitconfig', '.xscreensaver'],
  '~/credits': ['README.md', 'humans.txt', 'scroll.js', '.git/'],
  '~/credits/.git': ['HEAD', 'config', 'objects/', 'refs/'],
  '~/credits/.git/objects': ['pack/'],
  '~/credits/.git/objects/pack': [],
  '~/credits/.git/refs': ['heads/'],
  '~/credits/.git/refs/heads': ['main'],
  '~/ircd': ['ircd.conf', 'hce.log', 'campus-watch.log'],
}
const isFile = (p) => !!FILES[p] || p === '~/credits/humans.txt'

// Turns a path typed by the player into a ~-rooted path. No argument means the current directory.
function resolve(cwd, p) {
  if (p === undefined || p === '' || p === '.') return cwd
  p = p.replace(/^\/home\/dimitri/, '~')
  if (p === '~') return '~'
  const parts = p.startsWith('~') ? p.split('/') : [...cwd.split('/'), ...p.split('/')]
  const outp = []
  for (const x of parts) {
    if (!x || x === '.') continue
    if (x === '..') outp.length > 1 && outp.pop()
    else outp.push(x)
  }
  if (outp[0] !== '~') outp.unshift('~')
  return outp.join('/')
}

function lsOne(d, arg, all) {
  if (DIRS[d]) {
    // .xscreensaver in ~ stays visible on purpose (the chapter 4 clue)
    const list = DIRS[d].filter((f) => all || !f.startsWith('.') || (d === '~' && f === '.xscreensaver'))
    return (all ? ['./', '../', ...list] : list).join('  ')
  }
  if (isFile(d)) return arg
  return null
}

// ---- git ---------------------------------------------------------------------
const LOG = () => block('4-5', 1).split('\n').filter(Boolean)

function gitStatus() {
  const r = G().repo || {}
  const mod = []
  if ((r.added || []).length) mod.push('humans.txt')
  if (r.scroll) mod.push('scroll.js')
  if (r.todo || r.dimitri || r.self) mod.includes('humans.txt') || mod.push('humans.txt')
  out('On branch main')
  if (r.committed) return out('nothing to commit, working tree clean')
  if (!mod.length) return out('nothing to commit, working tree clean')
  out(r.staged ? 'Changes to be committed:' : 'Changes not staged for commit:\n  (use "git add <file>..." to update what will be committed)')
  for (const f of mod) out(`        modified:   ${f}`)
}

export function diffLines() {
  const r = G().repo || {}
  const o = []
  const humans = (r.added || []).length || r.todo || r.dimitri || r.self
  if (humans) {
    o.push('diff --git a/humans.txt b/humans.txt')
    if (r.dimitri) {
      o.push('@@ -847,6 +847,7 @@')
      for (const l of humansBody()) if (/^(Chidi Okafor|Ruth Abernathy)/.test(l)) o.push(' ' + l)
      o.splice(o.length - 1, 0, '+' + humanRow('Dimitri Volkov', 'dimitri', 2004))
    }
    if (r.self) {
      o.push('@@ -2001,3 +2002,4 @@')
      o.push(' ' + humansBody()[humansBody().length - 1])
      o.push('+' + humanRow('Yao Xu', G().nick, 2046))
    }
    o.push('@@ -2004,6 +2006,' + (6 + (r.added || []).length) + ' @@')
    o.push(' # TODO: everyone else. directory gets wiped tomorrow at midnight. write down whoever we can find')
    for (const a of r.added || []) o.push(`+${handRow(a)}`)
    if (r.todo === 'asha') o.push('-# TODO: me  —Asha', "+# Asha's already up there. she always was")
    else if (r.todo === 'delete') o.push('-# TODO: me  —Asha')
    else o.push(' # TODO: me  —Asha')
  }
  if (r.scroll === 'loop') {
    o.push('diff --git a/scroll.js b/scroll.js')
    o.push(...block('5-3b', 1).split('\n'))
  } else if (r.scroll === 'stop') {
    o.push('diff --git a/scroll.js b/scroll.js')
    o.push(...block('5-3b', 2).split('\n'))
  }
  return o
}

function gitDiff() {
  for (const l of diffLines()) out(l)
}

// A numbered menu inside the terminal; resolves with the picked index.
export function termChoose(title, options) {
  const s = G()
  const prev = { handler: s.term.handler, prompt: s.term.prompt }
  if (title) out(title)
  options.forEach((o, i) => out(`  ${i + 1}) ${L(o)}`)) // translated per option (EN run: the numbered lines stayed Chinese)
  return new Promise((resolve) => {
    let done = false
    const pick = (n) => {
      if (done) return
      done = true
      window.removeEventListener('keydown', key, true)
      out(`choose [1-${options.length}]: ${n}`)
      G().termSet(prev)
      resolve(n - 1)
    }
    // a number key picks straight away (as in IRC); typing the number + Enter works too
    const key = (e) => {
      const st = G()
      if (!st.lid || st.tab !== 'term' || e.altKey || e.metaKey || e.ctrlKey) return
      const n = Number(e.key)
      if (n >= 1 && n <= options.length) {
        e.preventDefault()
        e.stopPropagation()
        pick(n)
      }
    }
    window.addEventListener('keydown', key, true)
    s.termSet({
      prompt: `choose [1-${options.length}]:`,
      handler: (line) => {
        if (!line.trim()) return // a stray Enter after a number key (playtest: extra "please enter" lines)
        // full-width digits and "1)" count; vim habits too: :wq / :x / ZZ take the first (the edit),
        // :q / :q! / q the ':q' entry if there is one (players who know vim type these)
        const v = line.trim().replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[).、.]$/, '')
        let n = Number(v)
        const quit = options.findIndex((o) => /^:q/.test(o)) + 1
        if (/^(:wq!?|:x|ZZ|:w)$/i.test(v)) n = 1
        else if (/^(:q!?|q|ZQ|:qa!?)$/i.test(v) && quit) n = quit
        if (n >= 1 && n <= options.length) pick(n)
        else out(`please enter 1-${options.length}${quit ? `  (or :q)` : ''}`)
      },
    })
  })
}

async function git(args) {
  const [sub, ...rest] = args
  const s = G()
  switch (sub) {
    case 'log':
      if (s.repo?.committed) out(`${s.repo.hash || 'a7c04d6'} ${s.repo.msg}`)
      for (const l of LOG()) out(l)
      emit('term', 'git log')
      return
    case 'show': {
      const h = !rest[0] || /^HEAD$/i.test(rest[0]) ? '3f9a1c2' : rest[0].slice(0, 7)
      if (h === '3f9a1c2') out(block('4-5', 3))
      else if (h === 'a77e01b') out(block('4-5', 5))
      else {
        const l = LOG().find((x) => x.startsWith(h))
        if (!l || !h) return out(`fatal: ambiguous argument '${rest[0] || ''}': unknown revision`)
        out(`commit ${h}...\nAuthor: ${/coffee|init|font|scroll|import/.test(l) ? 'Asha Raman <asha@logoog.com>' : 'Dimitri Volkov <dimitri@logoog.com>'}\n\n    ${l.slice(8)}`)
      }
      emit('term', `git show ${h}`)
      return
    }
    case 'diff':
      return gitDiff()
    case 'status':
      gitStatus()
      emit('term', 'git status')
      return
    case 'add':
      if (!rest.length) return out('Nothing specified, nothing added.')
      s.set({ repo: { ...(s.repo || {}), staged: true } })
      emit('term', 'git add')
      emit('term', `git add ${rest.join(' ')}`)
      return
    case 'config':
      return out(['user.name=Dimitri Volkov', 'user.email=dimitri@logoog.com', 'core.editor=vim', 'alias.ci=commit -a', 'alias.st=status', 'alias.lg=log --oneline', 'agent.autocommit=false', 'core.repositoryformatversion=0', 'core.bare=false'].join('\n'))
    case 'ci':
      return git(['commit', ...rest])
    case 'st':
      return git(['status', ...rest])
    case 'lg':
      return git(['log', '--oneline', ...rest])
    case 'commit':
      if (s.commitHandler) return s.commitHandler(rest)
      return out('[许遥的手停在键盘上。还不是时候。]')
    default:
      return out(`git: '${sub || ''}' is not a git command. See 'git --help'.`)
  }
}

// ---- the shell ---------------------------------------------------------------
async function catHumans() {
  const body = humansBody()
  const added = addedLines()
  out(HEADER.join('\n'))
  G().termSet({ busy: true })
  for (let i = 0; i < 60; i++) {
    out(body[i])
    await sleep(G().fastForward ? 5 : 90)
    if (G().term.stop) break
  }
  out(`... (${body.length - 70} more lines) ...`)
  const r = G().repo || {}
  for (const l of body.slice(-10)) out(l)
  if (r.self) out(humanRow('Yao Xu', G().nick, 2046))
  for (const l of TODO.slice(0, 4)) out(l)
  for (const a of added) out(handRow(a))
  if (r.todo === 'asha') out("# Asha's already up there. she always was")
  else if (r.todo !== 'delete') out(TODO[4])
  G().termSet({ busy: false, stop: false })
  emit('term', 'cat humans.txt')
}

// script 4-9 (eb368c2): after `* asha has quit (好吧。明天见)` the log holds two or three seconds with the
// cursor blinking, then the 00:00 and 07:31 lines come one at a time. campus-watch.log is NOT opened
// for the player any more: a notebook line and a grey `cat campus-watch.log` (Tab / Enter takes it).
async function catHce() {
  const lines = hceLog().split('\n')
  const k = lines.findIndex((l) => /\* asha has quit/.test(l))
  out(lines.slice(0, k + 1).join('\n'))
  G().termSet({ busy: true })
  const wait = async (ms) => { for (let t = 0; t < ms && !G().term.stop; t += 100) await sleep(G().fastForward ? 10 : 100) }
  await wait(2800)
  for (const l of lines.slice(k + 1)) {
    out(l)
    await wait(/^\[/.test(l) ? 900 : 200)
  }
  G().termSet({ busy: false, stop: false })
  G().flag('hceRead')
  if (!G().flags.readLog) {
    G().note('还有一个日志。')
    if (!G().term.hint || ['cat hce.log', 'cd ~/ircd'].includes(G().term.hint)) G().termSet({ hint: 'cat campus-watch.log' })
  }
  emit('term', 'cat hce.log')
}

export async function remoteShell(line) {
  const s = G()
  const cwd = s.term.cwd
  const [c0, ...args] = line.trim().split(/\s+/)
  const cmd = (c0 || '').toLowerCase() // "LS", "Git log": players' caps lock / phone habits
  switch (cmd) {
    case '':
      return
    case 'help':
      return out('ls  cd  cat  pwd  git log | show | diff | status | add | commit  vim  clear  exit')
    case 'pwd':
      return out(cwd.replace('~', '/home/dimitri'))
    case 'whoami':
      return out('dimitri')
    case 'clear':
      return s.termSet({ lines: [] })
    case 'ls':
    case 'll':
    case 'dir': {
      const all = cmd === 'll' || args.some((a) => /^-\w*a/.test(a))
      const paths = args.filter((a) => !a.startsWith('-'))
      if (!paths.length) return out(lsOne(cwd, '.', all))
      const res = paths.map((a) => {
        const r = lsOne(resolve(cwd, a), a, all)
        if (r === null) return `ls: cannot access '${a}': No such file or directory`
        return paths.length > 1 && DIRS[resolve(cwd, a)] ? `${a}:\n${r}` : r
      })
      return out(res.join('\n\n'))
    }
    case 'cd': {
      if (args[0] === '-') {
        const prev = s.term.prev || '~'
        s.termSet({ prev: cwd, cwd: prev, prompt: `dimitri@gw-credits-01:${prev}$` })
        return out(prev.replace('~', '/home/dimitri'))
      }
      const d = args[0] ? resolve(cwd, args[0]) : '~'
      if (!DIRS[d]) return out(`bash: cd: ${args[0]}: ${isFile(d) ? 'Not a directory' : 'No such file or directory'}`)
      s.termSet({ prev: cwd, cwd: d, prompt: `dimitri@gw-credits-01:${d}$` })
      return
    }
    case 'cat':
    case 'less':
    case 'more': {
      if (!args[0]) return
      const p = resolve(cwd, args[0])
      if (p === '~/credits/humans.txt') return catHumans()
      if (p === '~/ircd/hce.log') return catHce()
      const f = FILES[p]
      if (!f) return out(`cat: ${args[0]}: ${DIRS[p] ? 'Is a directory' : 'No such file or directory'}`)
      out(f())
      if (p === '~/ircd/campus-watch.log') {
        G().flag('readLog')
        if (G().term.hint === 'cat campus-watch.log') G().termSet({ hint: null })
      }
      emit('term', `cat ${p.split('/').pop()}`)
      return
    }
    case 'git':
      if (cwd !== '~/credits' && !cwd.startsWith('~/credits/')) return out('fatal: not a git repository (or any of the parent directories): .git')
      return git(args)
    case 'vim':
    case 'vi':
    case 'nano':
      if (s.vimHandler) return s.vimHandler(args[0] ? resolve(cwd, args[0]).split('/').pop() : '')
      return out('[许遥看着光标。现在还不知道该改什么。]')
    case 'exit':
    case 'logout':
      s.termSet({ handler: null, cwd: '~', prompt: `${s.nick}@prismbook:~$` })
      return out('Connection to 10.0.3.1 closed.')
    case 'type':
    case 'which':
      if (args[0] === 'git') return out(cmd === 'which' ? '/usr/bin/git' : ['git is a function', ...GIT_FN].join('\n'))
      if (args[0] === 'll') return out('ll is aliased to `ls -la\'')
      return out(args[0] && REMOTE_CMDS.includes(args[0]) ? `${args[0]} is /usr/bin/${args[0]}` : `bash: type: ${args[0] || ''}: not found`)
    case 'alias':
      return out("alias ll='ls -la'")
    case 'sudo':
      return out('dimitri is not in the sudoers file.  This incident will be reported.')
    default:
      return out(`${cmd}: command not found`)
  }
}

// written into the Prismbook notes once the player has the address (sticky note or first login)
export const SSH_NOTE = '地下室那台机器：ssh dimitri@10.0.3.1（密码：喷泉里那棵树）'

// ssh from the Prismbook
export async function ssh(target) {
  const s = G()
  if (!/10\.0\.3\.1|gw-credits/.test(target || '')) return out(`ssh: Could not resolve hostname ${target || ''}: Name or service not known`)
  if (!s.sshAllowed || s.signal === 0) return out(`ssh: connect to host ${target} port 22: ${s.signal === 0 ? 'Network is unreachable' : 'Connection refused'}`)
  const lines = block('4-1', 0).split('\n').slice(2, -1)
  if (!s.flags.loggedIn) for (const l of lines) out(l)
  return askPassword()
}

function askPassword() {
  const s = G()
  if (s.flags.loggedIn) return connected()
  const back = { prompt: s.term.prompt, handler: s.term.handler, secret: false }
  s.termSet({
    prompt: "dimitri@10.0.3.1's password:",
    secret: true,
    handler: async (pw) => {
      // a command typed at the password prompt (pacing playtest: "ssh …" again was eaten as the
      // password): cancel the login like ^C and run it at the normal prompt
      if (/^\s*(ssh|exit|ls|cd|cat|help|clear|vim|git|whoami|pwd)\b/.test(pw) && !PASSWORDS.includes(pw.trim().toLowerCase())) {
        out('^C')
        G().termSet(back)
        return back.handler ? back.handler(pw.trim()) : import('./terminal.js').then((m) => m.localShell(pw.trim()))
      }
      if (PASSWORDS.includes(pw.trim().toLowerCase())) {
        G().flag('loggedIn')
        return connected(true)
      }
      out('Permission denied, please try again.')
      emit('term', 'badpw')
    },
  })
}

function connected(first) {
  const s = G()
  if (first) out('\nLast login: Tue Aug 28 23:44:12 2035 from 10.0.3.1\n')
  G().note(SSH_NOTE)
  s.termSet({ secret: false, cwd: '~', prompt: 'dimitri@gw-credits-01:~$', handler: remoteShell })
  emit('term', 'login')
}

// ---- Tab completion ------------------------------------------------------------
const REMOTE_CMDS = ['ls', 'cd', 'cat', 'less', 'pwd', 'git', 'vim', 'clear', 'exit', 'help', 'whoami', 'type', 'alias']
const GIT_SUBS = ['log', 'show', 'diff', 'status', 'add', 'commit']

// Bash-like completion: returns { text } with the new input, and/or { list } of choices to print.
export function completeWith(text, words, cwd) {
  const parts = text.split(' ')
  const last = parts[parts.length - 1]
  let cands
  if (parts.length === 1) cands = words.cmds
  else if (parts[0] === 'git' && parts.length === 2) cands = GIT_SUBS
  else if (parts[0] === 'git' && parts[1] === 'show' && parts.length === 3) cands = LOG().map((l) => l.slice(0, 7))
  else if (words.args && parts.length === 2 && words.args[parts[0]]) cands = words.args[parts[0]]
  else if (cwd) {
    const slash = last.lastIndexOf('/')
    const dirPart = slash >= 0 ? last.slice(0, slash + 1) : ''
    const dir = DIRS[resolve(cwd, dirPart || '.')]
    const base = last.slice(slash + 1)
    cands = (dir || []).filter((f) => !f.startsWith('.') || base.startsWith('.')).map((f) => dirPart + f)
    if (parts[0] === 'cd') cands = cands.filter((f) => f.endsWith('/'))
  } else cands = words.files || []
  const m = cands.filter((c) => c.startsWith(last))
  if (!m.length) return {}
  let pre = m[0]
  for (const c of m) while (!c.startsWith(pre)) pre = pre.slice(0, -1)
  const head = parts.slice(0, -1).join(' ') + (parts.length > 1 ? ' ' : '')
  if (m.length === 1) return { text: head + pre + (pre.endsWith('/') ? '' : ' ') }
  if (pre.length > last.length) return { text: head + pre }
  return { list: m.map((c) => c.slice(c.lastIndexOf('/', c.length - 2) + 1)).join('  ') }
}

export function completeRemote(text) {
  return completeWith(text, { cmds: REMOTE_CMDS }, G().term.cwd)
}
