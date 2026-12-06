import { chromium } from 'playwright-core'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } })
await p.goto(`http://localhost:4174/?lite&cam=3,52.5,70,1.7`)
await p.waitForFunction(() => window.__lc, null, { timeout: 90000 })
await p.addStyleTag({ content: '.overlay, .hud, .controls { display:none !important }' })
await p.evaluate(() => window.__lc.G().set({ bus: 'here' }))
await p.waitForTimeout(28000)
await p.screenshot({ path: '/tmp/pw/bus-0.png' })
await p.evaluate(() => window.__lc.G().set({ bus: 'leaving' }))
for (const [i, ms] of [[1, 700], [2, 700], [3, 700], [4, 700]]) { await p.waitForTimeout(ms); await p.screenshot({ path: `/tmp/pw/bus-${i}.png` }) }
await b.close()
