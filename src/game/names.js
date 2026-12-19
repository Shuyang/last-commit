// The name hunt (docs/script/names.md, Shuyang 12-06): 66 names to copy around the campus, plus 2 on the credits roll.
// 12 on the main path, the rest are eggs with no hints. Each name found counts in the notebook
// ("已抄下 N 个"), in Dimitri's line at 5-14n, after "still here." (N / 66), and on the title
// screen's Names page, which keeps every name ever found across playthroughs (localStorage,
// never cleared by New Game).
import { G, samePerson, useGame } from './store.js'

// [name, place caption on the Names page, start year or null]
export const CATALOG = [
  ['Ian C.', 'a note at the south gate', 2046],
  ['Lan Shen', 'the back of the dinosaur'], ['Kenji Watanabe', 'the back of the dinosaur'], ['Olu Adeyemi', 'the back of the dinosaur'],
  ['Yiming Chen', 'the back of the dinosaur'], ['Fatima Al-Sayed', 'the back of the dinosaur'], ['Tom "Tommy" Brandt', 'the back of the dinosaur'],
  ['Asha R.', 'the on-call sheet'], ['Dimitri V.', 'the on-call sheet'],
  ['Julian Morales', 'the custodial sheet', 2004],
  // script c91a347: the rest of the custodial schedule (contractors, no username; no year given: after Yiming)
  ['Esperanza Ruiz', 'the custodial sheet'], ['Min-jun Oh', 'the custodial sheet'], ['Deshawn Carter', 'the custodial sheet'],
  ['Marisol Vega', 'under the dinosaur', 2003], ['T. Hughes', 'under the dinosaur', 2003],
  // eggs, first batch
  ['Mehmet Yilmaz', 'the shuttle stop'], ['Desmond Clarke', 'the guard booth'], ['Bea Lindholm', 'the fountain tree', 1999],
  ['Rosa Delgado', 'the front desk'], ['Hana Kobayashi', 'a bicycle bell'], ['Ravi', 'the sky bridge stair rail', 2027], ['Noor', 'the sky bridge stair rail', 2027],
  ['Stan Nowicki', 'the cornerstone of B24'], ['Felicidad Santos', 'the sign at B22', 2008], ['Bao Tran', 'the ladder under the big screen'], ['Camille Moreau', 'a mug'], ['Sven Lindqvist', 'rack 7'],
  // second batch
  ['Marguerite Dubois', 'a poster in the RV', 2043],
  ['Kwame Mensah', 'the ranger log', 2044], ['Leilani Kahale', 'the ranger log', 2044], ['Astrid Nilsen', 'the ranger log', 2045],
  ['Hector Salazar', 'a ranger vest'], ['Farid Haidari', 'a key box at B25'], ['Deja', 'a bench by B22'], ['Imani', 'a bench by B22'],
  ['Ingrid Halvorsen', 'the bottom of the fountain'], ['Abebe Girma', 'a bench in Geek Square', 2014], ['Soo-ah Han', 'the plant guide'],
  ['Paloma Ferreira', 'under a flamingo'], ['Odalys Perez', 'the guest book'], ['Thabo Nkosi', 'the guest book'],
  ['Rustam Karimov', 'the breaker box in the B23 lobby'], ['Siobhan Kelly', 'the Wi-Fi notice'], ['Anjali Deshmukh', 'the tech debt jar'],
  ['Kalani Akana', 'the launch poster'], ['Tatiana Petrova', 'a swimming book'], ['Gwen Achebe', 'a binder on the bookshelf'],
  ['Dmitry Sokolov', 'the printer'], ['Yusuf Aydin', 'the stairwell'], ['Anzhi', 'a pencil mark on the wall', 2019], ['Emeka Obi', 'a blanket'],
  ['Giulia Romano', 'a cable tag'], ['Lorenzo Ricci', 'a parking space'],
  ['Nomvula Dlamini', 'a ribbon on a pine'],
  // third batch: the B23 2F office (Shuyang 12-06: more Asian engineers)
  ['Haruka Nishimura', 'the fridge'], ['Karthik Subramanian', 'the snack rota'], ['Wenjing Zhao', 'the snack rota'], ['Linh Pham', 'the snack rota'],
  ['Jiho Seo', 'a dead plant'], ['Sneha Kulkarni', 'the whiteboard'], ['Yu-ting Hsieh', 'the whiteboard'], ['Haoran Sun', 'a trophy', 2031],
  ['Quang Huynh', 'a sticky note'], ['Divya Menon', 'a meeting room'], ['Jiayi Tang', 'a mahjong box'], ['Minseo Kwon', 'a spare badge'],
  // user 12-19: sprayed on the Clavija billboard over the west road (outside the site, never staff: Names page only)
  ['KP', 'the Clavija billboard'], ['GY', 'the Clavija billboard'],
  // user 12-14: found on the credits roll itself, so only after the first clear (they're rows in humans.txt already)
  ['Shuyang Lin', 'the credits'], ['Claude', 'the credits'],
]
export const CREDITS_NAMES = ['Shuyang Lin', 'Claude']
export const TOTAL = CATALOG.length // 68
export const HUNT_TOTAL = TOTAL - CREDITS_NAMES.length // 66: what can be found before the ending (5-14n)
// found but never on staff, so not typed into humans.txt (user 12-14: Anzhi was a kid on bring-your-kid-to-work day)
export const NOT_STAFF = new Set(['Anzhi', 'KP', 'GY']) // KP, GY (user 12-19): on the Names page, never in humans.txt or the credits
export const MANY = 30 // 5-14n: "有几个连我都不知道写在哪儿" from here

