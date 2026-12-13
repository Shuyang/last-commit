import { sheet, T, done, rng, SANS, SERIF, HAND, MONO } from './gagTextures.js'

// Ch2 2-2b, the door of Fe's Kitchen (B22): the PET OF THE YEAR 2031 board in the notice case,
// its six snapshots (the game opens them as full pictures), the RESERVED card on the one table
// still laid inside, the door sign, and the inside of a meal-box lid. Wording follows
// docs/script/ch2-xunyuan.md 2-2b word for word. English only.

const INK = '#2a241c'
const el = (g, x, y, rx, ry, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 6.2832); g.fill() }
const rc = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
const poly = (g, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }
const line = (g, pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke() }
const rr = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }

// Each snapshot is drawn on a 400 x 300 field, flat colour blocks like the rest of the game.
const PETS = {
  // Adobo: an orange cat loafed on a rice sack by the stove
  adobo(g) {
    rc(g, 0, 0, 400, 300, '#2f5a5c')
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) rc(g, i * 46 + (j % 2) * 23 - 20, j * 40 + 2, 43, 37, (i + j) % 3 ? '#356669' : '#3c7073')
    rc(g, 0, 160, 400, 140, '#6b4a34')
    rc(g, 0, 160, 400, 8, '#543826')
    // the stove: steel front, two knobs, a pot with the lid on, a low blue flame
    rc(g, 0, 70, 130, 230, '#b9bdb6'); rc(g, 0, 70, 130, 16, '#8f948c'); rc(g, 12, 120, 104, 120, '#9da29a'); rc(g, 22, 132, 84, 60, '#39423f')
    el(g, 30, 100, 9, 9, '#3a3f3c'); el(g, 62, 100, 9, 9, '#3a3f3c'); el(g, 94, 100, 9, 9, '#c9503c')
    rr(g, 22, 20, 92, 46, 8, '#c9503c'); rc(g, 14, 16, 108, 9, '#a53f2f'); el(g, 68, 13, 10, 5, '#2a241c')
    for (let i = 0; i < 6; i++) poly(g, [[28 + i * 15, 70], [34 + i * 15, 60], [40 + i * 15, 70]], '#6fb7d6')
    // the sack: burlap, slumped, a red stamp
    g.fillStyle = '#e6d6ae'; g.beginPath(); g.moveTo(120, 286); g.quadraticCurveTo(108, 190, 150, 176); g.quadraticCurveTo(250, 160, 356, 180); g.quadraticCurveTo(392, 200, 380, 286); g.closePath(); g.fill()
    g.fillStyle = '#d2c092'; g.beginPath(); g.moveTo(120, 286); g.quadraticCurveTo(250, 262, 380, 286); g.closePath(); g.fill()
    T(g, 'RICE', 250, 246, 40, '#b8432f', { weight: '800' })
    T(g, '25 KG · JASMINE', 250, 266, 13, '#b8432f', { weight: '700' })
    // the cat
    line(g, [[330, 178], [366, 172], [374, 150], [362, 138]], '#d9822f', 15)
    el(g, 250, 150, 92, 44, '#e8933a'); el(g, 250, 168, 86, 24, '#d9822f')
    for (let i = 0; i < 5; i++) line(g, [[214 + i * 24, 110 + Math.abs(i - 2) * 3], [220 + i * 24, 132 + Math.abs(i - 2) * 2]], '#c26a22', 6)
    el(g, 170, 132, 40, 34, '#eb9a42')
    poly(g, [[136, 116], [142, 80], [164, 102]], '#eb9a42'); poly(g, [[178, 100], [200, 80], [204, 116]], '#eb9a42')
    poly(g, [[142, 108], [145, 90], [156, 103]], '#f3c6a0'); poly(g, [[186, 102], [197, 90], [198, 108]], '#f3c6a0')
    el(g, 170, 146, 17, 12, '#f6e3c4')
    g.strokeStyle = INK; g.lineWidth = 3; g.lineCap = 'round'
    g.beginPath(); g.arc(154, 128, 7, 0.25, 2.9); g.stroke(); g.beginPath(); g.arc(186, 128, 7, 0.25, 2.9); g.stroke()
    poly(g, [[166, 140], [174, 140], [170, 145]], '#c9645a')
    for (const s of [-1, 1]) for (const a of [-0.15, 0.12]) line(g, [[170 + s * 14, 146], [170 + s * 44, 146 + a * 60]], 'rgba(255,248,230,0.8)', 1.5)
    el(g, 196, 184, 20, 9, '#f6e3c4'); el(g, 150, 184, 18, 9, '#f6e3c4')
  },
  // Latency: a snail on the space bar; the screen behind is nothing but spaces
  latency(g) {
    rc(g, 0, 0, 400, 300, '#20282b')
    rc(g, 18, 10, 364, 150, '#0f1719'); rc(g, 26, 18, 348, 134, '#16262a')
    for (let i = 0; i < 9; i++) {
      T(g, String(i + 1), 46, 36 + i * 14, 10, '#4f6a6c', { font: MONO, weight: '400', align: 'right' })
      for (let k = 0; k < 44; k++) el(g, 58 + k * 7, 33 + i * 14, 1, 1, '#35585c')
    }
    rc(g, 366, 138, 5, 11, '#9fe0b0')
    rc(g, 0, 160, 400, 140, '#8a8478')
    poly(g, [[14, 300], [40, 168], [360, 168], [386, 300]], '#2c3032')
    const row = (y, h, n, x0, x1) => { const w = (x1 - x0) / n; for (let i = 0; i < n; i++) rr(g, x0 + i * w + 2, y, w - 4, h, 4, '#484d4f') }
    row(176, 22, 13, 46, 354); row(204, 24, 12, 40, 360); row(234, 26, 11, 34, 366)
    rr(g, 30, 266, 50, 28, 4, '#484d4f'); rr(g, 86, 266, 228, 28, 5, '#555a5c'); rr(g, 320, 266, 50, 28, 4, '#484d4f')
    // slime trail, then the snail
    line(g, [[100, 284], [150, 280], [196, 281]], 'rgba(220,235,225,0.5)', 5)
    g.fillStyle = '#cdb898'; g.beginPath(); g.moveTo(186, 286); g.quadraticCurveTo(200, 262, 262, 262); g.quadraticCurveTo(282, 240, 292, 250); g.quadraticCurveTo(298, 274, 280, 286); g.closePath(); g.fill()
    line(g, [[282, 250], [276, 222]], '#cdb898', 4); line(g, [[290, 250], [296, 226]], '#cdb898', 4)
    el(g, 276, 220, 4, 4, INK); el(g, 297, 224, 4, 4, INK)
    el(g, 228, 240, 36, 33, '#9a5f2c'); el(g, 228, 240, 27, 25, '#c98a3c'); el(g, 229, 241, 18, 17, '#9a5f2c'); el(g, 230, 242, 10, 9, '#e0aa55'); el(g, 231, 243, 4, 4, '#9a5f2c')
    line(g, [[204, 222], [216, 236], [222, 254], [220, 268]], '#f6f1e4', 6) // the white streak across its shell (the same one on the dried shell in the fuse box)
  },
  // Panic: an alpaca in sea fog, a straw hat in its mouth
  panic(g) {
    rc(g, 0, 0, 400, 300, '#d5dcd9')
    rc(g, 0, 96, 400, 60, '#b9c6c6'); rc(g, 0, 130, 400, 40, '#a3b5b8')
    poly(g, [[0, 120], [90, 96], [170, 118], [0, 150]], '#b0bcba')
    g.fillStyle = 'rgba(225,231,228,0.75)'; g.fillRect(0, 104, 400, 34)
    poly(g, [[0, 300], [0, 196], [120, 176], [270, 186], [400, 170], [400, 300]], '#8f9a72')
    poly(g, [[0, 300], [0, 236], [160, 220], [400, 232], [400, 300]], '#7c8a62')
    for (let i = 0; i < 14; i++) line(g, [[20 + i * 28, 250 + (i % 3) * 12], [24 + i * 28, 236 + (i % 3) * 12]], '#6b7a54', 3)
    // the alpaca: legs, a woolly body, the long neck, a pom of a head
    for (const x of [176, 200, 262, 284]) rr(g, x, 196, 15, 72, 6, '#e6dccb')
    el(g, 232, 176, 78, 48, '#f3ece0'); for (let i = 0; i < 9; i++) el(g, 164 + i * 17, 212 - (i % 2) * 4, 13, 11, '#e6dccb')
    rr(g, 150, 70, 44, 110, 20, '#f3ece0')
    el(g, 166, 62, 36, 32, '#f3ece0'); el(g, 170, 36, 22, 14, '#fbf7ee')
    poly(g, [[176, 40], [182, 8], [194, 40]], '#e6dccb'); poly(g, [[150, 40], [154, 12], [166, 38]], '#e6dccb')
    el(g, 140, 74, 22, 15, '#e9dfcf'); el(g, 124, 72, 4, 3, '#6b5a4a')
    el(g, 160, 56, 5, 6, INK); el(g, 162, 54, 1.5, 1.5, '#fff')
    // the hat, by the brim
    el(g, 96, 104, 52, 15, '#d9b765', -0.5); el(g, 88, 92, 26, 19, '#e6c877', -0.5); line(g, [[68, 104], [112, 80]], '#b8432f', 6)
    line(g, [[126, 84], [140, 82]], '#8a7a66', 3)
    g.fillStyle = 'rgba(225,231,228,0.35)'; g.fillRect(0, 0, 400, 300)
  },
  // Echo: a parrot on the shuttle's steering wheel
  echo(g) {
    rc(g, 0, 0, 400, 300, '#9cc6cf')
    poly(g, [[0, 150], [70, 120], [150, 140], [230, 110], [320, 134], [400, 116], [400, 190], [0, 190]], '#5f8f6a')
    el(g, 70, 118, 42, 34, '#3f7a56'); el(g, 320, 108, 50, 40, '#3f7a56'); rc(g, 64, 140, 9, 40, '#5a4632'); rc(g, 316, 134, 9, 46, '#5a4632')
    rc(g, 0, 176, 400, 16, '#b9b3a4')
    poly(g, [[0, 0], [30, 0], [14, 190], [0, 190]], '#30383a'); poly(g, [[370, 0], [400, 0], [400, 190], [386, 190]], '#30383a'); rc(g, 0, 0, 400, 12, '#30383a')
    rc(g, 0, 186, 400, 114, '#3a4346'); rc(g, 0, 186, 400, 8, '#4c575a')
    rr(g, 262, 204, 110, 50, 6, '#222a2c'); T(g, 'B21 · B22 · B23 · B25', 317, 226, 11, '#e9b44c', { font: MONO }); T(g, 'NOT IN SERVICE', 317, 244, 11, '#e9b44c', { font: MONO })
    g.strokeStyle = '#1c2224'; g.lineWidth = 20; g.beginPath(); g.ellipse(150, 268, 118, 92, 0, 0, 6.2832); g.stroke()
    line(g, [[150, 268], [150, 180]], '#1c2224', 16); line(g, [[150, 268], [46, 300]], '#1c2224', 16); line(g, [[150, 268], [254, 300]], '#1c2224', 16); el(g, 150, 268, 30, 26, '#2a3234')
    // the parrot, wings half out, beak open
    poly(g, [[172, 160], [196, 232], [178, 236], [160, 170]], '#2f8f5a'); poly(g, [[176, 180], [204, 246], [190, 248]], '#c9503c')
    el(g, 150, 126, 34, 52, '#3fae68', 0.12); el(g, 144, 140, 20, 34, '#7fcf7a', 0.1)
    poly(g, [[176, 96], [232, 78], [222, 132], [182, 140]], '#2f8f5a'); poly(g, [[206, 96], [232, 78], [222, 132]], '#2f6fb0')
    el(g, 140, 72, 27, 26, '#e9c53c'); el(g, 132, 66, 12, 12, '#fbf7ee'); el(g, 130, 66, 4.5, 4.5, INK)
    poly(g, [[116, 62], [92, 74], [112, 84], [120, 76]], '#3a332c'); poly(g, [[114, 84], [100, 94], [120, 90]], '#3a332c')
    line(g, [[138, 176], [136, 186]], '#6b6258', 5); line(g, [[158, 176], [160, 186]], '#6b6258', 5)
  },
  // Mop: a big white dog sitting in a janitor's cart, grinning
  mop(g) {
    rc(g, 0, 0, 400, 300, '#d9d2bd'); rc(g, 0, 0, 400, 26, '#c9c0a6')
    rc(g, 0, 206, 400, 94, '#7f8f8c'); rc(g, 0, 206, 400, 6, '#6b7a78')
    rr(g, 300, 40, 84, 166, 3, '#b9b09a'); rr(g, 308, 48, 68, 150, 2, '#a89f88'); el(g, 318, 128, 5, 5, '#6b6458')
    T(g, 'B23', 60, 70, 34, '#b9b09a', { weight: '800' })
    // mop handle and a broom behind, the cart, its bag, the wheels
    line(g, [[262, 150], [286, 18]], '#b98a4a', 7); line(g, [[70, 150], [58, 26]], '#8a6a44', 6); rr(g, 44, 8, 30, 26, 4, '#d9c98a')
    rr(g, 52, 138, 236, 104, 10, '#e9b83c'); rr(g, 52, 138, 236, 18, 6, '#c9982c'); rr(g, 66, 172, 90, 50, 4, '#d9a830')
    T(g, 'FACILITIES', 111, 203, 15, '#8a6a1c', { weight: '800' })
    rr(g, 286, 120, 46, 110, 8, '#4f6f9a'); rc(g, 282, 114, 54, 10, '#3d5a80')
    el(g, 96, 252, 21, 21, '#2a2d2f'); el(g, 96, 252, 8, 8, '#8a8f8a'); el(g, 250, 252, 21, 21, '#2a2d2f'); el(g, 250, 252, 8, 8, '#8a8f8a')
    rr(g, 30, 150, 26, 8, 4, '#6b6458')
    // the dog: a heap of white wool, ears, black nose, tongue out
    el(g, 172, 126, 76, 60, '#f6f2e8'); for (let i = 0; i < 8; i++) el(g, 108 + i * 18, 150 - (i % 2) * 6, 16, 16, '#ebe5d6')
    el(g, 172, 78, 56, 50, '#fbf8f0'); el(g, 122, 82, 18, 32, '#e6dfcd', 0.3); el(g, 222, 82, 18, 32, '#e6dfcd', -0.3)
    for (let i = 0; i < 6; i++) el(g, 136 + i * 14, 40 + Math.abs(i - 2.5) * 5, 12, 12, '#fbf8f0')
    el(g, 172, 94, 26, 20, '#f1ebdc'); el(g, 172, 84, 9, 7, INK)
    el(g, 150, 68, 5, 5, INK); el(g, 194, 68, 5, 5, INK); el(g, 151.5, 66.5, 1.5, 1.5, '#fff'); el(g, 195.5, 66.5, 1.5, 1.5, '#fff')
    g.fillStyle = '#3a2a24'; g.beginPath(); g.moveTo(148, 96); g.quadraticCurveTo(172, 126, 196, 96); g.quadraticCurveTo(172, 104, 148, 96); g.fill()
    rr(g, 164, 102, 16, 24, 8, '#e3828a')
    el(g, 128, 142, 16, 10, '#fbf8f0'); el(g, 214, 142, 16, 10, '#fbf8f0')
  },
  // Dimitri the turtle: flash on, dead centre, grey carpet
  dimitri(g) {
    rc(g, 0, 0, 400, 300, '#5e6266')
    for (let i = 0; i < 900; i++) { const x = (i * 197) % 400; const y = (i * 131) % 300; rc(g, x, y, 3, 2, i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)') }
    const f = g.createRadialGradient(200, 150, 10, 200, 150, 250)
    f.addColorStop(0, 'rgba(250,250,240,0.6)'); f.addColorStop(0.45, 'rgba(200,200,195,0.12)'); f.addColorStop(1, 'rgba(10,12,16,0.72)')
    g.fillStyle = f; g.fillRect(0, 0, 400, 300)
    el(g, 207, 160, 66, 52, 'rgba(15,16,20,0.6)')
    for (const [x, y, r] of [[146, 112, -0.7], [254, 112, 0.7], [150, 190, 0.7], [250, 190, -0.7]]) el(g, x, y, 20, 12, '#7f8a52', r)
    poly(g, [[196, 196], [204, 196], [200, 220]], '#7f8a52')
    el(g, 200, 92, 16, 20, '#8a9558'); el(g, 193, 86, 3.4, 3.4, INK); el(g, 207, 86, 3.4, 3.4, INK); el(g, 194, 85, 1.3, 1.3, '#fff'); el(g, 208, 85, 1.3, 1.3, '#fff')
    el(g, 200, 150, 60, 50, '#4f5a34'); el(g, 200, 150, 52, 43, '#6b7442')
    const hex = (x, y, r, c) => poly(g, Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * 1.047) * r, y + Math.sin(i * 1.047) * r * 0.9]), c)
    hex(200, 150, 17, '#8a8f4c'); for (let i = 0; i < 6; i++) hex(200 + Math.cos(i * 1.047 + 0.52) * 30, 150 + Math.sin(i * 1.047 + 0.52) * 25, 12, i % 2 ? '#7f8648' : '#939a54')
    el(g, 184, 132, 16, 9, 'rgba(255,255,245,0.45)', -0.5)
    T(g, "'31  8 14", 384, 286, 15, '#f08a2c', { font: MONO, align: 'right' })
  },
}

