// Freeze the wind at two opposite phases and photograph one flower close up.
import { chromium } from 'playwright-core'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 640, height: 480 } })
p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
await p.goto('http://localhost:4173/?lite&cam=0,60,0')
await p.waitForFunction(() => window.__flowers, null, { timeout: 90000 })
// pick a flower in open grass near the start, away from paths
const f = await p.evaluate(() => window.__flowers.filter((f) => !f.path && Math.hypot(f.x, f.z - 45) < 12).sort((a, b) => b.s - a.s)[0])
console.log('flower', f)
const h = 0.45 + f.s * 0.25
const wp = (t) => Math.sin(t * 1.6 + f.x * 0.3 + f.z * 0.2) * 0.6 + Math.sin(t * 3.7 + f.x * 1.3) * 0.2
let best = [0, 0], lo = [0, 0]
for (let t = 0; t < 20; t += 0.01) { const w = wp(t); if (w > best[1]) best = [t, w]; if (w < lo[1]) lo = [t, w] }
console.log('phases', best, lo)
// camera 0.9 m away side-on (looking along -z so x-sway is visible), at head height
await p.goto(`http://localhost:4173/?lite&cam=${f.x},${f.z + 0.9},0,${h}`)
await p.waitForFunction(() => window.__flowers, null, { timeout: 90000 })
await p.addStyleTag({ content: '.overlay, .hud, .controls { display:none !important }' })
console.log(await p.evaluate(() => { const c = document.querySelector('canvas'); return [c.width, c.height] }))
for (const [name, t] of [['a', best[0]], ['b', lo[0]]]) {
  await p.evaluate((t) => (window.__windAt = t), t)
  await p.waitForTimeout(25000)
  await p.screenshot({ path: `/tmp/pw/sway-${name}.png` })
}
await b.close()
