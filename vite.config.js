import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

// One URL per language (user 12-07: share the English or the Chinese version with different people):
// /last-commit/en/ and /last-commit/zh/ are copies of the same page; the page reads its language
// from the path (src/game/store.js). Asset paths are absolute (base), so the copies just work.
// Search / share text per language (user 12-20: Google saw an empty page and ranked game portals above it)
const SITE = 'https://shuyangl.com/last-commit/'
const fmtEn = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
const fmtZh = (d) => { const [y, mo, da] = d.split('-').map(Number); return `${y} 年 ${mo} 月 ${da} 日` }
const SEO = {
  en: {
    title: 'Last Commit: a story game about an abandoned tech campus in 2046',
    desc: 'A free first-person story game in the browser. In 2046, when AI does all the work, volunteer ranger Yao Xu spends a summer at an abandoned tech campus, chatting over IRC with Dimitri, the last engineer to leave, and finishes the small thing he never shipped. Five chapters, about 80 minutes.',
    intro: [
      'Twenty years from now, AI does all productive work, and Earth has become a human reserve. Former workplaces are preserved as historic sites.',
      'In the summer of 2046, volunteer ranger Yao Xu arrives at the Logoog Bayside Campus Historic Site in Mountain Park, CA, and spends the summer chatting over IRC, on a 2013 Prismbook laptop, with Dimitri Volkov, a former Logoog engineer who was the last person to leave. By the end of the summer Yao finishes the small thing Dimitri left unfinished eleven years ago.',
      'Five chapters, about 80 minutes. First-person exploration, IRC chat, a real terminal. Free, in English and Chinese. Desktop keyboard and mouse recommended.',
    ],
    noscript: 'Last Commit is a 3D browser game and needs JavaScript and WebGL.',
    alt_img: 'The T-rex skeleton and the red sky bridge at the abandoned Logoog campus at dusk',
    dates: (p, b) => `Released <time datetime="${p}">${fmtEn(p)}</time> · Last updated <time datetime="${b}">${fmtEn(b)}</time>`,
    locale: 'en_US', alt: 'zh_CN', inLang: 'en',
  },
  zh: {
    title: 'Last Commit：2046 年，一座废弃科技园区里的故事游戏',
    desc: '免费的浏览器第一人称故事游戏。2046 年，AI 包揽了所有工作。志愿巡护员许遥在一座废弃的科技公司园区过了一个夏天，用 IRC 和最后一个离开的工程师老季聊天，替他做完那件没做完的小事。五章，约 80 分钟。',
    intro: [
      '二十年后，AI 包揽了所有生产工作，地球成了人类保护区，从前的公司园区被当作历史遗址保留下来。',
      '2046 年夏天，志愿巡护员许遥来到加州 Mountain Park 的 Logoog Bayside Campus 历史遗址。整个夏天，许遥用一台 2013 年的 Prismbook 在 IRC 上和老季（Dimitri Volkov）聊天。老季是 Logoog 的前工程师，也是最后一个离开园区的人。夏天结束时，许遥替他做完了那件十一年前没做完的小事。',
      '五章，约 80 分钟。第一人称探索、IRC 聊天、真正能用的终端。免费，中文和英文。建议用电脑的键盘和鼠标玩。',
    ],
    noscript: 'Last Commit 是一个 3D 浏览器游戏，需要开启 JavaScript 和 WebGL。',
    alt_img: '黄昏时废弃的 Logoog 园区：霸王龙骨架和红色天桥',
    dates: (p, b) => `发布于 <time datetime="${p}">${fmtZh(p)}</time> · 最后更新：<time datetime="${b}">${fmtZh(b)}</time>`,
    locale: 'zh_CN', alt: 'en_US', inLang: 'zh-CN',
  },
}
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// user 12-20: Google showed no thumbnail and no date. Google picks the thumbnail from WebPage.primaryImageOfPage,
// the main entity's image and og:image, and prefers a scene without text (og.jpg has the title menu on it), so
// cover-*.jpg are a clean in-game still (dino + red bridge at dusk) in 16:9, 4:3 and 1:1. Dates: published = first
// public build (12-07), modified = this build; both in JSON-LD, meta tags, the page's <time> and the sitemap.
const PUBLISHED = '2026-12-07'
const BUILT = new Date().toISOString().slice(0, 10)
const COVER = SITE + 'cover-16x9.jpg'
const COVERS = ['cover-16x9.jpg', 'cover-4x3.jpg', 'cover-1x1.jpg'].map((f) => SITE + f)
function seoHead(l) {
  const m = SEO[l], url = SITE + l + '/'
  const img = { '@type': 'ImageObject', url: COVER, contentUrl: COVER, width: 1920, height: 1080 }
  const game = {
    '@type': 'VideoGame', '@id': url + '#game', name: 'Last Commit', url, description: m.desc,
    image: COVERS, inLanguage: ['en', 'zh-CN'], genre: ['Adventure', 'Narrative', 'Walking simulator'],
    gamePlatform: 'Web browser', applicationCategory: 'Game', operatingSystem: 'Any (WebGL browser)',
    playMode: 'SinglePlayer', isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
    datePublished: PUBLISHED, dateModified: BUILT,
  }
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': url, url, name: m.title, description: m.desc, inLanguage: m.inLang,
        primaryImageOfPage: img, image: COVERS, thumbnailUrl: COVER,
        datePublished: PUBLISHED, dateModified: BUILT, mainEntity: { '@id': url + '#game' } },
      game,
    ],
  }
  return [
    `<meta name="description" content="${esc(m.desc)}" />`,
    `<meta name="robots" content="max-image-preview:large" />`,
    `<meta name="thumbnail" content="${COVER}" />`,
    `<meta property="article:published_time" content="${PUBLISHED}" />`,
    `<meta property="article:modified_time" content="${BUILT}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<link rel="alternate" hreflang="en" href="${SITE}en/" />`,
    `<link rel="alternate" hreflang="zh" href="${SITE}zh/" />`,
    `<link rel="alternate" hreflang="x-default" href="${SITE}en/" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Last Commit" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.desc)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${COVER}" />`,
    `<meta property="og:image:width" content="1920" />`,
    `<meta property="og:image:height" content="1080" />`,
    `<meta property="og:image:alt" content="${esc(m.alt_img)}" />`,
    `<meta property="og:updated_time" content="${BUILT}" />`,
    `<meta property="og:locale" content="${m.locale}" />`,
    `<meta property="og:locale:alternate" content="${m.alt}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(m.title)}" />`,
    `<meta name="twitter:description" content="${esc(m.desc)}" />`,
    `<meta name="twitter:image" content="${COVER}" />`,
    `<script type="application/ld+json">${JSON.stringify(ld)}</script>`,
  ].join('\n    ')
}
function seoPage(html, l) {
  const m = SEO[l]
  return html
    .replace(/<html lang="[^"]*">/, `<html lang="${m.inLang}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(m.title)}</title>`)
    .replace(/<!--SEO:[^>]*-->/, seoHead(l))
    // user 12-20: not on the loading screen; kept in the page, visually hidden (sr-only), for crawlers and screen readers
    .replace(/<!--INTRO:[^>]*-->\n?\s*/, '')
    .replace('<!--NOSCRIPT-->', `<div id="about" style="position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0"><h1>${esc(m.title)}</h1><img src="${COVER}" loading="lazy" fetchpriority="low" width="1920" height="1080" alt="${esc(m.alt_img)}" /><p>${m.dates(PUBLISHED, BUILT)}</p>${m.intro.map((t) => `<p>${esc(t)}</p>`).join('')}</div>\n    <noscript><p style="color:#e9dcc0;font:14px system-ui;padding:24px;position:relative;z-index:101">${esc(m.noscript)}</p></noscript>`)
}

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
        fs.writeFileSync(path.join(outDir, l, 'index.html'), seoPage(html, l))
      }
      // the bare /last-commit/ page picks its language at run time: English meta, canonical on /en/
      fs.writeFileSync(path.join(outDir, 'index.html'), seoPage(html, 'en'))
      // own sitemap (listed in shuyangl.com/robots.txt): lastmod = this build, plus the cover images
      const alts = ['en', 'zh'].map((a) => `<xhtml:link rel="alternate" hreflang="${a}" href="${SITE}${a}/"/>`).join('')
      const urls = ['en', 'zh'].map((l) => `  <url><loc>${SITE}${l}/</loc><lastmod>${BUILT}</lastmod>${alts}${COVERS.map((c) => `<image:image><image:loc>${c}</image:loc></image:image>`).join('')}</url>`)
      fs.writeFileSync(path.join(outDir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`)
    },
  }
}

export default defineConfig({
  base: '/last-commit/',
  // the title screen's corner "Updated <date>" (user 12-20) = the dateModified above
  define: { __BUILD_DATE__: JSON.stringify(BUILT) },
  plugins: [react(), langPages()],
})
