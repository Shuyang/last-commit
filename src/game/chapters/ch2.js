// 第二章 · 信号 (docs/script/ch2-xunyuan.md)
import { G } from '../store.js'
import { cp, setupChapter } from '../run.js'
import { arrive, caption, card, fade, hint, irc, near, objective, play, popup, reach, setTarget, clearTarget, sleep, teleport, things, montage, waitFor, waitUse, assign, usedSince } from '../director.js'
import { examine, ircNodes, miniGame } from '../../story/script.js'
import { parseLine } from '../../story/parse.js'
import { DINO, FE_KITCHEN as CAFE } from '../../world/layout.js'
import { player } from '../events.js'

// 2-6f: sitting in the middle of the north walk, back to the player, facing B23
const WALK_FOX = { pos: [0.2, -19.5], yaw: Math.PI, pose: 'sit', y: 0.05 }
import { check, checklist, closeLid, cutToRv, endChapter, goToBed, newDay, openLid, passClock, pick, RV_IN } from './common.js'

// 2-2b Fe's Kitchen (script d70bcd6): three short lid talks, any order, none required. Each plays
// once its spot has been looked at: the board (pets; leaves the question where D.'s photo went),
// the patio table (the breakfast), the card behind the glass (the photo, if the board asked for
// it, then the reservation). With all three told, the closing is added to the last one.
// ircNodes('2-2b'): 0 board, 1 table, 2 photo found, 3 reservation, 4 closing.
const SNAIL_GOAL = '食堂门口的板子。是不是那只蜗牛？'
const PHOTO_Q = 'D. 的照片去哪了？'
const PHOTO_GOAL = 'D. 的照片去哪了？在食堂附近找找'
const CAFE_TABLE_GOAL = '门口露台上还有一张桌子，看看'
const CAFE_CARD_GOAL = '玻璃门里面好像立着一张卡片，凑近看看'
function cafeDue() {
  const f = G().flags
  if (f.cafeDone || f.cafeTalk) return [] // cafeTalk: a save from the one-chat version
  const due = []
  if (f.boardRead && !f.talkBoard) due.push('board')
  if (f.tableSeen && !f.talkTable) due.push('table')
  if (f.cardRead && !f.photoFound && (f.talkBoard || f.boardRead)) due.push('photo') // after the board talk, even in the same go
  if (f.cardRead && !f.talkCard) due.push('card')
  return due
}
async function cafeTalk() {
  const goal = G().objective
  objective('告诉老季')
  await openLid()
  objective('')
  const n = ircNodes('2-2b')
  for (const k of cafeDue()) {
    const f = G().flags
    // order (user 12-14): a board talk after the card was read says the photo was seen inside. Variants
    // are appended blocks: ircNodes 5 board with the photo already seen (replaces 0 + 2), 6 table and 7
    // reservation for the first talk. Since ad9e226 (user: Asha is named in ch1) 6/7 read like 1/3,
    // with no "我们组的 Asha"; the branching is kept so the script can make them differ again.
    const named = f.talkBoard || f.talkTable || f.talkCard
    if (k === 'board') {
      if (f.cardRead && n[5]) {
        await play([n[5]])
        G().flag('photoFound')
      } else await play([n[0]])
      // the leftover sticker (补投一票): Dimitri's line for whoever got it, after "tell me"
      const v = miniGame('2-2b', '【小游戏 · 补投一票】').rows.find((r) => r.key.replace(/\W/g, '').toLowerCase() === f.petVote)
      if (v) await play([{ type: 'irc', lines: v.cells[0].map(parseLine) }])
      G().flag('talkBoard')
      if (!G().flags.photoFound) G().note(PHOTO_Q)
    } else if (k === 'table') {
      await play([!named && n[6] ? n[6] : n[1]])
      G().flag('talkTable')
    } else if (k === 'photo' && f.talkBoard && !f.photoFound) {
      await play([n[2]])
      G().flag('photoFound')
      G().set({ notes: G().notes.filter((x) => x !== PHOTO_Q) })
    } else if (k === 'card') {
      await play([!named && n[7] ? n[7] : n[3]])
      G().flag('talkCard')
    }
  }
  const f = G().flags
  if (f.talkBoard && f.talkTable && f.talkCard) {
    await play([n[4]])
    G().flag('cafeDone')
  }
  objective((goal === SNAIL_GOAL && f.talkBoard) || (goal === PHOTO_GOAL && f.photoFound) ? '' : goal)
}
// wait for p, telling Dimitri about the cafe whenever something there was just looked at
async function withCafe(p) {
  let done = false
  let val
  p.then((v) => { done = true; val = v }, () => {})
  while (true) {
    const due = waitFor('tick', () => cafeDue().length > 0)
    due.catch(() => {})
    await Promise.race([p, due])
    if (done) return val
    await cafeTalk()
  }
}

