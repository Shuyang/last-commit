// Scripted playthrough: node play.mjs <url> <chapter> <stepsfile.json>
import { chromium } from 'playwright-core'
import fs from 'fs'
const [url, ch, stepsFile] = process.argv.slice(2)
const steps = JSON.parse(fs.readFileSync(stepsFile, 'utf8'))
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('console', m.type(), m.text().slice(0, 200)) })
await p.goto(url)
await p.waitForFunction(() => window.__lc, null, { timeout: 60000 })
const hooks = (clear) => p.evaluate(([ch, clear]) => {
  if (clear) localStorage.clear()
  const { G, emit } = window.__lc
  window.__log = []
  let lastObj = ''
  setInterval(() => {
    const s = G()
    if (s.phase === 'play' && !s.locked) s.set({ locked: true })
    if (s.messages.length !== (window.__mc ?? s.messages.length)) for (const m of s.messages.slice(window.__mc)) window.__log.push('MSG ' + (m.nick || '*') + ': ' + m.text.slice(0, 50))
    window.__mc = s.messages.length
    if (s.objective !== lastObj) { lastObj = s.objective; window.__log.push('OBJ ' + s.objective) }
    if (s.popup) { window.__log.push('POPUP ' + s.popup.lines.join(' / ').slice(0, 120)); s.set({ popup: null }); emit('popupClosed') }
    if (s.screen === 'ldap' && !window.__ldapBusy) { window.__ldapBusy = true; setTimeout(() => { emit('ldap', window.__ldapN = (window.__ldapN ? 'tester' : 'yao')); window.__ldapBusy = false }, 300) }
    if (window.__auto && s.suggest) emit('sent')
    if (window.__auto && s.choice) { const o = s.choice.options[window.__pick || 0] || s.choice.options[0]; window.__log.push('CHOSE ' + o.text); s.choice.resolve(o.key) }
  }, 150)
  window.__lc.G().set({ fastForward: true })
}, [ch, clear])
await hooks(true)
// start the chapter via the title menu functions
await p.evaluate(async (ch) => {
  window.__start = ch
}, ch)
const run = async (code) => p.evaluate(code)
await p.evaluate((ch) => { window.__lc.startGame(Number(ch)) }, ch)
const t0 = Date.now()
for (const st of steps) {
  const [op, ...a] = st
  if (op === 'wait') await p.waitForTimeout(a[0])
  else if (op === 'untilsave') {
    await p.waitForFunction((n) => (JSON.parse(localStorage.getItem('lastcommit.save')) || {}).section >= n, a[0], { timeout: 300000, polling: 500 })
  }
  else if (op === 'probe') {
    console.log('PROBE', JSON.stringify(await p.evaluate(() => { const s = window.__lc.G(); return { lid: s.lid, signal: s.signal, screen: s.screen, hasPrism: s.hasPrism, prismOn: s.prismOn, where: s.where, frozen: s.frozen, inputLocked: s.inputLocked, suggest: !!s.suggest, choice: !!s.choice, away: s.away, aps: s.aps, battery: s.battery, auto: window.__auto } })))
  }
  else if (op === 'probe2') {
    console.log('PROBE2', await p.evaluate(async () => { const { G, emit } = window.__lc; const a = G().suggest; emit('sent'); await new Promise((r) => setTimeout(r, 500)); return JSON.stringify({ before: a, after: G().suggest, ivl: typeof window.__auto }) }))
  }
  else if (op === 'quit') {
    // quit to the title like a player would (reload), then press Continue
    const before = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('lastcommit.save')); return { chapter: s.chapter, section: s.section, pos: s.pos && s.pos.map((v) => +v.toFixed(1)), obj: s.snap && s.snap.objective } })
    console.log('QUIT  save =', JSON.stringify(before))
    const keep = await p.evaluate(() => ({ auto: window.__auto, pick: window.__pick }))
    await p.reload()
    await p.waitForFunction(() => window.__lc, null, { timeout: 60000 })
    const label = await p.evaluate(() => [...document.querySelectorAll('button')].map((b) => b.textContent).find((t) => t.startsWith('继续')))
    console.log('TITLE button:', label)
    await hooks(false)
    await p.evaluate((k) => { window.__auto = k.auto; window.__pick = k.pick }, keep)
    await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.startsWith('继续')).click())
    await p.waitForTimeout(2500)
    const after = await p.evaluate(() => { const s = window.__lc.G(); const pl = window.__lc.player; return { chapter: s.chapter, obj: s.objective, where: s.where, pos: [+pl.x.toFixed(1), +pl.z.toFixed(1)], fade: +s.fade.toFixed(2), msgs: s.messages.length, checklist: s.checklist.length } })
    console.log('RESUMED', JSON.stringify(after))
  }
  else if (op === 'until') {
    try {
      await p.waitForFunction(([k, v]) => { const s = window.__lc.G(); return String(k === 'msg' ? s.messages.map((m) => m.text).join('\n') : (typeof s[k] === 'object' ? JSON.stringify(s[k]) : s[k])).includes(v) }, a, { timeout: a[2] || 60000, polling: 250 })
    } catch (e) { console.log('TIMEOUT until', a) }
  }
  else await p.evaluate(([op, a]) => {
    const { G, emit, use } = window.__lc
    if (op === 'tp') { G().set({ where: a[0], teleport: { pos: [a[1], a[2]], yaw: a[3] || 0 } }) }
    if (op === 'use') use(a[0])
    if (op === 'lid') { G().set({ lid: a[0] }); emit('lid', a[0]) }
    if (op === 'auto') window.__auto = a[0]
    if (op === 'pick') window.__pick = a[0]
    if (op === 'set') G().set(a[0])
    if (op === 'emit') emit(a[0], a[1])
    if (op === 'term') { const st = G(); (st.term.raw ? st.term.raw(a[0]) : window.__lc.termLine(a[0])) }
    if (op === 'irc') window.__lc.freeLine(a[0])
    if (op === 'key') window.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', code: 'KeyX' }))
  }, [op, a])
  const log = await p.evaluate(() => window.__log.splice(0))
  for (const l of log) console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4), l)
  if (op !== 'wait' && op !== 'until') await p.waitForTimeout(400)
}
const s = await p.evaluate(() => { const s = window.__lc.G(); return { obj: s.objective, ch: s.chapter, where: s.where, msgs: s.messages.slice(-8).map((m) => `${m.nick || '*'}: ${m.text}`), names: s.names.length, flags: s.flags, card: s.card } })
console.log(JSON.stringify(s, null, 1))
if (process.argv[5]) await p.screenshot({ path: process.argv[5] })
await b.close()
