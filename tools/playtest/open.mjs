// Opening shots: road + leaving shuttle, the booth with note and graffiti.
import { chromium } from 'playwright-core'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } })
p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
const shot = async (cam, name, setup) => {
  await p.goto(`http://localhost:4174/?lite&cam=${cam}`)
  await p.waitForFunction(() => window.__lc, null, { timeout: 90000 })
  await p.addStyleTag({ content: '.overlay, .hud, .controls { display:none !important }' })
  if (setup) await p.evaluate(setup)
  await p.waitForTimeout(30000)
  await p.screenshot({ path: `/tmp/pw/open-${name}.png` })
  console.log('shot', name)
}
// 1. standing at the drop-off, looking west along the road where the shuttle leaves
await shot('2,53,75,1.7', 'road', () => { window.__lc.G().set({ bus: 'leaving' }) })
// 2. the booth from the shuttle stop
await shot('1.0,54.2,-30,1.7', 'booth')
// 3. close-up of the ledge and note
await shot('1.9,51.4,-60,1.6', 'note')
// 4. high view of the road and gate
await shot('0,75,0,14', 'high')
await b.close()
