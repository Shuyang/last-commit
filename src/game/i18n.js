import { useGame } from './store.js'
import { EN, EN_PATTERNS } from './en.js'
import { IS_TOUCH } from './touch.js'

// UI strings. Dialogue comes from docs/script (Chinese); English dialogue files can be
// added later as docs/script/en/*.md with the same structure.
const S = {
  zh: {
    subtitle: '人类保护区 · Logoog Bayside Campus Historic Site (#A-0291) · Mountain Park, CA · 2046',
    newGame: '新游戏', cont: '继续', chapters: '选择章节', back: '返回',
    clickResume: '点击继续', keyResume: '按任意键或点击，继续', paused: '暂停',
    move: '移动', run: '跑', jump: '跳', look: '环顾', use: '查看 / 使用', lidKey: '打开 Prismbook（Esc 合上）', pause: '暂停', closeLid: '合上 Prismbook', cueMsg: '新消息 · 按 B 打开 Prismbook', cueOpen: '按 B 打开 Prismbook', cueClose: '按 Esc 合上 Prismbook', cueSignal: '没有信号 · 走回广场附近', cueTab: 'Alt+1 切回聊天', cueTerm: 'Alt+2 切到终端', tabComplete: 'Tab 补全',
    hold: '按住', loading: '载入中……', ircKeys: 'Enter 发送 / 快进 · 数字键选择 · Alt+数字键 切换页面 · PgUp 往回翻', offline: '（离线）', noSignal: '没有信号', sendHint: 'Enter 发送',
    typeHere: '输入消息，Enter 发送（/help）', irc: 'IRC', term: '终端', notes: '笔记',
    objective: '目标', checklist: '今日清单', names: '名字', nameCount: (n) => `已抄下 ${n} 个`, namesPage: '名字', nobody: 'nobody yet.',
    noPower: 'Prismbook 没电了。', lowBattery: '电量低', charging: '充电中',
    close: 'E / 点击 关闭', lite: '画面卡的话，在网址后加 ?lite',
    updated: (d) => { const [y, m, a] = d.split('-').map(Number); return `最后更新：${y} 年 ${m} 月 ${a} 日` },
    langNote: '', lang: 'English',
    ch: ['', '第一章 · 新人', '第二章 · 信号', '第三章 · 山火', '第四章 · 沉默', '第五章 · Last Commit', '第五章 · Last Commit'],
    choose: '选一个（按数字键）', inputLocked: '……',
    sound: '声音开 / 关', soundOn: '声音：开', soundOff: '声音：关',
  },
  en: {
    subtitle: 'Human Reserve · Logoog Bayside Campus Historic Site (#A-0291) · Mountain Park, CA · 2046',
    newGame: 'New game', cont: 'Continue', chapters: 'Chapters', back: 'Back',
    clickResume: 'Click to resume', keyResume: 'Press any key or click to resume', paused: 'Paused',
    move: 'move', run: 'run', jump: 'jump', look: 'look', use: 'examine / use', lidKey: 'open Prismbook (Esc closes)', pause: 'pause', closeLid: 'close the Prismbook', cueMsg: 'New message · press B to open the Prismbook', cueOpen: 'Press B to open the Prismbook', cueClose: 'Press Esc to close the Prismbook', cueSignal: 'No signal · head back toward the plaza', cueTab: 'Alt+1 back to chat', cueTerm: 'Alt+2 to the terminal', tabComplete: 'Tab completes',
    hold: 'Hold', loading: 'Loading…', ircKeys: 'Enter send / skip ahead · number keys to choose · Alt+number switch tabs · PgUp scroll back', offline: '(offline)', noSignal: 'no signal', sendHint: 'Enter to send',
    typeHere: 'Type a message, Enter to send (/help)', irc: 'IRC', term: 'Terminal', notes: 'Notes',
    objective: 'Objective', checklist: "Today's checklist", names: 'Names', nameCount: (n) => `${n} copied`, namesPage: 'Names', nobody: 'nobody yet.',
    noPower: 'The Prismbook is dead.', lowBattery: 'low battery', charging: 'charging',
    close: 'E / click to close', lite: 'If it runs slowly, add ?lite to the URL',
    updated: (d) => 'Last updated ' + new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }),
    langNote: '', lang: '中文',
    ch: ['', 'Chapter 1 · Noob', 'Chapter 2 · Signal', 'Chapter 3 · Smoke', 'Chapter 4 · Silence', 'Chapter 5 · Last Commit', 'Chapter 5 · Last Commit'],
    choose: 'Pick one (number keys)', inputLocked: '…',
    sound: 'sound on / off', soundOn: 'Sound on', soundOff: 'Sound off',
  },
}

