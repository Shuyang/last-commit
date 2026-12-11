// AI-tester driver: keeps one browser on the game and takes one small action per request.
// Testing layer only; it never changes the game. It reads the player's own position from
// window.__lc so a vision model gets the spatial sense a human has, but it never reveals
// where the objective is (no target bearing / distance, no pathfinding).
//
//   node tools/tester/server.mjs --url http://localhost:4173/last-commit/en/ --run /tmp/run1 [--port 7788] [--stuck] [--map]
//   node tools/tester/t.mjs <command> ...      (see README.md)
import http from 'http'
import fs from 'fs'
import path from 'path'
import { createRequire } from 'module'

const require = createRequire(import.meta.url)
let chromium
try { ({ chromium } = require('playwright')) } catch { ({ chromium } = require('playwright-core')) }

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? true : process.argv[i + 1]) }
const URL_ = arg('url', 'http://localhost:4173/last-commit/en/?lite')
const RUN = path.resolve(arg('run', '/tmp/tester-run'))
const PORT = Number(arg('port', 7788))
const STUCK = !!arg('stuck', false) // 4. stuck auto-recovery
const MAP = !!arg('map', false) // 5. tester-only minimap (own position, heading, trail; no target)
const W = Number(arg('w', 960)), H = Number(arg('h', 540))
fs.mkdirSync(path.join(RUN, 'shots'), { recursive: true })
const NOTES = path.join(RUN, 'notes.md')
const LOG = path.join(RUN, 'log.jsonl') // full log, for the analyst; the tester only sees t.mjs output
if (!fs.existsSync(NOTES)) fs.writeFileSync(NOTES, '# Tester notes (yours; stamped with your true position)\n')

// ---------- browser ----------
// Linux cloud box: no GPU, use SwiftShader (~2 fps). Mac/Windows: the real GPU (pass --chrome to use
// an installed Chrome, e.g. "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome").
const linux = process.platform === 'linux'
const exe = arg('chrome', linux && fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined)
const browser = await chromium.launch({
  executablePath: exe || undefined,
  headless: !arg('headed', false),
  args: [...(linux ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-gpu', '--ignore-gpu-blocklist']), '--autoplay-policy=no-user-gesture-required'],
})
browser.on('disconnected', () => { console.log('browser closed'); process.exit(1) })
const page = await browser.newPage({ viewport: { width: W, height: H } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
// Pointer Lock does not exist headless: pretend the canvas is locked when the game asks, so
// mouse-look works from synthetic mousemove events (same path as a real mouse).
await page.addInitScript(() => {
  let el = null
  Object.defineProperty(Document.prototype, 'pointerLockElement', { get: () => el, configurable: true })
  Element.prototype.requestPointerLock = function () { el = this; setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0); return Promise.resolve() }
  Document.prototype.exitPointerLock = function () { if (!el) return; el = null; setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0) }
})
await page.goto(URL_)
await page.waitForFunction(() => window.__lc, null, { timeout: 90000 })

// ---------- state ----------
let step = 0
let pitch = 0 // our own estimate (the game does not expose it)
const trail = [] // [{x,z,where}]
let stuckRun = 0 // consecutive blocked moves near the same spot
let lastFps = 0

const state = () => page.evaluate(() => {
  const { G, player } = window.__lc
  const s = G()
  const t = s.target
  return {
    where: s.where, x: player.x, z: player.z, yaw: player.yaw,
    phase: s.phase, lid: s.lid, popup: !!s.popup, frozen: !!s.frozen, sitting: !!s.sitting, locked: s.locked,
    shot: !!s.shot, card: !!s.card, fade: s.fade, montage: !!s.montage, cinema: !!s.cinema, pick: !!s.pick,
    chapter: s.chapter, clock: s.clock,
    // analyst-only fields (written to log.jsonl, never printed to the tester)
    objective: s.objective, target: t ? { x: t.x, z: t.z } : null,
  }
})
const ROOMS = { rv: [300, 0], lobby: [300, 60], basement: [300, 120], office: [300, 180] }
const compass = (yaw) => { const b = ((-yaw % 360) + 360) % 360; return { b: Math.round(b), name: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(b / 45) % 8] } }
const local = (s) => { const r = ROOMS[s.where]; return r ? { x: s.x - r[0], z: s.z - r[1] } : { x: s.x, z: s.z } }
const fmtPos = (s) => { const l = local(s); const c = compass(s.yaw); return `${s.where === 'outside' ? 'outside' : 'inside ' + s.where} (x ${l.x.toFixed(1)}, z ${l.z.toFixed(1)}) facing ${c.name} ${c.b}°` }
const why = (s) => s.phase !== 'play' ? `screen: ${s.phase}` : s.lid ? 'the Prismbook is open (Esc closes it)' : s.popup ? 'a note/popup is open' : s.pick ? 'a choice is on screen' : s.sitting ? 'you are sitting/lying' : (s.shot || s.montage || s.cinema) ? 'a cutscene is playing' : s.card || s.fade > 0.9 ? 'the screen is black / a card' : s.frozen ? 'the game is holding you in place (story)' : null

async function fps() {
  return page.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 500) requestAnimationFrame(f); else r(Math.round(n * 1000 / (performance.now() - t0))) }; requestAnimationFrame(f) }))
}