// years for hand-found names (blank: they go after Yiming)
export const YEARS = Object.fromEntries(CATALOG.filter((c) => c[2]).map((c) => [c[0], c[2]]))

const entry = (name) => CATALOG.find((c) => samePerson(c[0], name))
export const foundIn = (names) => CATALOG.filter((c) => names.some((n) => samePerson(c[0], n.name ?? n)))
export const foundCount = () => foundIn(G().names).length

// ---- every name ever found (the Names page) --------------------------------------
const KEY = 'lastcommit.names'
export function everFound() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || []
  } catch {
    return []
  }
}
export function remember(name) {
  const e = entry(name)
  if (!e) return
  const all = everFound()
  if (all.includes(e[0])) return
  try {
    localStorage.setItem(KEY, JSON.stringify([...all, e[0]]))
  } catch {}
}

// ---- eggs on props that already exist (things.js id → text on it, names) ----------
// No compass, no objective, no hint. One E copies every name there.
export const EGGS = {
  rvvest: { lines: ['领口的标签：', 'GROUNDS CREW · property of Hector Salazar'], names: ['Hector Salazar'] },
  boothkey: { lines: ['钥匙盒里挂着一块牌子：', 'B25 roof key — sign out with Farid Haidari'], names: ['Farid Haidari'] },
  coins: { lines: ['硬币里有一枚纪念章：', '10 YEARS · LOGOOG · Ingrid Halvorsen'], names: ['Ingrid Halvorsen'] },
  northbench: { lines: ['椅背上一块小铜牌：', "Reserved for Abebe Girma's 3 pm nap. est. 2014"], names: ['Abebe Girma'] },
  flamingo: { lines: ['火烈鸟肚子底下写着：', 'adopted by Paloma Ferreira. his name is Kevin.'], names: ['Paloma Ferreira'] },
  guestbook: { lines: ['访客簿的最后一页：', '08/27/2035  Odalys Perez — came to say bye to my desk', '08/27/2035  Thabo Nkosi — returning a stapler. finally.'], names: ['Odalys Perez', 'Thabo Nkosi'] },
  breaker: { lines: ['配电箱门的内侧：', 'tested 03/2034 — Rustam Karimov, electrical'], names: ['Rustam Karimov'] },
  // moved off the filing cabinet (user 12-07: pushing the cabinet aside set it off at once)
  hrbinder: { lines: ['书架上一排活页夹，其中一本书脊上的标签：', 'HR · do not open · Gwen Achebe'], names: ['Gwen Achebe'] },
  printer: { lines: ['打印机上的贴纸：', 'PAPER JAM? call Dmitry. no, the other one.', 'Dmitry Sokolov, IT'], names: ['Dmitry Sokolov'] },
  cot: { lines: ['毯子上缝着一块布标：', 'NIGHT SHIFT · Emeka Obi'], names: ['Emeka Obi'] },
  swimbook: { lines: ['扉页上写着：', 'To Olu — lane 3 misses you. Coach Tatiana Petrova'], names: ['Tatiana Petrova'] },
  // spots built for the hunt (layout.js EGG_SPOTS)
  shuttlesign: { lines: ['站牌上钉着一块小牌子：', 'SHUTTLE DRIVER OF THE YEAR 2031', 'Mehmet Yilmaz', "he waits for you. don't make him."], names: ['Mehmet Yilmaz'] },
  boothboard: { lines: ['门卫亭里的值班板：', 'ON DUTY: Desmond Clarke', 'last round 08/28/2035 23:40 — all quiet'], names: ['Desmond Clarke'] },
  myrtleplaque: { lines: ['喷泉里那棵树下，一块小铜牌：', 'Planted by Bea Lindholm, grounds crew, 1999.', "Water it or she'll know."], names: ['Bea Lindholm'] },
  frontdesk: { lines: ['前台的桌牌：', 'FRONT DESK', 'You were greeted by: Rosa Delgado'], names: ['Rosa Delgado'] },
  bikebell: { lines: ['车铃上贴着一张贴纸：', "this one is Hana Kobayashi's.", 'yes, I can tell them apart.'], names: ['Hana Kobayashi'] },
  bridgeglass: { lines: ['天桥楼梯的红色扶手上刻着：', 'Ravi + Noor were here 2027'], names: ['Ravi', 'Noor'] },
  b24stone: { lines: ['废墟里露出一块奠基石：', 'B24 · 1996', 'site foreman: Stan Nowicki'], names: ['Stan Nowicki'] },
  screenladder: { lines: ['检修梯上贴着一张贴纸：', 'GEEK SQUARE AV', "if it's too loud, tell Bao Tran. he won't fix it."], names: ['Bao Tran'] },
  officemug: { lines: ['咖啡台上一只马克杯：', '#coffee-incident SURVIVOR', '(it was me) —Camille Moreau'], names: ['Camille Moreau'] },
  b22sign: { lines: ['B22 的指示牌上，食堂的名字底下一行小字：', "Fe's Kitchen", 'for Felicidad "Fe" Santos, head chef since 2008'], names: ['Felicidad Santos'] },
  rack7: { lines: ['机柜上的标签：', 'rack 7 · if lost, return to Sven Lindqvist'], names: ['Sven Lindqvist'] },
  // second batch (spots come from the visuals thread as they're built)
  rvposter: { lines: ['海报右下角，记号笔写的：', "first one here. it's quiet. you'll like it.", '— Marguerite Dubois, ranger no. 1, 2043'], names: ['Marguerite Dubois'] },
  rangerlog: { when: (s) => s.flags.rvDrawer, lines: ['抽屉底下压着一本登记本：', 'RANGER LOG — sign when you leave', '2043 Marguerite D.', '2044 Kwame Mensah', '2044 Leilani Kahale', '2045 Astrid Nilsen', '2046 Ian C.', '2046 ____________'], names: ['Marguerite Dubois', 'Kwame Mensah', 'Leilani Kahale', 'Astrid Nilsen', 'Ian C.'] },
  shuttlebench: { lines: ['长椅上刻着：', 'Deja & Imani missed the 5:15. again.'], names: ['Deja', 'Imani'] },
  wifinotice: { lines: ['Wi-Fi 告示底下有人手写了一行：', 'Wi-Fi questions → Siobhan Kelly, helpdesk.', '(the password has not changed. please stop.)'], names: ['Siobhan Kelly'] },
  techjar: { lines: ['罐子上贴着一张便签：', 'tech debt jar · IOU $5 — Anjali Deshmukh'], names: ['Anjali Deshmukh'] },
  launchposter: { lines: ['海报右下角一行小字：', 'poster by Kalani Akana'], names: ['Kalani Akana'] },
  firewarden: { lines: ['墙上的消防责任牌：', 'FLOOR WARDEN: Yusuf Aydin'], names: ['Yusuf Aydin'] },
  heightmarks: { lines: ['墙上几道铅笔画的身高线：', 'Anzhi 2019', 'Anzhi 2021', 'Anzhi 2024 (bring your kid to work day)'], names: ['Anzhi'] },
  cabletag: { lines: ['一根网线上挂着标签：', 'do not unplug. seriously. — Giulia Romano, netops'], names: ['Giulia Romano'] },
  parkingspot: { lines: ['车位上喷着字：', 'RESERVED · VANPOOL CAPTAIN · Lorenzo Ricci'], names: ['Lorenzo Ricci'] },
  pineribbon: { lines: ['树上系着一条布条：', 'for Nomvula Dlamini, who ran this loop every morning'], names: ['Nomvula Dlamini'] },
  // the bottom line is under the leaves until chapter 4 clears them
  plantsign: { when: (s) => s.flags.vinesCleared, lines: ['导览牌最下面一行小字：', 'Campus plant guide · drawn by Soo-ah Han'], names: ['Soo-ah Han'] },
  // third batch: the B23 2F office
  fridgenote: { lines: ['冰箱门上的便签：', 'whoever took my bento: I know.', '— Haruka Nishimura'], names: ['Haruka Nishimura'] },
  snackrota: { lines: ['白板旁的零食轮值表：', 'STANDUP SNACKS', 'Mon  Karthik Subramanian', 'Tue  Wenjing Zhao', 'Wed  Linh Pham', 'Thu  (nobody)', 'Fri  Kenji (sorry)'], names: ['Karthik Subramanian', 'Wenjing Zhao', 'Linh Pham'] },
  planttag: { lines: ['枯掉的绿植上插着一张牌：', 'please water. Jiho Seo is on leave until', '(never mind)'], names: ['Jiho Seo'] },
  tabsspaces: { lines: ['白板角落，三种笔迹：', 'tabs. — Sneha Kulkarni', 'spaces. — Yu-ting Hsieh', "the agents don't care. — the agents"], names: ['Sneha Kulkarni', 'Yu-ting Hsieh'] },
  trophy: { lines: ['架子上一个小奖杯：', 'MOST LGTMs 2031', 'Haoran Sun'], names: ['Haoran Sun'] },
  hotpotnote: { lines: ['显示器边框上的便签：', 'Quang Huynh owes this team hotpot.', '— everyone'], names: ['Quang Huynh'] },
  bookedplate: { lines: ['小会议室门口的预订牌：', 'BOOKED: Divya Menon', 'recurring · forever'], names: ['Divya Menon'] },
  mahjong: { lines: ['桌子底下一个麻将盒：', 'Friday 5 pm. bring cash.', '— Jiayi Tang'], names: ['Jiayi Tang'] },
  sparebadge: { lines: ['挂钩上一张备用工牌：', 'SPARE BADGE · Minseo Kwon', '(lost: 4 times)'], names: ['Minseo Kwon'] },
  // user 12-19: the two scribbles on the billboard's screen (BillboardFable spray()); Yao's thought approved by the user
  billboard: { lines: ['广告牌上，有人在角落里用喷漆补了两句：', 'KP was here. thanks PA!', 'Personalization is the most important OKR - GY', '四百亿个 agent 盯着这块牌子，只有这两个人在上面乱涂。这才叫 personalized。'], names: ['KP', 'GY'] },
}
// the egg's own art (gagTextures EGG_ARTS / name*): the close-up shows it (user 12-13: the real
// thing, not re-typed). Eggs without one show their text as print.
export const EGG_ART = {
  rvposter: 'eggRvPoster', rangerlog: 'eggRangerLog', rvvest: 'eggVest', boothkey: 'eggBoothKey', shuttlebench: 'eggBench',
  northbench: 'eggNorthBench', wifinotice: 'eggWifi', techjar: 'eggTechJar', swimbook: 'eggSwim', printer: 'eggPrinter',
  firewarden: 'eggWarden', heightmarks: 'eggHeight', cabletag: 'eggCable', pineribbon: 'eggRibbon', fridgenote: 'eggFridge',
  snackrota: 'eggSnacks', planttag: 'eggPlant', tabsspaces: 'eggTabs', trophy: 'eggTrophy', hotpotnote: 'eggHotpot',
  bookedplate: 'eggBooked', mahjong: 'eggMahjong', sparebadge: 'eggBadge', shuttlesign: 'nameShuttle', boothboard: 'nameDuty',
  myrtleplaque: 'nameBrass', frontdesk: 'nameDesk', bikebell: 'nameBell', bridgeglass: 'nameScratch', b24stone: 'nameStone',
  screenladder: 'nameAV', mug: 'nameMug', rack7: 'nameRack', parkingspot: 'eggParking', launchposter: 'hvPoster',
}
// handwritten with no art of their own: these keep the handwriting
const EGG_HAND = new Set(['flamingo', 'guestbook'])
// seen from afar (the billboard, user 12-19): no thing in hand, so the ordinary dark popup
const EGG_PLAIN = new Set(['billboard'])
export const eggStyle = (id) => (EGG_PLAIN.has(id) ? null : EGG_HAND.has(id) ? 'note' : 'print')