function snap(g, name, x, y, w, h) {
  g.save()
  g.beginPath(); g.rect(x, y, w, h); g.clip()
  g.translate(x, y); g.scale(w / 400, h / 300)
  PETS[name](g)
  g.restore()
}
// one snapshot as its own print: white border, a little yellowed
function print(name, seed) {
  const [c, g] = sheet(880, 680, '#f4efe2')
  snap(g, name, 40, 40, 800, 600)
  g.strokeStyle = 'rgba(60,50,35,0.25)'; g.lineWidth = 2; g.strokeRect(40, 40, 800, 600)
  return done(c, g, { seed, specks: 160, edge: 0.14, bleach: 0.14 })
}
const pin = (g, x, y, c = '#c9503c') => { el(g, x + 2, y + 3, 7, 7, 'rgba(0,0,0,0.28)'); el(g, x, y, 7, 7, c); el(g, x - 2, y - 2, 2.4, 2.4, 'rgba(255,255,255,0.7)') }

const CARDS = [
  ['"D."', 'dinosaur (backend) · entered by Asha R.', 214, 'house-trained. mostly.', null],
  ['Adobo', 'cat · Fe', 61, 'recount requested —Fe', 'adobo'],
  ['Latency', 'snail · Kenji W.', 58, 'still arriving.', 'latency'],
  ['Panic', 'alpaca · Lan S.', 47, 'lives in Half Moon Bay. does not commute.', 'panic'],
  ['Echo', 'parrot · Mehmet Y.', 38, 'voted for himself. loudly.', 'echo'],
  ['Mop', 'dog · Julian M.', 22, "knows everyone's name.", 'mop'],
  ['Dimitri', 'turtle · Dimitri V.', 11, '', 'dimitri'],
]
const DOTS = ['#d2523c', '#e8b030', '#3d7fc0', '#4f9a5a', '#d98ab0']

