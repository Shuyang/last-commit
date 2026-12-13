// Full-screen pictures ("CGs") the story opens in a popup: popup({ style: 'photo', cg: key }).
// `art` names a posterTextures drawing (the visuals thread's feTextures.js); `src` may be an image URL
// instead. With neither, the popup shows a framed placeholder with `alt` (from the script's notes).
export const CG = (globalThis.__lcCG ||= {
  // ch2 2-2b, Fe's Kitchen pet of the year board (docs/script/ch2-xunyuan.md)
  'pet-adobo': { src: null, art: 'fePetAdobo', alt: '一只橘猫，趴在灶台边的米袋上。' },
  'pet-latency': { src: null, art: 'fePetLatency', alt: '一只蜗牛，趴在键盘的空格键上。屏幕上是一整屏空格。' },
  'pet-panic': { src: null, art: 'fePetPanic', alt: '一只羊驼，站在海边的雾里，嘴里叼着一顶草帽。' },
  'pet-echo': { src: null, art: 'fePetEcho', alt: '一只鹦鹉，站在班车的方向盘上。' },
  'pet-mop': { src: null, art: 'fePetMop', alt: '一只大白狗，坐在保洁车里，笑得和主人一样。' },
  'pet-dimitri': { src: null, art: 'fePetDimitri', alt: '一只乌龟。开着闪光灯正中间拍的，背景是灰色的地毯。' },
})

// the picture as an <img> source: `src`, or the art's canvas as a data URL (made once)
import { posterTexture } from '../world/posterTextures.js'
export function cgSrc(key) {
  const c = CG[key]
  if (!c) return null
  if (!c.src && c.art) {
    const img = posterTexture(c.art)?.image
    if (img?.toDataURL) c.src = img.toDataURL('image/png')
  }
  return c.src
}

// any poster art as an <img> source (made once): the pet board
const ART_SRC = {}
export function artSrc(art) {
  if (!ART_SRC[art]) {
    const img = posterTexture(art)?.image
    if (img?.toDataURL) ART_SRC[art] = img.toDataURL('image/png')
  }
  return ART_SRC[art] || null
}