export const EGG_PROMPTS = {
  shuttlesign: '看站牌', boothboard: '看值班板', myrtleplaque: '看小铜牌', frontdesk: '看桌牌', bikebell: '看车铃',
  hrbinder: '看活页夹', boothkey: '看钥匙盒', rangerlog: '看登记本', bridgeglass: '看扶手上的字', b24stone: '看那块石头', screenladder: '看检修梯', mug: '看马克杯', rack7: '看标签', b22sign: '看指示牌',
  rvposter: '看海报', shuttlebench: '看长椅', wifinotice: '看告示', techjar: '看罐子', launchposter: '看海报',
  firewarden: '看责任牌', heightmarks: '看墙上的铅笔线', cabletag: '看网线标签', parkingspot: '看车位', pineribbon: '看布条',
  fridgenote: '看冰箱', snackrota: '看轮值表', planttag: '看那盆植物', tabsspaces: '看白板角落', trophy: '看奖杯', hotpotnote: '看便签',
  bookedplate: '看预订牌', mahjong: '看麻将盒', sparebadge: '看工牌', billboard: '看广告牌',
}

// copy an egg's names (once); returns the popup lines to add, or null
export function eggLines(id) {
  const e = EGGS[id]
  if (!e || G().flags['egg_' + id] || (e.when && !e.when(G()))) return null
  return e
}
export function takeEgg(id) {
  const e = EGGS[id]
  if (!e || !G().hasPrism) return 0
  const n = gain(e.names, id)
  G().flag('egg_' + id)
  return n
}

// Record names; returns how many are new. Nothing is recorded before the Prismbook is picked up
// (Shuyang 12-07): the spot can be read, and read again later to record it.
export function gain(names, from) {
  if (!G().hasPrism) return 0
  const before = G().names.length
  for (const n of names) G().addName(n, from)
  return G().names.length - before
}
// the line after a name spot (Shuyang 12-07: not "抄下来了"); nothing when nothing was new
export const gotLine = (n) => (n > 0 ? (G().lang === 'en' ? `(${n} name${n > 1 ? 's' : ''}, saved in the Prismbook.)` : `（得到 ${n} 个名字，记在 Prismbook 里了。）`) : null)

// every name copied goes on the Names page at once (also mid-chapter, before any save)
useGame.subscribe((s, prev) => {
  if (s.names !== prev.names) for (const n of s.names) remember(n.name)
})

// 17 → 十七
export function zhNum(n) {
  const d = '零一二三四五六七八九'
  if (n < 10) return d[n]
  if (n < 20) return '十' + (n % 10 ? d[n % 10] : '')
  return d[Math.floor(n / 10)] + '十' + (n % 10 ? d[n % 10] : '')
}