// Where each card's photo hangs on the board, as fractions of the board (x right, y down), for the
// prints the player pins back (FeKitchenFable PetBoard), and each card's key in flags.petPin_<key>.
export const PET_KEYS = ['d', 'adobo', 'latency', 'panic', 'echo', 'mop', 'dimitri']
export const PET_SLOTS = PET_KEYS.map((_, i) => {
  const x = 32 + (i < 4 ? i : i - 4) * 312 + (i < 4 ? 0 : 6)
  const y = i < 4 ? 162 : 540
  return { photo: [(x + 141) / 1280, (y + 103) / 920], dot: [(x + 250) / 1280, (y + 318) / 920] }
})

function petBoard(full) {
    const W = 1280
    const H = 920
    const [c, g] = sheet(W, H, '#b98a58')
    const rnd = rng(2031)
    for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(90,58,30,0.22)' : 'rgba(232,200,150,0.22)'; g.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 5, 2 + rnd() * 4) }
    // the header: a strip of butcher paper, hand-lettered
    g.save(); g.translate(W / 2, 78); g.rotate(-0.006)
    rc(g, -500, -58, 1000, 122, 'rgba(0,0,0,0.18)'); rc(g, -504, -62, 1000, 122, '#f1e6cf')
    T(g, "FE'S KITCHEN · PET OF THE YEAR 2031", 0, -8, 50, '#22424a', { weight: '800', maxW: 940 })
    T(g, 'one sticker = one vote. no agents.', 0, 38, 30, '#b8432f', { font: HAND, weight: '700' })
    g.restore()
    pin(g, 150, 30, '#3d7fc0'); pin(g, W - 150, 26, '#3d7fc0')
    const CW = 282
    const CH = 352
    CARDS.forEach(([name, who, votes, quip, photo], i) => {
      const col = i < 4 ? i : i - 4
      const x = 32 + col * (CW + 30) + (i < 4 ? 0 : 6)
      const y = i < 4 ? 162 : 540
      g.save(); g.translate(x + CW / 2, y + CH / 2); g.rotate((rnd() - 0.5) * 0.035); g.translate(-CW / 2, -CH / 2)
      rc(g, 5, 6, CW, CH, 'rgba(0,0,0,0.22)'); rc(g, 0, 0, CW, CH, '#efe6cc')
      // stickers: the votes, round dots crowding the bottom of the card
      const n = Math.min(90, Math.round(votes / 2.4))
      // every sticker is on its card, none on the cork: the cards were re-pinned in order after the
      // count, and the stickers moved with them. The winner's are three deep
      for (let k = 0; k < n; k++) el(g, 12 + rnd() * (CW - 24), CH - 10 - rnd() * (votes > 100 ? 40 : 30), 7, 7, DOTS[Math.floor(rnd() * DOTS.length)])
      if (photo && full) {
        rc(g, 22, 18, CW - 40, 178, 'rgba(0,0,0,0.2)'); rc(g, 18, 14, CW - 36, 178, '#f8f4e8')
        snap(g, photo, 26, 22, CW - 52, 162)
        pin(g, CW / 2, 16, i % 2 ? '#e8b030' : '#c9503c')
      } else {
        // first place: the photo is gone. A paler square where it hung, and its four pins
        rc(g, 18, 14, CW - 36, 178, '#f6efd6')
        if (i === 0) for (const [px, py] of [[26, 22], [CW - 26, 22], [26, 184], [CW - 26, 184]]) pin(g, px, py, '#c9503c')
        else el(g, CW / 2, 20, 3, 3, '#5a4630') // the others hung on one pin each; only its hole is left
      }
      // The cards were printed before the vote: name, kind, owner and the owner's line. The place
      // and the total were written on by hand at the count (Fe's marker), the place in a ring.
      T(g, name, 62, 236, 30, INK, { align: 'left', weight: '800', maxW: 130 })
      const mk = '#b8432f'
      T(g, String(votes), CW - 16, 240, 40, mk, { align: 'right', font: HAND, weight: '700', rot: -0.05 + (i % 3) * 0.03 })
      g.save(); g.translate(34, 226); g.rotate(0.1 - (i % 2) * 0.2)
      g.strokeStyle = mk; g.lineWidth = 3.5; g.beginPath(); g.ellipse(0, 0, 20, 18, 0.2, 0.3, 6.6); g.stroke()
      T(g, String(i + 1), 0, 10, 28, mk, { font: HAND, weight: '700' })
      g.restore()
      T(g, who, 18, 266, 17, '#5a5246', { align: 'left', weight: '600', maxW: CW - 36 })
      if (quip) {
        if (i === 1) T(g, quip, 22, 298, 21, '#77726a', { align: 'left', font: HAND, weight: '400', maxW: CW - 40, rot: -0.03 }) // pencil
        else T(g, quip, 18, 296, 19, '#22424a', { align: 'left', font: SERIF, weight: 'italic 400', maxW: CW - 34 })
      }
      g.restore()
    })
    return done(c, g, { seed: 2031, specks: 300, edge: 0.2, bleach: 0.3 })
}

