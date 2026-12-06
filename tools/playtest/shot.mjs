// node shot.mjs <outprefix> <query-extra> name=cam ...
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
const [prefix, extra, ...cams] = process.argv.slice(2)
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 600 } })
p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)) })
const wait = extra.includes('lite') ? 25000 : 60000
for (const c of cams) {
  const [name, cam] = c.split('=')
  await p.goto(`http://localhost:5173/?${extra}&cam=${cam}`)
  await p.waitForFunction(() => document.querySelector('canvas'), null, { timeout: 90000 })
  await p.addStyleTag({ content: '.overlay, .hud, .controls, .status, .objective, .hint, .crosshair { display:none !important }' })
  await p.waitForTimeout(wait)
  await p.screenshot({ path: `/home/user/shots/${prefix}-${name}.png` })
  console.log('shot', name)
}
await b.close()