// ---------- actions ----------
const KEYMAP = { forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD' }
async function move(dir, meters, runFlag) {
  const s0 = await state()
  const block = why(s0)
  if (block) return { text: `can't walk: ${block}`, moved: 0, frozen: true }
  const maxM = runFlag ? 5 : 3
  const want = Math.max(0.3, Math.min(maxM, Math.abs(meters || 1.5)))
  const clamped = Math.abs(meters || 1.5) > maxM
  const t0 = Date.now()
  if (runFlag) await page.keyboard.down('Shift')
  await page.keyboard.down(KEYMAP[dir])
  let last = s0, lastMoveAt = Date.now(), d = 0
  while (true) {
    await page.waitForTimeout(40)
    const p = await page.evaluate(() => ({ x: window.__lc.player.x, z: window.__lc.player.z, where: window.__lc.G().where }))
    if (p.where !== s0.where) break // went through a door
    d = Math.hypot(p.x - s0.x, p.z - s0.z)
    if (Math.hypot(p.x - last.x, p.z - last.z) > 0.03) { lastMoveAt = Date.now(); last = p }
    if (d >= want - 0.05) break
    if (Date.now() - lastMoveAt > 1600) break // pressed against something
    if (Date.now() - t0 > 15000) break
  }
  await page.keyboard.up(KEYMAP[dir])
  if (runFlag) await page.keyboard.up('Shift')
  await page.waitForTimeout(120)
  const s1 = await state()
  d = s1.where === s0.where ? Math.hypot(s1.x - s0.x, s1.z - s0.z) : d
  const blocked = s1.where === s0.where && d < want * 0.7
  return { text: `${dir} ${want.toFixed(1)} m${clamped ? ' (capped: short steps only)' : ''} -> moved ${d.toFixed(1)} m${blocked ? ', BLOCKED (something in the way)' : ''}`, moved: d, blocked }
}

async function turn(deg) {
  const d = Math.max(-45, Math.min(45, Number(deg) || 0))
  // three's PointerLockControls: 0.002 rad per px of movementX
  const px = (d * Math.PI / 180) / 0.002
  const n = Math.max(1, Math.ceil(Math.abs(px) / 60))
  for (let i = 0; i < n; i++) await page.evaluate((mx) => document.dispatchEvent(new MouseEvent('mousemove', { movementX: mx, movementY: 0 })), px / n)
  return `turn ${d > 0 ? 'right' : 'left'} ${Math.abs(d)}°${Math.abs(Number(deg)) > 45 ? ' (capped at 45°: turn in steps)' : ''}`
}
async function look(deg) {
  const d = Math.max(-30, Math.min(30, Number(deg) || 0))
  const want = Math.max(-60, Math.min(60, pitch + d))
  const px = -((want - pitch) * Math.PI / 180) / 0.002
  pitch = want
  await page.evaluate((my) => document.dispatchEvent(new MouseEvent('mousemove', { movementX: 0, movementY: my })), px)
  return `look ${d >= 0 ? 'up' : 'down'} ${Math.abs(d)}° (now ~${Math.round(pitch)}° from level)`
}

async function key(k, holdMs = 80) {
  await page.keyboard.down(k); await page.waitForTimeout(holdMs); await page.keyboard.up(k)
}

// ---------- one request = one action + screenshot + log ----------
async function act(cmd, args) {
  const before = await state()
  let text = ''
  let extra = {}
  switch (cmd) {
    case 'walk': case 'forward': { const r = await move('forward', Number(args[0]), args.includes('run')); text = r.text; extra = r; break }
    case 'back': { const r = await move('back', Number(args[0]), false); text = r.text; extra = r; break }
    case 'left': case 'strafe-left': { const r = await move('left', Number(args[0]), false); text = 'strafe ' + r.text; extra = r; break }
    case 'right': case 'strafe-right': { const r = await move('right', Number(args[0]), false); text = 'strafe ' + r.text; extra = r; break }
    case 'turn': text = await turn(args[0]); break
    case 'look': text = await look(args[0]); break
    case 'level': { await look(-pitch); text = 'look level'; break }
    case 'e': await key('KeyE', 150); await page.waitForTimeout(600); text = 'press E'; break
    case 'hold-e': { const ms = Math.min(6000, Number(args[0] || 2) * 1000); await key('KeyE', ms); text = `hold E ${ms / 1000}s`; break }
    case 'key': { const k = args[0]; const n = Math.min(10, Number(args[1] || 1)); for (let i = 0; i < n; i++) { await key(k); await page.waitForTimeout(150) } text = `press ${k}${n > 1 ? ' x' + n : ''}`; break }
    case 'type': { await page.keyboard.type(args.join(' '), { delay: 20 }); text = `type "${args.join(' ')}"`; break }
    case 'click': { await page.mouse.click(Number(args[0]), Number(args[1])); await page.waitForTimeout(300); text = `click ${args[0]},${args[1]}`; break }
    case 'wait': { const sec = Math.min(15, Number(args[0] || 2)); await page.waitForTimeout(sec * 1000); text = `wait ${sec}s`; break }
    case 'shot': text = 'look (screenshot only)'; break
    case 'note': {
      const s = before
      fs.appendFileSync(NOTES, `- [step ${step + 1} · ${fmtPos(s)}${s.clock ? ' · ' + s.clock : ''}] ${args.join(' ')}\n`)
      text = 'note saved'
      break
    }
    default: return { error: `unknown command "${cmd}". See tools/tester/README.md` }
  }
  step++
  await page.waitForTimeout(250)
  const s = await state()
  if (s.where === 'outside' || ROOMS[s.where]) {
    const l = trail[trail.length - 1]
    if (!l || l.where !== s.where || Math.hypot(l.x - s.x, l.z - s.z) > 0.8) trail.push({ x: s.x, z: s.z, where: s.where })
  }
  // 4. stuck auto-recovery: three blocked moves without getting 1 m anywhere -> back up and turn
  let recovered = null
  if (STUCK && ['walk', 'forward', 'back', 'left', 'right', 'strafe-left', 'strafe-right'].includes(cmd) && !extra.frozen) {
    stuckRun = extra.blocked ? stuckRun + 1 : 0
    if (stuckRun >= 3) {
      stuckRun = 0
      await move('back', 1.2, false)
      await turn(45)
      await turn(45)
      await page.waitForTimeout(200)
      const r = await state()
      recovered = `AUTO-RECOVERY: blocked 3 times in a row; backed up and turned 90° right. Now ${fmtPos(r)}`
      fs.appendFileSync(NOTES, `- [step ${step} · ${fmtPos(before)}${before.clock ? ' · ' + before.clock : ''}] (auto) stuck here 3 moves in a row — wall/obstacle; backed off\n`)
    }
  }
  const s2 = recovered ? await state() : s
  const shot = path.join(RUN, 'shots', String(step).padStart(4, '0') + '.png')
  await page.screenshot({ path: shot })
  let mapFile = null
  if (MAP) { mapFile = path.join(RUN, 'shots', String(step).padStart(4, '0') + '-map.png'); await drawMap(s2, mapFile) }
  if (step % 25 === 1) lastFps = await fps()
  const t = new Date()
  const rec = { step, t: t.toISOString(), cmd, args, result: text, recovered, ...pick(s2, ['where', 'x', 'z', 'yaw', 'chapter', 'clock', 'objective', 'target', 'lid', 'popup', 'frozen', 'phase']), blocked: !!extra.blocked, moved: extra.moved ?? null, shot, fps: lastFps, errors: errors.splice(0) }
  fs.appendFileSync(LOG, JSON.stringify(rec) + '\n')
  const notes = fs.readFileSync(NOTES, 'utf8').trimEnd().split('\n')
  const shown = notes.length > 80 ? [notes[0], `(… ${notes.length - 80} older lines in notes.md …)`, ...notes.slice(-79)] : notes
  const out = [
    `step ${step} · ${t.toISOString().slice(11, 19)} · ${text}`,
    recovered,
    `you: ${fmtPos(s2)}${why(s2) ? ' · ' + why(s2) : ''}   [N = -z, E = +x]`,
    `screenshot: ${shot}${mapFile ? '\nminimap: ' + mapFile : ''}`,
    lastFps && lastFps < 15 ? `(slow renderer: ${lastFps} fps)` : null,
    '--- your notes ---',
    ...shown,
  ].filter(Boolean).join('\n')
  return { out }
}
const pick = (o, ks) => Object.fromEntries(ks.map((k) => [k, typeof o[k] === 'number' ? +o[k].toFixed(2) : o[k]]))

// ---------- 5. minimap drawn in the page (separate canvas, screenshot of that element only) ----------
let mapPage = null
async function drawMap(s, file) {
  if (!mapPage) {
    mapPage = await browser.newPage({ viewport: { width: 420, height: 420 } })
    await mapPage.setContent('<body style="margin:0;background:#111"><canvas id=c width=420 height=420></canvas></body>')
  }
  const fp = await footprints()
  await mapPage.evaluate(([s, trail, fp]) => {
    const c = document.getElementById('c'); const g = c.getContext('2d')
    const out = s.where === 'outside'
    const room = fp.rooms[s.where]
    const span = out ? 70 : Math.max(room?.w || 10, room?.d || 10) + 4 // metres across
    const cx = out ? s.x : room.x, cz = out ? s.z : room.z
    const k = 420 / span
    const P = (x, z) => [210 + (x - cx) * k, 210 + (z - cz) * k]
    g.fillStyle = '#1b1d1a'; g.fillRect(0, 0, 420, 420)
    g.strokeStyle = '#2a2d28'; g.lineWidth = 1
    for (let i = -200; i <= 200; i += 10) { let [a, b] = P(i, -200); let [, d] = P(i, 200); g.beginPath(); g.moveTo(a, b); g.lineTo(a, d); g.stroke(); [a, b] = P(-200, i); const [e] = P(200, i); g.beginPath(); g.moveTo(a, b); g.lineTo(e, b); g.stroke() }
    if (out) {
      g.fillStyle = '#6b5a48'
      for (const b of fp.blocks) { const [x0, z0] = P(b.minX, b.minZ); const [x1, z1] = P(b.maxX, b.maxZ); g.fillRect(x0, z0, x1 - x0, z1 - z0) }
    } else if (room) {
      g.strokeStyle = '#a99'; g.lineWidth = 2; const [x0, z0] = P(room.x - room.w / 2, room.z - room.d / 2); g.strokeRect(x0, z0, room.w * k, room.d * k)
      g.fillStyle = '#6b5a48'
      for (const b of fp.roomCol[s.where] || []) { const [a0, b0] = P(b.minX, b.minZ); const [a1, b1] = P(b.maxX, b.maxZ); g.fillRect(a0, b0, a1 - a0, b1 - b0) }
    }
    g.strokeStyle = '#e9a23b'; g.lineWidth = 2; g.beginPath()
    let first = true
    for (const t of trail) { if (t.where !== s.where) { first = true; continue } const [x, z] = P(t.x, t.z); if (first) g.moveTo(x, z); else g.lineTo(x, z); first = false }
    g.stroke()
    const [px, pz] = P(s.x, s.z); const a = s.yaw * Math.PI / 180
    const fx = -Math.sin(a), fz = -Math.cos(a)
    g.fillStyle = '#5fd0c0'; g.beginPath(); g.moveTo(px + fx * 12, pz + fz * 12); g.lineTo(px - fz * 6 - fx * 5, pz + fx * 6 - fz * 5); g.lineTo(px + fz * 6 - fx * 5, pz - fx * 6 - fz * 5); g.closePath(); g.fill()
    g.fillStyle = '#ddd'; g.font = '14px sans-serif'; g.fillText('N ↑   ' + (out ? 'outside, 70 m across, grid 10 m' : 'inside ' + s.where), 8, 18)
  }, [s, trail, fp])
  await mapPage.screenshot({ path: file })
}
let fpCache = null
async function footprints() {
  if (fpCache) return fpCache
  // building + tree colliders as the player meets them (layout.js / vegetation.js); built once
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..')
  const { buildColliders, ROOMS: R } = await import(path.join(root, 'src/world/layout.js'))
  let trees = []
  try { trees = (await import(path.join(root, 'src/world/vegetation.js'))).TREES } catch {}
  const blocks = buildColliders(trees || [])
  fpCache = { blocks, rooms: R, roomCol: {} }
  return fpCache
}


let queue = Promise.resolve()
const server = http.createServer(async (req, res) => {
  let body = ''
  req.on('data', (c) => (body += c))
  req.on('end', async () => {
    try {
      const { cmd, args = [] } = JSON.parse(body || '{}')
      const r = await (queue = queue.then(() => act(cmd, args), () => act(cmd, args)))
      res.end(JSON.stringify(r))
    } catch (e) {
      res.end(JSON.stringify({ error: String(e && e.stack || e) }))
    }
  })
})
server.listen(PORT, '127.0.0.1', () => console.log(`tester driver on :${PORT}, run dir ${RUN}, stuck=${STUCK} map=${MAP}`))
