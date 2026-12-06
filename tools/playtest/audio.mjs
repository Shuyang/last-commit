// Record what the game's WebAudio actually outputs, for each sound, into WAV files.
import { chromium } from 'playwright-core'
import fs from 'fs'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
const p = await b.newPage({ viewport: { width: 400, height: 300 } })
p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 200)) })
await p.addInitScript(() => {
  // tap everything that reaches the speakers
  const orig = AudioNode.prototype.connect
  window.__rec = []
  AudioNode.prototype.connect = function (dest, ...a) {
    if (dest instanceof AudioDestinationNode) {
      const ctx = dest.context
      if (!ctx.__tap) {
        const sp = ctx.createScriptProcessor(4096, 1, 1)
        sp.onaudioprocess = (e) => { if (window.__recording) window.__rec.push(Float32Array.from(e.inputBuffer.getChannelData(0))) }
        orig.call(sp, dest)
        ctx.__tap = sp
      }
      orig.call(this, ctx.__tap)
    }
    return orig.call(this, dest, ...a)
  }
})
await p.goto('http://localhost:4173/?test')
await p.waitForFunction(() => window.__audio && window.__lc, null, { timeout: 60000 })
await p.mouse.click(5, 5)
await p.evaluate(() => { window.__audio.initAudio(); localStorage.removeItem('lastcommit.mute') })
await p.waitForTimeout(500)
const SOLO = process.argv[2] === 'solo'
if (SOLO) await p.evaluate(() => (window.__audioSolo = true))
const clip = async (name, fn, ms, arg) => {
  await p.evaluate(() => { window.__rec = []; window.__recording = true })
  await p.evaluate(fn, arg)
  await p.waitForTimeout(ms)
  const data = await p.evaluate(() => { window.__recording = false; const n = window.__rec.reduce((a, c) => a + c.length, 0); const out = new Float32Array(n); let o = 0; for (const c of window.__rec) { out.set(c, o); o += c.length } return { sr: window.__audio && 48000, d: Array.from(out) } })
  fs.writeFileSync(`/tmp/pw/snd-${SOLO ? 'solo-' : ''}${name}.json`, JSON.stringify(data.d))
  const peak = data.d.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
  console.log(name, 'samples', data.d.length, 'peak', peak.toFixed(3))
}
// phase must be 'play' for steps not to matter; one-shots don't check phase
await clip('walk-grass', () => { const a = window.__audio; let i = 0; const t = setInterval(() => { a.step(30, 40, 'outside', false); if (++i > 5) clearInterval(t) }, 350) }, 2600)
await clip('run-grass', () => { const a = window.__audio; let i = 0; const t = setInterval(() => { a.step(30, 40, 'outside', true); if (++i > 8) clearInterval(t) }, 240) }, 2600)
await clip('walk-path', () => { const a = window.__audio; let i = 0; const t = setInterval(() => { a.step(0, 30, 'outside', false); if (++i > 5) clearInterval(t) }, 350) }, 2600)
await clip('run-path', () => { const a = window.__audio; let i = 0; const t = setInterval(() => { a.step(0, 30, 'outside', true); if (++i > 8) clearInterval(t) }, 240) }, 2600)
for (const k of ['rv', 'glass', 'metal']) await clip('door-' + k, (k) => window.__audio.sfx('door', k), 2000, k)
await clip('locked', () => window.__audio.sfx('locked'), 1200)
await clip('ladder', () => window.__audio.sfx('ladder'), 1400)
await clip('birds', () => { const a = window.__audio; ['chirps', 'whistle', 'trill', 'dove', 'crow'].forEach((k, i) => setTimeout(() => a.bird(1, 'morning', k), i * 2200)) }, 11500)
// the real ambient loop: morning, outside, playing — do birds turn up on their own?
await p.evaluate(() => { const { G } = window.__lc; G().set({ phase: 'play', time: 'morning', where: 'outside', fade: 0, smoke: 0, ending: null }) })
await clip('ambient-morning', () => {}, 20000)
await b.close()
