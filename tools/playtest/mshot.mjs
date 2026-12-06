// node mshot.mjs <outname> "<query>" [wait]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
const jobs = process.argv.slice(2)
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 640 } })
p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 400)) })
for (const j of jobs) {
  const [name, q] = j.split('::')
  await p.goto(`http://localhost:5173/models.html?bare&${q}`)
  await p.waitForFunction(() => document.querySelector('canvas'), null, { timeout: 90000 })
  await p.waitForTimeout(9000)
  await p.screenshot({ path: `/home/user/shots/${name}.png` })
  console.log('shot', name)
}
await b.close()
