// The ch5 fix-up order (user 12-19: "给修东西这边的逻辑加几个 test"): vim humans.txt → names in →
// Dimitri's count (5-14n) → Asha's line / Dimitri / Yao → written; scroll.js only after that and
// never in the middle of it; git commit only once both files are edited.
// Runs the real game headless, types through the same path as the terminal input box.
//   npx vite build && npx vite preview --port 4174, then
//   CHROME=/path/to/chromium node tools/playtest/fixup.mjs http://localhost:4174/zh/?test
import { chromium } from 'playwright-core'

const url = process.argv[2] || 'http://localhost:4174/zh/?test'
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } : {})
const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
await page.goto(url)
await page.waitForFunction(() => window.__lc, null, { timeout: 60000 })
await page.evaluate(() => { localStorage.clear(); window.__lc.startGame(5) })
await page.waitForFunction(() => window.__lc.G().chapter === 5 && window.__lc.G().phase === 'play', null, { timeout: 60000 })
await page.waitForTimeout(4000)
// stand in for the morning: names found, the plinth read, vim unlocked, logged in to the machine
await page.evaluate(() => {
  const { G } = window.__lc
  for (const n of ['Bea Lindholm', 'Julian Morales', 'Rosa Delgado', 'Anzhi']) G().addName(n, 'test')
  G().set({ lid: true, tab: 'term', popup: null, flags: { ...G().flags, vimReady: true, loggedIn: true } })
  G().termSet({ handler: null, raw: null, secret: false, cwd: '~', prompt: `${G().nick}@prismbook:~$` })
})
// Yao's IRC lines wait for Enter: send each one as it comes up
const sender = setInterval(() => page.evaluate(() => { const { G, emit } = window.__lc; if (G().suggest) emit('sent') }).catch(() => {}), 400)

let pass = 0
let fail = 0
const lines = () => page.evaluate(() => window.__lc.G().term.lines.length)
const type = async (v, wait = 400) => {
  await page.evaluate((v) => { const { G, termLine } = window.__lc; const st = G(); if (st.term.raw) st.term.raw(v); else termLine(v) }, v)
  await page.waitForTimeout(wait)
}
const outSince = (from) => page.evaluate((from) => window.__lc.G().term.lines.slice(from).join('\n'), from)
const waitOut = async (from, re, ms = 30000) => {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) { if (re.test(await outSince(from))) return true; await page.waitForTimeout(300) }
  return false
}
const repo = () => page.evaluate(() => window.__lc.G().repo || {})
const ok = (name, cond, detail = '') => { cond ? pass++ : fail++; console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${cond ? '' : '  ' + detail}`) }

await type('ssh dimitri@10.0.3.1', 800)
await type('cd credits')
let from = await lines()
await type('git commit -m "today"')
ok('commit refused before any edit', !/files? changed|\[main/.test(await outSince(from)) && !(await repo()).committed)

from = await lines()
await type('vim humans.txt', 800)
ok('humans.txt offers to insert the notebook names', await waitOut(from, /插入笔记本里的名字/))
await type('1', 600)
const ins = await outSince(from)
ok('found names go in', /\+.*Bea Lindholm/.test(ins) && /\+.*Julian Morales/.test(ins))
ok('not-staff names stay out (Anzhi)', !/\+.*Anzhi/.test(ins))

// in the middle of humans.txt (the count chat is playing): scroll.js has to wait
from = await lines()
await type('vim scroll.js')
ok('scroll.js waits while humans.txt is open', /还开着|still open/.test(await outSince(from)) && !(await repo()).scroll)

// Dimitri's count, then the three questions, in this order, without the player switching tabs
from = await lines()
ok("Asha's line comes up after the count chat", await waitOut(from, /这一行怎么办/, 40000), await outSince(from))
ok('the editor is back on the terminal tab', (await page.evaluate(() => window.__lc.G().tab)) === 'term')
await type('2', 600) // keep Asha's line
ok('then: add Dimitri back?', await waitOut(from, /要不要把老季加回去/))
await type('1', 600)
ok('then: add Yao?', await waitOut(from, /要不要加上许遥自己/))
await type('1', 800)
const tail = await outSince(from)
ok('Dimitri and Yao rows are written', /\+.*Dimitri Volkov/.test(tail) && /humans\.txt" written/.test(tail))
const r = await repo()
ok('repo: edited, dimitri, self', r.edited && r.dimitri && r.self, JSON.stringify(r))

from = await lines()
await type('git commit -m "today"')
ok('commit still refused before scroll.js', !(await repo()).committed)

from = await lines()
await type('vim scroll.js', 800)
ok('scroll.js opens after humans.txt', await waitOut(from, /what happens after the last name/))
// pick whatever is first (loop); scroll choices are numbered like the others
await type('1', 800)
ok('scroll choice recorded', !!(await repo()).scroll, JSON.stringify(await repo()))

clearInterval(sender)
ok('no page errors', errors.length === 0, errors.join(' | '))
console.log(`\n${pass} passed, ${fail} failed`)
await browser.close()
process.exit(fail ? 1 : 0)
