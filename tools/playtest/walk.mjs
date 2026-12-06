import { chromium } from 'playwright-core'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 800, height: 500 } })
p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
await p.goto('http://localhost:4173/?test')
await p.waitForFunction(() => window.__lc, null, { timeout: 60000 })
await p.mouse.click(10, 10)
await p.evaluate(() => { const { G, emit } = window.__lc; setInterval(() => { const s = G(); if (s.phase === 'play' && !s.locked) s.set({ locked: true }); if (s.popup) { s.set({ popup: null }); emit('popupClosed') } }, 100); window.__lc.startGame(1) })
await p.waitForTimeout(6000)
await p.evaluate(() => { window.__lc.G().set({ inputLocked: null, frozen: false, sitting: false, shot: null, lid: false }) })
const pos = () => p.evaluate(() => { const { player, G } = window.__lc; return { x: +player.x.toFixed(2), z: +player.z.toFixed(2), where: G().where } })
async function walkTest(label) {
  await p.waitForTimeout(1200)
  const res = []
  for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD']) {
    const a = await pos()
    await p.keyboard.down(k); await p.waitForTimeout(700); await p.keyboard.up(k)
    const c = await pos()
    res.push(k[3] + ':' + Math.hypot(c.x - a.x, c.z - a.z).toFixed(2))
  }
  const fin = await pos()
  const moved = res.filter((r) => +r.split(':')[1] > 0.2).length
  console.log((moved >= 2 ? 'OK  ' : 'FAIL'), label, JSON.stringify(fin), res.join(' '))
}
const use = (id) => p.evaluate((id) => window.__lc.use(id), id)
const tp = (where, x, z) => p.evaluate(([where, x, z]) => window.__lc.G().set({ where, floorY: 0, teleport: { pos: [x, z], yaw: 0 } }), [where, x, z])
const mode = process.argv[2] || 'fixed'
// 1. roof: up then down
await tp('outside', -44.8, 19.0); await p.waitForTimeout(500)
await use('ladder'); await walkTest('on roof')
await tp('roof', -44.8, 22.3); await p.waitForTimeout(300)
await use('ladderdown'); await walkTest('after ladder down')
// 2. RV in / out
await tp('outside', -43, 26); await p.waitForTimeout(300)
await use('rvdoor'); await walkTest('inside RV')
const rvexit = await p.evaluate(() => 1); 
await p.evaluate(async () => { const { G } = window.__lc; const r = 300; })
await use('rvexit'); await walkTest('after leaving RV')
// 3. raw old bad spots (what the old build did), to prove unstick works
await tp('outside', -43.2, 26.6); await walkTest('old RV exit spot')
await tp('outside', -44.8, 20.8); await walkTest('old ladder spot')
await tp('outside', -45, 26); await walkTest('dead centre of RV')
await b.close()
