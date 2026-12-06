import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 400, height: 300 } })
p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
p.on('console', (m) => { if (m.type() === 'error' || m.type()==='warning') console.log('console', m.text().slice(0, 300)) })
await p.goto('http://localhost:5173/?lite')
await p.waitForFunction(() => window.__treeStats, null, { timeout: 90000 })
const s = await p.evaluate(() => window.__treeStats)
let tot = 0; for (const [k, n, t] of s) { tot += n * t; console.log(k, n, t) }
console.log('draw calls', s.length, 'total tris', tot)
await b.close()
