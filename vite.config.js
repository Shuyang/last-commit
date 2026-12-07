import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

// One URL per language (user 12-07: share the English or the Chinese version with different people):
// /last-commit/en/ and /last-commit/zh/ are copies of the same page; the page reads its language
// from the path (src/game/store.js). Asset paths are absolute (base), so the copies just work.
function langPages() {
  let outDir = 'dist'
  return {
    name: 'lang-pages',
    apply: 'build',
    configResolved(c) { outDir = path.resolve(c.root, c.build.outDir) },
    closeBundle() {
      const html = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8')
      for (const l of ['en', 'zh']) {
        fs.mkdirSync(path.join(outDir, l), { recursive: true })
        fs.writeFileSync(path.join(outDir, l, 'index.html'), l === 'en' ? html.replace('<html lang="zh-CN">', '<html lang="en">') : html)
      }
    },
  }
}

export default defineConfig({
  base: '/last-commit/',
  plugins: [react(), langPages()],
})