export const FE_ARTS = {
  // the board as it hangs now: seven cards, the photos fallen off (the six prints lie in the case)
  fePetBoard: () => petBoard(false),
  // ...and with the six photos up, as it was (for a full-picture view)
  fePetBoardFull: () => petBoard(true),
  // what is left of the sticker sheet, in a corner of the case
  feStickers() {
    const [c, g] = sheet(200, 260, '#f8f4e8')
    for (let r = 0; r < 6; r++) for (let k = 0; k < 5; k++) {
      const left = (r * 5 + k) % 7 === 3 || (r === 5 && k === 4)
      g.strokeStyle = '#d9d2bd'; g.lineWidth = 1.5; g.beginPath(); g.arc(38 + k * 31, 44 + r * 34, 11, 0, 6.3); g.stroke()
      if (left) el(g, 38 + k * 31, 44 + r * 34, 10, 10, DOTS[(r + k) % 5])
    }
    return done(c, g, { seed: 55, specks: 40, edge: 0.12, bleach: 0.2 })
  },
  fePetAdobo: () => print('adobo', 611),
  fePetLatency: () => print('latency', 612),
  fePetPanic: () => print('panic', 613),
  fePetEcho: () => print('echo', 614),
  fePetMop: () => print('mop', 615),
  fePetDimitri: () => print('dimitri', 616),

  // the card standing on the one table that is still laid: Fe's Kitchen's printed table card in
  // the campus colours (same family as the badges and building plates), filled in by hand by A
  feReserved() {
    const [c, g] = sheet(720, 520, '#f4f1e8')
    const G4 = ['#3d7fc0', '#d2523c', '#e8b030', '#4f9a5a']
    rc(g, 0, 0, 720, 150, G4[3])
    G4.forEach((col, i) => rc(g, i * 180, 150, 180, 10, col))
    ;['#fff', '#fff', '#fff', '#fff'].forEach((col, i) => el(g, 44 + i * 26, 40, 9, 9, i === 3 ? '#f4f1e8' : G4[i]))
    for (let i = 0; i < 4; i++) { g.strokeStyle = '#f4f1e8'; g.lineWidth = 2.5; g.beginPath(); g.arc(44 + i * 26, 40, 9, 0, 6.3); g.stroke() }
    T(g, 'Logoog', 152, 50, 30, '#fff', { align: 'left', weight: '700' })
    T(g, "FE'S KITCHEN · B22", 680, 50, 22, '#e3f0df', { align: 'right', weight: '800' })
    T(g, 'RESERVED', 360, 124, 70, '#fff', { weight: '800' })
    const ink = '#22306a'
    const row = (label, text, y, col) => {
      rc(g, 40, y - 30, 8, 40, col)
      T(g, label, 60, y - 6, 15, '#8a8474', { align: 'left', weight: '800' })
      rc(g, 150, y + 8, 530, 2, '#cfc8b6')
      T(g, text, 160, y, 31, ink, { align: 'left', font: HAND, weight: '700', maxW: 515, rot: -0.008 })
    }
    row('FOR', 'Human Compatibility Engineering Team', 222, G4[0])
    row('WHEN', 'Wed Aug 29 · 12:00', 288, G4[1])
    row('OCCASION', 'Launch Celebration Lunch · table for 6', 354, G4[2])
    row('NOTES', 'no chicken. please.', 420, G4[3])
    T(g, '—A', 676, 482, 46, ink, { font: HAND, weight: '700', align: 'right', rot: -0.05 })
    T(g, 'Please leave this card on the table.', 40, 496, 14, '#a8a290', { align: 'left', weight: '600' })
    return done(c, g, { seed: 829, specks: 90, edge: 0.12, bleach: 0.06 })
  },

  // the underside of a meal container's lid: lettering moulded into the plastic, sun-chalked
  feMealLid() {
    const [c, g] = sheet(640, 400, '#eebd96')
    const emb = (s, y, size) => {
      T(g, s, 322, y + 3, size, 'rgba(255,244,228,0.9)', { font: SANS, weight: '800', maxW: 540 })
      T(g, s, 317, y - 3, size, 'rgba(120,62,30,0.95)', { font: SANS, weight: '800', maxW: 540 })
      T(g, s, 320, y, size, '#cf8a5c', { font: SANS, weight: '800', maxW: 540 })
    }
    // the moulded frame and stiffening ribs
    g.lineWidth = 10; g.strokeStyle = 'rgba(150,84,44,0.45)'; g.strokeRect(22, 22, 596, 356)
    g.lineWidth = 4; g.strokeStyle = 'rgba(255,244,228,0.7)'; g.strokeRect(30, 30, 596, 356)
    emb('DEPARTURE MEAL', 150, 62)
    emb('1 of 1 · Chicken', 236, 54)
    // the return mark: two chasing arrows, and the mould's date wheel
    for (const [x, r0] of [[120, 0], [120, Math.PI]]) {
      g.strokeStyle = 'rgba(150,84,44,0.6)'; g.lineWidth = 7; g.beginPath(); g.arc(x, 318, 26, r0 + 0.5, r0 + 2.7); g.stroke()
      const a = r0 + 2.7
      poly(g, [[x + Math.cos(a) * 26 - Math.cos(a) * 12, 318 + Math.sin(a) * 26 - Math.sin(a) * 12], [x + Math.cos(a) * 38, 318 + Math.sin(a) * 38], [x + Math.cos(a + 0.6) * 22, 318 + Math.sin(a + 0.6) * 22]], 'rgba(150,84,44,0.6)')
    }
    g.strokeStyle = 'rgba(150,84,44,0.45)'; g.lineWidth = 3; g.beginPath(); g.arc(520, 318, 28, 0, 6.3); g.stroke()
    for (let i = 0; i < 12; i++) rc(g, 520 + Math.cos(i * 0.5236) * 20 - 2, 318 + Math.sin(i * 0.5236) * 20 - 2, 4, 4, 'rgba(150,84,44,0.5)')
    for (let i = 0; i < 9; i++) rc(g, 200 + i * 28, 300, 14, 36, 'rgba(150,84,44,0.14)')
    return done(c, g, { seed: 78, specks: 240, edge: 0.14, bleach: 0.35 })
  },

  // the back of the photo standing on the reserved table (its face is never seen): four pinholes, A's hand
  fePhotoBack() {
    const [c, g] = sheet(640, 480, '#f3eee0')
    T(g, 'LOGOOG PRINT · B22', 320, 452, 14, 'rgba(120,110,95,0.35)', { font: SANS, weight: '700' })
    for (const [x, y] of [[34, 34], [606, 34], [34, 446], [606, 446]]) { el(g, x, y, 9, 9, 'rgba(120,100,70,0.25)'); el(g, x, y, 4, 4, '#3a332c') }
    const ink = '#22306a'
    T(g, 'D sits here.', 300, 200, 78, ink, { font: HAND, weight: '700', rot: -0.03 })
    T(g, 'no excuses.', 320, 290, 70, ink, { font: HAND, weight: '700', rot: -0.02 })
    T(g, '—A', 560, 390, 60, ink, { font: HAND, weight: '700', align: 'right', rot: -0.05 })
    return done(c, g, { seed: 830, specks: 120, edge: 0.14, bleach: 0.06 })
  },

  // the sign by the door
  feDoorSign() {
    const [c, g] = sheet(720, 440, '#2f5f66')
    g.strokeStyle = '#f1e6cf'; g.lineWidth = 8; g.strokeRect(22, 22, 676, 396)
    T(g, "Fe's Kitchen", 360, 196, 120, '#f1e6cf', { font: SERIF, weight: 'italic 700', maxW: 600 })
    rc(g, 150, 232, 420, 4, '#e9b44c')
    T(g, 'B22 · GROUND FLOOR · SINCE 2008', 360, 290, 30, '#e9b44c', { font: SANS, weight: '800', maxW: 600 })
    T(g, 'everyone eats', 360, 356, 34, '#cfe0d6', { font: HAND, weight: '700' })
    return done(c, g, { seed: 2008, specks: 260, edge: 0.25, bleach: 0.3, weather: 0.7, kind: 'metal' })
  },
}