export default async function chapter2() {
  setupChapter(2, { date: '2046-06-15', battery: 100, // charged overnight in the RV (testers: dropped to 72 under a ⚡)
    fade: 1, where: 'rv', teleport: { pos: RV_IN, yaw: 90 } })
  if (cp(0)) {
    await card('第二章 · 信号', '2046 年 6 月 15 日')
    await fade(0, 1400)

    // 2-1 which pole
    // 09:30, full daylight (playtest: 07:40 'morning' read as dusk, and Dimitri sleeps afternoons, not mornings)
    G().set({ clock: '09:30', time: 'day' })
    checklist('恐龙：确认结构稳定')
    assign('dino') // the bot's list hands out the dinosaur check now: looks from here on count
    objective('早上了。打开 Prismbook（B），看看今天的安排')
    await openLid('早上了')
    objective('')
    await irc('2-1')
    // the lamp job comes from this chat: put it on the list too (playtest: list said dinosaur, objective said lamp)
    checklist('B22 那条路的第二根路灯：修好 Wi-Fi', '恐龙：确认结构稳定')
    await sleep(600)

  }
  if (cp(1)) {
    // 2-2 the AP
    objective('广场往东，通 B22 那条路的第二根路灯')
    await closeLid()
    const box = things.get('ap22')
    // the spare fuse from the fallen lamp may already be in a pocket (any order works)
    if (!G().flags.ap22Opened) {
      await waitUse('ap22', '打开保险丝盒', { replace: true })
      G().flag('ap22Opened')
      await popup(['保险丝盒果然没锁。', '里面有一只干掉的蜗牛和一根烧黑的保险丝。', '蜗牛壳上有一道白，很显眼。', G().flags.fuseTaken ? '正好身上有一根，刚从倒掉的那根路灯上拆的。' : '身上没有保险丝。'])
    }
    if (!G().flags.fuseTaken) {
      objective('旁边倒在地上的那根路灯，杆子底部的检修口里也有保险丝')
      hint('旁边有一根倒掉的路灯')
      await waitUse('fallenfuse', '拆下保险丝', { replace: true })
      G().flag('fuseTaken')
      await popup(['倒掉的路灯，杆子底部的检修口里，保险丝是好的。拆下来了。'])
    }
    objective('把保险丝装回第二根路灯')
    box.hold = 1.2
    await waitUse('ap22', '装上保险丝', { replace: true })
    box.hold = false
    G().setAp('b22', 'yellow')
    await sleep(900)
    G().setAp('b22', 'on')
    check(0)
    G().set({ clock: '10:40' })
    await caption('盒子上的小灯先黄后绿。路灯白天不亮，但 Wi-Fi 多了一格。', 3500)
    objective('告诉老季')
    await openLid()
    await irc('2-2')

  }
  if (cp(2)) {
    // 2-2b: Dimitri sent Yao to the board by the cafeteria door. The three spots (board, card behind the
    // glass, patio table) go in any order, but all three come before the dinosaur (user 12-14: the
    // objective jumped to the dinosaur with the table not looked at). Whatever is left is pointed at.
    await closeLid()
    const f2 = () => G().flags
    const next = () => {
      const f = f2()
      if (f.cafeDone || f.cafeTalk) return null
      if (!f.boardRead) return 'board'
      if (!f.cardRead) return 'card'
      if (!f.tableSeen) return 'table'
      return null // all three seen: withCafe has told Dimitri (the closing follows the last talk)
    }
    for (let k = next(); k; k = next()) {
      const photoQ = f2().talkBoard && !f2().photoFound
      objective(k === 'board' ? SNAIL_GOAL : k === 'card' ? (photoQ ? PHOTO_GOAL : CAFE_CARD_GOAL) : CAFE_TABLE_GOAL)
      const at = k === 'board' ? CAFE.board : k === 'card' ? CAFE.door : CAFE.table
      const m = setTarget(at[0], at[2], 'use')
      await withCafe(waitFor('tick', () => next() !== k || (k === 'card' && photoQ !== (f2().talkBoard && !f2().photoFound))))
      clearTarget(m)
      await closeLid()
    }
    // the last spot's talk (and the closing) may still be due
    while (cafeDue().length) { await cafeTalk(); await closeLid() }
    // 2-3 the dinosaur
    // looked at the dinosaur already today (user 12-07: went there before the lamp, then was sent
    // back): what's been read counts, and with both read there's no walk back at all
    const seen = (id) => usedSince(id, 'dino')
    const before = seen('signatures') || seen('plaque')
    if (!before) objective('去 B22 和 B23 中间的院子，看看恐龙')
    await closeLid()
    if (before) await caption('恐龙上午已经去看过了。', 2600)
    else await withCafe(reach(DINO.x, DINO.z, 9))
    // the pedestal's back is where the story is; say so (playtest: looking at the skeleton didn't count)
    if (!seen('signatures')) {
      objective('台座背面好像写满了签名，绕过去看看')
      hint('绕到台座背面')
    } else if (!seen('plaque')) objective('台座正面还有一块铭牌，看看')
    // the front plaque too: the chat quotes it (r26: "铭牌我看了" though it was never read)
    const need = new Set(['signatures', 'plaque'])
    while (need.size) {
      need.delete(await withCafe(waitUse([...need], null, { early: true, since: 'dino' })))
      if (need.has('plaque')) objective('台座正面还有一块铭牌，看看')
      else if (need.has('signatures')) objective('台座背面好像写满了签名，绕过去看看')
    }
    check(G().checklist.length > 1 ? 1 : 0)
    // "太阳偏西了" in 2-3: mid-afternoon, not noon (EN blind run: 12:10 on the clock)
    // EN run 12-14: the clock jumped 11:28 → 16:31 with no transition; a short fade covers the afternoon
    // user 12-19: the short black over it read as a glitch; the clock runs on instead (like ch5 noon, ch3 basement)
    G().set({ time: 'day', timeEase: 0.3 })
    if (G().clock < '16:30') await passClock('16:30', 5000)
    G().set({ timeEase: null })
    objective('跟老季说说那具恐龙骨架')
    await openLid()
    objective('')
    await irc('2-3')

  }
  if (cp(3)) {
    // 2-4 evening. r26: the cut came right after the dino chat; now the player may stay in the
    // yard a while (and walk back), or go straight back
    await closeLid()
    const how = await pick('回 RV', ['直接回去', '在院子里再待一会儿，自己走回去'])
    if (how === 1) {
      objective('回 RV（不急）')
      // the yard turns to evening while you stay (EN blind run: no time passed)
      G().set({ clock: '18:50', time: 'dusk', timeEase: 0.15 })
      await arrive('rv')
    }
    await cutToRv({ label: '傍晚', time: 'dusk', clock: '19:20' })
    await openLid()
    await irc('2-4')
    await closeLid()
    await goToBed('躺下休息')
    await fade(1, 1500)

  }
  if (cp(4, { dark: true })) {
    // 2-5a the two weeks in three beats (12-06 pacing pass): a shot, a short chat typed over it,
    // no day cards, no Enter per line; about 50 s
    const n = ircNodes('2-5a')
    // 6/17: close on the north AP box (its pole leans: tilt 0.12), the nest in it reads in a few seconds
    const NEST_SHOT = { pos: [-2.3, 4.15, -21.1], look: [-3.15, 3.4, -21.84], drift: [0.015, 0, -0.015] }
    // 6/21: from beside the tree, out over the box on the north rim to the open sky above B23
    const LUNCH_SHOT = { pos: [-0.7, 1.5, -1.2], look: [0.9, 2.0, -10], drift: [0.05, 0, 0] } // (visuals 12-14: the old spot had a fountain boulder against the lens)
    // 6/27: at the dinosaur's feet, looking up past it into the sunset cloud bank (SupplyDrone.jsx CloudBank)
    const SKY_SHOT = { pos: [DINO.x - 4.8, 0.7, DINO.z + 2.5], look: [DINO.x + 1, 7, DINO.z - 1.5], drift: [0.06, 0.02, 0] } // (visuals 12-15: at Old Dan's feet, clear of the footbridge and both eaves; CloudBank in SupplyDrone.jsx is aimed at this camera)
    await montage([
      // the nest in the open box, close enough to read in a few seconds; the light goes green as Yao closes it
      { nodes: [n[0]], date: '2046-06-17', clock: '10:40', shot: NEST_SHOT, patch: { time: 'day', nestShot: true }, later: [[9500, () => ({ nestShot: false, aps: { ...G().aps, north: 'on' } })]] },
      { nodes: [n[1]], date: '2046-06-21', clock: '12:20', shot: LUNCH_SHOT, patch: { time: 'day', nestShot: false, lunchShot: true, aps: { ...G().aps, north: 'on' } } }, // box open on the rim, a courier far off in the sky (SupplyDrone.jsx)
      { nodes: [n[2]], date: '2046-06-27', clock: '18:50', shot: SKY_SHOT, patch: { time: 'dusk', lunchShot: null, nestShot: null, cloudShot: true, aps: { ...G().aps, north: 'on', b23: 'on' } } },
    ], { title: '之后的两个星期' })
  }
  if (cp(5, { dark: true })) {
    // 2-6 afternoon: the crack, and a green light in the dark basement window
    // 6/29 starts on the north walk with B23 ahead (the walk from the RV had nothing in it);
    // a grey fox suns itself on the walk (2-6f) and trots off under the gantry toward the north wall
    await newDay({ date: '2046-06-29', label: '6 月 29 日 · 下午', clock: '15:00', time: 'day', where: 'outside', pos: [0.6, -9], yaw: 0, patch: { fox: WALK_FOX, flags: { ...G().flags, foxScripted: true } } })
    ;(async () => {
      while (G().fox === WALK_FOX && Math.hypot(player.x - WALK_FOX.pos[0], player.z - WALK_FOX.pos[1]) > 10) await sleep(200)
      if (G().fox !== WALK_FOX) return
      G().flag('foxSeen')
      G().set({ fox: { path: [WALK_FOX.pos, [0, -31], [9, -33.5], [23.5, -34], [23.5, -52]], speed: 2.0, rest: [40, 60], shy: 0 } })
      await sleep(13000)
      G().set({ fox: null, flags: { ...G().flags, foxScripted: false } })
    })()
    await openLid('老季发来了消息。按 B 打开 Prismbook')
    await irc('2-6')
    checklist('B23 北侧：记录外墙裂缝')
    await closeLid()
    objective('B23 北侧：记录外墙裂缝')
    await reach(10, -51, 6)
    objective('B23 北墙：找到那道裂缝，记录下来')
    // an actual crack on the wall and an E to record it (playtest: the text fired while running past)
    await waitUse('crack', '记录裂缝', { replace: true })
    check(0, '裂缝没有变宽。')
    await popup(['墙上一道裂缝从二楼窗台斜着往下走。', '和上次的照片比了比：裂缝没有变宽。'])
    objective('墙根下的通风窗里，有一点绿光')
    hint('就在裂缝正下方，墙根底下') // the crack ends on the vent well's sill (EN run 12-14: "look east" was wrong)
    await waitUse('vent', '走近通风窗', { replace: true })
    await popup(examine('2-6', '走近通风窗'))

  }
  if (cp(6)) {
    // 2-7 the locked door, same afternoon
    G().set({ clock: '16:10', time: 'day' })
    objective('地下室的门在哪？B23 东侧楼梯下面')
    await waitUse('b23stairs', '看门', { early: true })
    objective('楼梯间墙上贴着东西，看看')
    // both of them, in either order (pacing playtest: the reader alone moved the story on, roster unread)
    const need = new Set(['oncall', 'reader'])
    while (need.size) {
      need.delete(await waitUse([...need], null, { early: true }))
      if (need.has('oncall')) objective('墙上还贴着一张值班表，看看')
      else if (need.has('reader')) objective('门边还有一个读卡器，看看')
    }
    await sleep(500)

  }
  if (cp(7)) {
    // 2-8 right there at the top of the east stairs, still afternoon: ask Dimitri
    G().set({ time: 'day', clock: '16:20' }) // still afternoon: "下午四点就说明天见" is the point (12-06)
    objective('问问老季那张值班表和地下室的门')
    if (G().signal <= 0) hint('往楼梯口上面走两步，那里有信号')
    await openLid()
    objective('')
    // (Yao's fox line is no longer here: it plays as a closed-lid line when the fox is seen, ambient.js a-fox)
    await irc('2-8')
    await closeLid()
    // no walk back: fade to that night in the RV
    await cutToRv({ label: '那天晚上', time: 'night', clock: '22:10' })

  }
  if (cp(8)) {
    // 2-9 night in the RV: /whois alone
    G().set({ time: 'night', clock: '22:10' })
    if (G().where !== 'rv') teleport('rv', RV_IN, 90)
    // no new message here, so no "新消息" cue (playtest): just open it, and say how to end the night
    if (!G().lid) await openLid('睡前打开 Prismbook，查查老季是从哪儿连上来的', 'open') // EN blind run: the step read as empty
    hint('Prismbook 支持 IRC 命令。试试 /help 或 /whois。')
    // script 12-06: the night isn't empty. A note points at /whois; after 5 s a grey
    // '/whois dimitri' sits in the input (Tab takes it); the night ends once he's been looked up.
    G().note('他说他住在四十公里外。/whois 能看到一个人是从哪儿连上来的。')
    let t0 = performance.now()
    while (!G().flags.whoisDimitri) {
      if (!G().lid) {
        await openLid('睡前看一眼：/whois dimitri', 'open')
        t0 = performance.now() - 5000
      }
      if (performance.now() - t0 > 5000 && !G().ircGhost) G().set({ ircGhost: '/whois dimitri' })
      await waitFor('tick')
    }
    // the /whois hint has done its job: off the notes page (r26: it stayed there for good)
    G().set({ ircGhost: null, notes: G().notes.filter((n) => !n.includes('/whois')) })
    await sleep(3500)
    if (G().lid) {
      hint('睡吧。合上 Prismbook（Esc）')
      await closeLid()
    }
    await endChapter('第二章 完')
  }
}
