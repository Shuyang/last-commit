// Full-screen pictures ("CGs") the story opens in a popup: popup({ style: 'photo', cg: key }).
// The visuals thread fills `src` in (an imported image or a canvas data URL); until then the popup
// shows a framed placeholder with `alt`, which says what the picture is (from the script's notes).
export const CG = (globalThis.__lcCG ||= {
  // ch2 2-2b, Fe's Kitchen pet of the year board (docs/script/ch2-xunyuan.md)
  'pet-adobo': { src: null, alt: '一只橘猫，趴在灶台边的米袋上。' },
  'pet-latency': { src: null, alt: '一只蜗牛，趴在键盘的空格键上。屏幕上是一整屏空格。' },
  'pet-panic': { src: null, alt: '一只羊驼，站在海边的雾里，嘴里叼着一顶草帽。' },
  'pet-echo': { src: null, alt: '一只鹦鹉，站在班车的方向盘上。' },
  'pet-mop': { src: null, alt: '一只大白狗，坐在保洁车里，笑得和主人一样。' },
  'pet-dimitri': { src: null, alt: '一只乌龟。开着闪光灯正中间拍的，背景是灰色的地毯。' },
})
