// Regression check: the RV must have Wi-Fi in every chapter, smoke included (user 12-11; the
// "no signal in the RV after the ch3 smoke" bug came back three times). Also checks that logging in
// over ssh in the middle of the ch4 4-1 chat never leaves the game waiting (user 12-11 "输完密码等了好久").
//
//   npx vite build --base=/ && (cd dist && python3 -m http.server 5180 &)
//   CHROME=/opt/pw-browsers/chromium node tools/playtest/rvsignal.mjs http://localhost:5180/zh/?test
//
// 1. static: no chapter may set the RV's AP (layout RV_AP) to yellow/off, and the RV gets >= 1 bar from
//    it alone, so turning every other AP yellow or off can't take the RV's signal away
// 2. every chapter start: stand in the RV, signal > 0
// 3. ch3 new play: run the real 3-3a smoke montage (from a section-2 save) to 7/24 in the RV: signal > 0
//    and the "no signal here" fallback objective never shows
// 4. ch3 Continue from a save made before the fix (RV AP yellow in the snapshot): signal > 0
// 5. ch4: lid closed after a wrong password, reopen on the terminal, type the right one: the chapter
//    moves on within 20 s
import { chromium } from 'playwright-core'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const url = process.argv[2] || 'http://localhost:5180/zh/?test'
let fails = 0
const ok = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) fails++ }

// ---- 1. static ----------------------------------------------------------------
const layout = fs.readFileSync(path.join(ROOT, 'src/world/layout.js'), 'utf8')
const rvAp = layout.match(/export const RV_AP = '(\w+)'/)?.[1]
ok(!!rvAp, `layout.js exports RV_AP (${rvAp})`)
const apLine = layout.match(new RegExp(`\\{ id: '${rvAp}', x: (-?[\\d.]+), z: (-?[\\d.]+), range: ([\\d.]+) \\}`))
const rv = layout.match(/rv: \{[^}]*outside: \[(-?[\d.]+), (-?[\d.]+)\]/)
if (apLine && rv) {
  const [ax, az, range] = apLine.slice(1).map(Number)
  const d = Math.hypot(rv[1] - ax, rv[2] - az)
  const bars = d > range ? 0 : Math.min(4, Math.ceil(4 * (1 - d / range) + 0.4))
  ok(bars >= 1, `RV gets ${bars} bar(s) from '${rvAp}' alone (${d.toFixed(1)} m of ${range} m)`)
} else ok(false, 'could not read the RV AP or the RV position from layout.js')
for (const f of fs.readdirSync(path.join(ROOT, 'src/game/chapters'))) {
  const src = fs.readFileSync(path.join(ROOT, 'src/game/chapters', f), 'utf8')
  const bad = [
    ...src.matchAll(new RegExp(`\\b${rvAp}: '(yellow|off)'`, 'g')),
    ...src.matchAll(new RegExp(`setAp\\('${rvAp}', '(yellow|off)'`, 'g')),
    ...src.matchAll(new RegExp(`yellow\\(\\[[^\\]]*'${rvAp}'`, 'g')),
  ]
  ok(!bad.length, `${f}: never turns '${rvAp}' yellow/off${bad.length ? ' — ' + bad.map((m) => m[0]).join(', ') : ''}`)
}

// ---- browser ------------------------------------------------------------------
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 640, height: 360 } })
p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
const ev = (f, a) => p.evaluate(f, a)
const boot = async () => {
  await p.waitForFunction(() => window.__lc, null, { timeout: 60000 })
  // close popups, send Yao's lines and take the first option, like an impatient player
  await ev(() => setInterval(() => {
    const { G, emit } = window.__lc
    const s = G()
    if (s.popup) { s.set({ popup: null }); emit('popupClosed') }
    if (window.__auto && s.suggest) emit('sent')
    if (window.__auto && s.choice) s.choice.resolve(s.choice.options[0].key)
    if (s.objective !== window.__lastObj) (window.__objs = window.__objs || []).push((window.__lastObj = s.objective))
  }, 150))
}
const rvSignal = () => ev(async () => {
  const { G } = window.__lc
  G().set({ where: 'rv' })
  await new Promise((r) => setTimeout(r, 400))
  return G().signal
})
const fresh = async (ch) => {
  await p.goto(url)
  await boot()
  await ev((ch) => { localStorage.clear(); window.__lc.startGame(ch) }, ch)
  await p.waitForTimeout(3000)
}
const cont = async () => {
  await p.reload()
  await boot()
  await ev(() => [...document.querySelectorAll('button')].find((x) => /^(继续|Continue)/.test(x.textContent)).click())
}