// Mac keyboards have Option (⌥), not Alt: show the key the player actually has (Shuyang 12-06)
export const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '')
// phones: the key names become the on-screen buttons (▤ opens the Prismbook, tabs are tapped)
const touchKeys = (s) => s
  .replace(/按 ?B/g, '点 ▤').replace(/[（(]B[)）]/g, '（▤）').replace(/\b[Pp]ress B\b/g, (m) => (m[0] === 'P' ? 'Tap' : 'tap') + ' ▤')
  .replace(/[（(]Esc[^)）]*[)）]/g, '').replace(/按 ?Esc ?/g, '点 ✕ ').replace(/\b[Pp]ress Esc\b/g, (m) => (m[0] === 'P' ? 'Tap' : 'tap') + ' ✕')
  .replace(/[（(]?(Alt|⌥)\+\d[)）]?\s?/g, '').replace(/按住 Shift 可以跑/, '摇杆推到底可以跑').replace(/Hold Shift to run/i, 'Push the stick all the way to run')
export const keys = (text) => {
  text = L(text)
  if (typeof text !== 'string') return text
  if (IS_TOUCH) return touchKeys(text)
  return IS_MAC ? text.replace(/Alt\+/g, '⌥') : text
}

// Story strings written in the game code (objectives, hints, popups, prompts …) are Chinese in the
// code; L() swaps in the English line from src/game/en.js when the game is in English. The English
// is written for English readers, not word for word (user 12-07). Unknown text stays as it is.
export function L(text) {
  if (typeof text !== 'string' || !text || useGame.getState().lang !== 'en' || !/[\u3000-\u9fff\uff00-\uffef]/.test(text)) return text
  const hit = EN[text] ?? EN[text.trim()]
  if (hit != null) return hit
  for (const [re, f] of EN_PATTERNS) {
    const m = text.match(re)
    if (m) return f == null ? text : typeof f === 'function' ? f(...m.slice(1)) : f
  }
  // date cards and the like: '6 月 29 日 · 下午' → each part on its own
  if (text.includes(' · ')) {
    const parts = text.split(' · ').map(L)
    if (parts.some((p, i) => p !== text.split(' · ')[i])) return parts.join(' · ')
  }
  // a checklist after a prefix: '走之前再看看：草帽' → each half on its own
  const ci = text.indexOf('：')
  if (ci > 0 && ci < text.length - 1) {
    const a = L(text.slice(0, ci + 1))
    const b = L(text.slice(ci + 1))
    if (a !== text.slice(0, ci + 1) && b !== text.slice(ci + 1)) return a + ' ' + b
  }
  MISSING.add(text) // window.__lcMissingEn: Chinese still showing in the English game
  return text
}
const MISSING = (globalThis.__lcMissingEn ||= new Set())

export function t(key, ...args) {
  const lang = useGame.getState().lang
  const v = S[lang]?.[key] ?? S.zh[key] ?? key
  return keys(typeof v === 'function' ? v(...args) : v)
}

// story text helper: tr('中文', 'English')
export function tr(zh, en) {
  return useGame.getState().lang === 'en' && en ? en : zh
}

export function useT() {
  useGame((s) => s.lang) // re-render on language change
  return t
}
