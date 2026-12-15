// 第三章 · 山火 (docs/script/ch3-xiguan.md)
import { G } from '../store.js'
import { cp, setupChapter } from '../run.js'
import { arrive, caption, card, clearTarget, fade, hint, irc, objective, play, popup, setTarget, sleep, things, montage, waitFor, waitUse } from '../director.js'
import { ircNodes } from '../../story/script.js'
import { DINO, ROOMS } from '../../world/layout.js'
import { closeLid, cutToRv, endChapter, goToBed, newDay, openLid, pick, RV_IN, sitOnCot, todo } from './common.js'
import { B23_STAIRS } from '../../world/StoryProps.jsx'

export default async function chapter3() {
  setupChapter(3, {
    // battery: a night on the RV charger
    date: '2046-07-04', battery: 100, fade: 1, where: 'rv', teleport: { pos: RV_IN, yaw: 90 },
    aps: { plaza1: 'on', plaza2: 'on', south: 'on', lot: 'on', b22: 'on', north: 'on', b23: 'on' },
    roomBlockers: { office: [{ minX: ROOMS.office.x + 7.2, maxX: ROOMS.office.x + 7.8, minZ: ROOMS.office.z + 3.2, maxZ: ROOMS.office.z + 5.8 }] },
  })
  G().flag('b23Open')
  G().flag('cabinetMoved', false)
  if (cp(0)) {
    await card('第三章 · 山火', '2046 年 7 月 4 日')
    await fade(0, 1400)

    // 3-1 B23 2F
    G().set({ clock: '08:10', time: 'morning' })
    await openLid('早上了')
    await irc('3-1')
    objective('去 B23 二楼，白板底下那一组桌子（B23 正门）')
    await closeLid()
    await arrive('office')
    // the arrival is the top of the stairs: say so, and face the cabinet (playtest: dropped into the
    // office with "push the cabinet on the stairs" and nothing in view)
    if (!G().flags.cabinetMoved) {
      // it lies flat, below eye level: look down at it
      G().set({ face: { at: [ROOMS.office.x + 7.0, 0.9, ROOMS.office.z + 4.5], stand: null, n: Math.random() } })
      await sleep(500)
      await popup(['楼梯口横着一个倒下的文件柜，把路堵住了。'])
      hint('文件柜就在面前。按住 E 推开')
      await waitFor('tick', () => G().flags.cabinetMoved)
    }
    // desks first: the night chat is about what's on them (playtest: the objective jumped to the
    // printer after 30 s, and the night chat then quoted things never seen)
    const DESK_IDS = ['strawhat', 'drumsticks', 'swimbook', 'badge', 'keyboard', 'desk6']
    const seen = () => DESK_IDS.filter((d) => G().flags['desk_' + d]).length
    objective('看看白板底下那一组桌子')
    const dm = setTarget(ROOMS.office.x - 3.4, ROOMS.office.z + 0.1, 'use', 'office') // the team's desk block, inner side by the slide (visuals 8160363)
    await waitFor('tick', () => seen() > 0)
    clearTarget(dm)
    objective('再看看别的桌子。会议桌后面的打印机里好像卡着一张纸')
    hint('打印机在东边，会议桌后面，靠着隔板')
    let printed = false
    ;(async () => {
      while (!printed && seen() < 5) await waitFor('tick')
      if (!printed) hint('会议桌后面、隔板旁边的打印机里好像卡着一张纸')
    })()
    await waitUse('printer', '看打印机', { early: true })
    printed = true
    // the night chat quotes the TODO note and the "—Asha" on the birthday card: see both before leaving
    // the night chat (3-2a) talks about all of them in one go: see every desk first (12-06)
    const DESK_NAMES = { strawhat: '草帽', drumsticks: '鼓槌', swimbook: '游泳教材', badge: '工牌', keyboard: '键盘' }
    const left = []
    for (const [k, v] of Object.entries(DESK_NAMES)) if (!G().flags['desk_' + k]) left.push(v)
    if (!G().flags.desk_desk6) left.push('窗边第六张桌子')
    if (!G().flags.cardNames) left.push('显示器底下的生日卡')
    if (left.length) {
      const t = todo(left, '走之前再看看：')
      // the compass shows the next one (playtest: the card had no marker)
      const bc = things.get('bdaycard')
      const cm = !G().flags.cardNames && bc ? setTarget(bc.pos[0], bc.pos[2], 'use', 'office') : null
      // every item left gets a mark (EN blind run: the badge took 15 min to find)
      const dms = Object.fromEntries(Object.keys(DESK_NAMES).filter((k) => !G().flags['desk_' + k]).map((k) => {
        const th = things.get(k)
        return [k, th ? setTarget(th.pos[0], th.pos[2], 'use', th.where || 'office') : null]
      }))
      const dk = things.get('desk6')
      const dm6 = !G().flags.desk_desk6 && dk ? setTarget(dk.pos[0], dk.pos[2], 'use', 'office') : null
      await Promise.all([
        ...Object.entries(DESK_NAMES).map(([k, v]) => (G().flags['desk_' + k] ? null : waitFor('tick', () => G().flags['desk_' + k]).then(() => { t.done(v); clearTarget(dms[k]) }))),
        G().flags.desk_desk6 ? null : waitFor('tick', () => G().flags.desk_desk6).then(() => { t.done('窗边第六张桌子'); clearTarget(dm6) }),
        G().flags.cardNames ? null : waitFor('tick', () => G().flags.cardNames).then(() => { t.done('显示器底下的生日卡'); clearTarget(cm) }),
      ])
      clearTarget(dm6)
      Object.values(dms).forEach(clearTarget)
    }
    objective('')
    // let the last popup ("获得 N 个名字") close before the cut (playtest: it sat over the night card)
    await waitFor('tick', () => !G().popup)
    // r26: the last desk hard-cut to the RV. Ask, like ch1/ch2
    const how = await pick('回 RV', ['直接回去', '再待一会儿，自己走回去'])
    if (how === 1) {
      objective('回 RV（不急）')
      await arrive('rv')
      objective('')
    }
    await fade(1, 900)

  }
  if (cp(1, { dark: true })) {
    // 3-2 the old team: no walk back, cut to that night in the RV
    await cutToRv({ label: '那天晚上', time: 'night', clock: '20:10' })
    await openLid('晚上了。问问老季')
    objective('')
    // 3-2a the desks as a menu again (Shuyang 12-07): pick an item, hear about it, the menu comes
    // back without it; 「不问了」 appears once the badge (E) has been asked; then 3-2 (the printer)
    const a = ircNodes('3-2a')
    const menu = a.find((n) => n.type === 'choice')
    await play(a.filter((n) => n.type === 'irc' && a.indexOf(n) < a.indexOf(menu)))
    const asked = new Set()
    while (menu && asked.size < menu.options.length) {
      // F ("you've told me about five", ends on Kenji's drum solo) only once the other five are asked (EN run 12-14)
      const left = menu.options.filter((o) => !asked.has(o.key) && (o.key !== 'F' || menu.options.every((x) => x.key === 'F' || asked.has(x.key))))
      const stop = asked.has('E') ? [{ key: 'STOP', text: '（不问了）' }] : []
      const [k] = await play([{ ...menu, options: [...left, ...stop], branches: { ...menu.branches, STOP: [] } }], { silentWait: 300 })
      if (k === 'STOP') break
      asked.add(k)
    }
    await play(a.filter((n) => n.type === 'irc' && a.indexOf(n) > a.indexOf(menu)))
    await play(ircNodes('3-2'))
    await closeLid()
    await goToBed('躺下休息')
    await fade(1, 1500)

  }
  if (cp(2, { dark: true })) {
    // 3-3a six evenings (script 12-14: the book night is gone, the fourth is the night of Asha's dinner): a shot, the chat typed over it, the bot's
    // air report as the first line; smoke 0 → 3.5; APs go yellow on the fourth night
    const n = ircNodes('3-3a')
    G().flag('supplyOpenKey', '2046-07-17') // 07/17's box opened and left (the dinner night's shot)
    const yellow = (ids) => Object.fromEntries(Object.entries(G().aps).map(([k, v]) => [k, ids.includes(k) ? 'yellow' : v]))
    await montage([
      { nodes: [n[0]], date: '2046-07-06', clock: '21:10', shot: { pos: [-40.5, 1.5, 30.5], look: [-44, 1.2, 26], drift: [0.02, 0, -0.03] }, patch: { time: 'night', smoke: 0 } },
      { nodes: [n[1]], date: '2046-07-10', clock: '19:40', shot: { pos: [-6, 1.5, 8], look: [0, 2, 0], drift: [0.06, 0, 0] }, patch: { time: 'dusk', smoke: 1 } },
      { nodes: [n[2]], date: '2046-07-15', clock: '18:30', shot: { pos: [1, 1.7, 6], look: [0, 5, -28], drift: [0, 0, -0.05] } /* the fountain tree; the old spot had two trunks across the frame (EN run 12-14) */, patch: { time: 'dusk', smoke: 2 } },
      // the night of Asha's dinner (07/17): the RV door in the smoke, that day's supply box open on the step,
      // the meal in it untouched (flags.supplyOpenKey = 07/17, set below)
      { nodes: [n[3]], date: '2046-07-17', clock: '20:40', shot: { pos: [-40.0, 1.25, 27.9], look: [-41.1, 0.4, 26.0], drift: [-0.006, 0.003, -0.008] }, patch: { time: 'dusk', smoke: 2.5 } },
      { nodes: [n[4]], date: '2046-07-19', clock: '17:50', shot: { pos: [19.5, 3.4, -1.4], look: [17, 3.2, -3.6], drift: [0.03, 0, 0.03] }, patch: { time: 'day', smoke: 3, aps: yellow(['b22', 'north', 'south']) } }, // never 'lot': see RV_AP
      { nodes: [n[5]], date: '2046-07-22', clock: '19:20', shot: { pos: [DINO.x - 9, 1.4, DINO.z + 7], look: [DINO.x, 4, DINO.z], drift: [0.1, 0, 0] }, patch: { time: 'dusk', smoke: 3.5 } },
    ], { title: '之后的三个星期' })

  }
  if (cp(3, { dark: true })) {
    // 3-4 shelter
    await newDay({ date: '2046-07-24', label: '7 月 24 日 · 傍晚', clock: '18:40', time: 'dusk', patch: { smoke: 4, battery: 34 } })
    await caption('天上落灰。烟从窗缝和通风口里灌进来。', 3500)
    // 3-4 is set in the RV (the bot's shelter alert arrives there). The RV keeps its AP through the smoke
    // (layout RV_AP; user 12-11: "no signal in the RV after the smoke" came back three times because this
    // loop papered over a dead RV instead of fixing the AP). The loop stays as a fallback only: no
    // signal → say so and point at the plaza; signal → the message cue.
    let m = null
    while (!(G().lid && G().signal > 0)) {
      const s = G()
      if (s.signal === 0 && !m) {
        objective('这里没信号了。去广场或 B23 附近，再打开 Prismbook')
        m = setTarget(0, 2, 'go', 'outside')
        s.set({ lidCue: null })
      } else if (s.signal > 0 && m) {
        clearTarget(m)
        m = null
        objective('')
      }
      if (G().signal > 0 && !G().lid && G().lidCue !== 'msg') G().set({ lidCue: 'msg' })
      await waitFor('tick')
    }
    if (m) clearTarget(m)
    objective('')
    G().set({ lidCue: null, tab: 'irc' })
    await irc('3-4')
    G().flag('basementOpen')

  }
  if (cp(4)) {
    // 3-5 the door
    objective('去 B23 东侧楼梯，下到底，把 Prismbook 贴在门边的读卡器上')
    await closeLid()
    // EN blind run: the objective still said "hold it to the reader" after the reader went green
    let inBase = false
    waitFor('tick', () => inBase || G().flags.badged).then(() => {
      if (!inBase) objective('读卡器绿了。推开楼梯底下的门')
    })
    await arrive('basement')
    inBase = true
    objective('')
    G().set({ time: 'night', clock: '20:30' }) // night falls while Yao Xu is underground
    // once only (r26: Continue replayed it)
    if (!G().flags.basementSeen) await popup(['凉的空气。风扇的声音一下子变大。', '一排机柜，全黑。最里面靠墙是一张折叠床，床上叠着一条毯子。', '床边一张小桌子，桌上一点绿光，一秒亮，一秒灭。'])
    G().flag('basementSeen')
    objective('看看折叠床边那台台式机')
    await waitUse('tower', '看显示器', { early: true })
    objective('坐在折叠床上')
    await waitUse('cot', '坐下', { replace: true })
    sitOnCot()
    objective('') // EN run 12-14: it stayed up while sitting
    G().flag('basementWired')
    await sleep(1300)
    await openLid()
    await irc('3-5')
    // hold on the fan noise; the chapter ends when the lid closes (playtest: Enter-skipping the
    // last lines jumped straight to the ch4 card)
    await sleep(3000)
    hint('风扇的声音。合上 Prismbook，睡一会儿')
    await Promise.race([closeLid(), sleep(25000)])
    G().set({ lidCue: null })
    await endChapter('第三章 完')
    G().set({ sitting: false, lying: false })
  }
}