// 2. chapter starts
for (const ch of [1, 2, 3, 4, 5]) {
  await fresh(ch)
  ok((await rvSignal()) > 0, `ch${ch} start: signal in the RV`)
}

// 3. ch3 through the real smoke montage
await fresh(3)
await ev(() => {
  const s = window.__lc.G()
  const snap = {}
  for (const [k, v] of Object.entries(s)) if (typeof v !== 'function' && !['teleport', 'popup', 'card', 'choice', 'suggest', 'freeInput', 'toast', 'shot', 'target', 'loading'].includes(k)) snap[k] = v
  const save = { v: 3, chapter: 3, section: 2, nick: s.nick, firstNick: s.firstNick, names: s.names, flags: s.flags, notes: s.notes, snap: JSON.parse(JSON.stringify(snap)), pos: [300.5, 0.6, 90] }
  localStorage.setItem('lastcommit.save', JSON.stringify(save))
})
await cont()
await ev(() => { window.__auto = true; window.__lc.G().set({ fastForward: true }) })
try {
  await p.waitForFunction(() => { const s = window.__lc.G(); return s.date === '2046-07-24' && s.fade < 0.2 }, null, { timeout: 240000, polling: 300 })
  await p.waitForTimeout(6000) // past the ash caption, into the 3-4 wait loop
  const r = await ev(() => { const s = window.__lc.G(); return { where: s.where, signal: s.signal, lot: s.aps.lot, smoke: s.smoke, objs: window.__objs } })
  ok(r.where === 'rv' && r.signal > 0, `ch3 7/24 after the smoke montage: in the RV with ${r.signal} bar(s) (lot ${r.lot}, smoke ${r.smoke})`)
  ok(!r.objs.some((o) => /没信号|no signal/i.test(o)), 'ch3 7/24: the "no signal here" fallback never showed')
} catch { ok(false, 'ch3 montage never reached 7/24') }

// 4. ch3 Continue from an old save (RV AP yellow in the snapshot)
await ev(() => {
  const save = JSON.parse(localStorage.getItem('lastcommit.save'))
  save.section = 3
  save.snap.aps = { ...save.snap.aps, lot: 'yellow', south: 'yellow', north: 'yellow', b22: 'yellow' }
  save.snap.smoke = 4
  localStorage.setItem('lastcommit.save', JSON.stringify(save))
})
await cont()
await p.waitForTimeout(3000)
ok((await rvSignal()) > 0, 'ch3 Continue from a pre-fix 7/24 save: signal in the RV')

// 5. ch4: right password typed while the 4-1 chat waits on the terminal tab
await fresh(4)
const until = (re, ms) => p.waitForFunction((re) => new RegExp(re).test(window.__lc.G().objective), re, { timeout: ms, polling: 200 })
const term = (t) => ev((t) => { const { G, emit } = window.__lc; G().set({ lid: true, tab: 'term' }); emit('lid', true); const st = G(); st.term.raw ? st.term.raw(t) : window.__lc.termLine(t) }, t)
try {
  await until('看看那台机器|Look at that machine', 30000)
  await ev(() => window.__lc.use('tower'))
  await until('ssh', 20000)
  await term('ssh dimitri@10.0.3.1')
  await p.waitForTimeout(800)
  await term('pine')
  await p.waitForTimeout(800)
  await ev(() => { const { G, emit } = window.__lc; G().set({ lid: false }); emit('lid', false) })
  await p.waitForTimeout(14000)
  await term('crape myrtle')
  const t0 = Date.now()
  await until('humans', 20000)
  ok(true, `ch4: right password mid-chat, story moved on after ${((Date.now() - t0) / 1000).toFixed(1)} s`)
} catch { ok(false, `ch4: stuck after the right password (objective "${await ev(() => window.__lc.G().objective)}", cue ${await ev(() => window.__lc.G().lidCue)})`) }

await b.close()
console.log(fails ? `\n${fails} check(s) failed` : '\nall RV-signal / login checks passed')
process.exit(fails ? 1 : 0)
