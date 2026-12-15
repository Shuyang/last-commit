// 第一章 · 新人 (docs/script/ch1-baodao.md)
import { G } from '../store.js'
import { cp, isNewGame, setupChapter } from '../run.js'
import { arrive, caption, card, introType, clearTarget, fade, hint, irc, objective, popup, reach, setTarget, sleep, teleport, things, unwant, waitFor, waitUse } from '../director.js'
import { player } from '../events.js'
import { block, blockEn, examine, hasEn, ircNodes } from '../../story/script.js'
import { liveStatus } from '../irc.js'
import { buildColliders, DEFAULT_APS, SOLAR_PATH } from '../../world/layout.js'
import { TREES } from '../../world/vegetation.js'
import { sightBlocked } from '../nav.js'
import { RESERVED } from '../shell.js'
import { gain, gotLine } from '../names.js'
import { closeLid, lieDown, openLid, pick, sitOnRvBed } from './common.js'
import { DROP, dropLook, dropTime, SUPPLY_BOX } from '../../world/SupplyDrone.jsx'
import { sfx } from '../audio.js'

// 1-5 (script 12-06): a few seconds after the bot's checklist Dimitri says hello, then naps.
// Played while the Prismbook is still open on first boot; if it was closed first, at the next
// open with signal. 1-8 never starts on top of it.
let introRun = null
function dimitriIntro() {
  if (G().flags.dimitriIntro) return null
  return (introRun ||= (async () => {
    while (!(G().lid && G().signal > 0 && G().tab !== 'term')) {
      if (G().flags.dimitriIntro || G().chapter !== 1) return
      await waitFor('tick')
    }
    G().flag('dimitriIntro')
    await irc('1-5', { from: 3, silentWait: 15000 })
  })().finally(() => { introRun = null }))
}

const check = (i, note) => {
  const c = [...G().checklist]
  if (c[i]) c[i] = { ...c[i], done: true, note }
  G().set({ checklist: c })
}

export async function bootAndLdap() {
  G().set({ screen: 'boot', bootLines: [] })
  const push = (l) => G().set({ bootLines: [...G().bootLines, l] })
  for (const l of block('1-5', 0).split('\n')) {
    // the battery / wifi lines show the live HUD values (user 12-09: boot screen 31% vs HUD 5%)
    const live = liveStatus(l.trim())
    if (live === '') continue
    push(live ?? l)
    await sleep(500)
  }
  await sleep(900)
  G().set({ screen: 'ldap', ldap: { value: 'yao', error: null } })
  const first = await waitFor('ldap')
  const taken = (n) => [`✗ username "${n}" is already taken.`, '  Per Logoog policy, usernames are never reused, even after deletion.', '  Try another:']
  // the prefill never offers the name that was just refused (EN retest 12-14c: typing "yaox" first got "yaox" back)
  const suggest = (no) => ['yaox', 'yaoxu', 'xyao', 'yxu'].find((n) => n !== no && n !== first && !RESERVED.has(n))
  G().set({ ldap: { value: suggest(first), error: taken(first) } })
  let second
  while (true) {
    second = await waitFor('ldap')
    // the people in the story have theirs already (usernames are company-wide, never reused)
    if (second !== first && !RESERVED.has(second.toLowerCase())) break
    G().set({ ldap: { value: suggest(second), error: taken(second) } })
  }
  G().set({ firstNick: first, nick: second, screen: 'boot', bootLines: [`✓ Welcome, ${second}.`, '  Your username has been created. It will always be yours.', ''] })
  await sleep(1800)
  for (const l of ['connecting to irc.campus.logoog.internal ...', 'joined #campus-watch', `topic: ${G().topic}`]) {
    push(l)
    await sleep(700)
  }
  await sleep(800)
  G().set({ screen: 'main', tab: 'irc' })
  G().addMessage({ kind: 'sys', text: `topic: ${G().topic}` })
}

// The roof repair has no fixed order (Shuyang 12-06): the panel, the wire and the tape
// can be done in any order, before or after looking at the Prismbook. The work itself is
// in the things' onUse (things.js); this only keeps the objective and compass current.
// Item flags survive a quit (run.js ITEM_FLAGS), so Continue skips what's done.
function repairStep() {
  const f = G().flags
  const parts = []
  if (!f.panelClean) parts.push({ id: 'panel', text: '擦掉太阳能板上的灰' })
  if (f.cableFixed) return parts
  if (!f.wireSeen) parts.push({ id: 'wire', text: '看看车顶的线' })
  else if (!f.tapeTaken) parts.push({ id: 'rvdrawer', text: '车里的抽屉里有电工胶带' })
  else parts.push({ id: 'wire', text: G().where === 'roof' ? '用胶带把线接上' : '回到车顶，把线接上' })
  return parts
}

async function solarRepair() {
  const panel = things.get('panel')
  const wire = things.get('wire')
  panel.hold = (s) => !s.flags.panelClean
  wire.hold = (s) => !!s.flags.tapeTaken && !s.flags.cableFixed // just looking at the snapped cable is a plain E (user 12-07)
  let key = ''
  let mark = null
  let hinted = false
  while (!G().flags.cableFixed || !G().flags.panelClean) {
    const parts = repairStep()
    const k = parts.map((p) => p.id + p.text).join() + G().where
    if (k !== key) {
      key = k
      objective(parts.map((p) => p.text).join(' · '))
      if (!hinted && G().where !== 'roof' && !G().flags.panelClean && !G().flags.wireSeen) {
        hint('看看车顶。梯子在车尾，罗盘会指过去')
        hinted = true
      }
      clearTarget(mark)
      const t = things.get(parts[parts.length - 1].id)
      mark = setTarget(t.pos[0], t.pos[2], 'use', t.where || 'outside')
      // a drawer opened earlier but left with the tape: shut it, so the prompt is to take it
      if (parts.some((p) => p.id === 'rvdrawer') && G().flags.rvDrawer) G().flag('rvDrawer', false)
    }
    await waitFor('tick')
  }
  clearTarget(mark)
  panel.hold = wire.hold = false
  G().set({ charging: true })
}

let edgeTalking = false // 1-9 under way: the drone waits for it to end
async function edgeOfWifi() {
  // 1-9: optional, at the edge of the Wi-Fi on the walk home. Only on the way: once the supply
  // drone has come (1-9a) Yao is home, and the RV itself sits on the edge of the signal (Shuyang
  // 12-09: it played at the RV door after the drop)
  while (G().time === 'blue' && !G().drop && !G().flags.supplyDrop) {
    await waitFor('tick')
    const s = G()
    const home = Math.hypot(player.x - RV_DOOR[0], player.z - RV_DOOR[1]) < 28
    if (s.lid && s.signal === 1 && s.where === 'outside' && !home && G().screen === 'main') {
      edgeTalking = true
      try { await irc('1-9', { auto: false }) } finally { edgeTalking = false }
      return
    }
  }
}

// 1-9a (Shuyang 12-09): on the way back to the RV the day's supply drone comes in over the van,
// winches the box down by the door and leaves. Only lock the camera once the landing is in view.
const RV_DOOR = [-43.7, 26.0]
// "go straight back" lands here, outside on the trail at the lot entrance, facing the RV: never
// inside, or the drop would be missed
const LOT_VIEW = { pos: [-38.6, 17.6], yaw: 146 }
const STEP_BACK = [-35.4, 24.2] // out in the lot, ~6 m east of the doorstep, clear of the awning

// The 20 m approach circle extends behind B25. Check both sides of the descent so the
// whole parcel clears the corner before we stop the player and turn their head.
const dropWalls = buildColliders(TREES).filter((c) => !c.thin)
function hasDropView() {
  const { x, z } = player
  if (G().where !== 'outside' || G().teleport || Math.hypot(x - RV_DOOR[0], z - RV_DOOR[1]) > 20) return false
  const [bx, bz] = SUPPLY_BOX
  const distance = Math.hypot(bx - x, bz - z)
  const offset = 0.6 / Math.max(distance, 1)
  const dx = (bz - z) * offset
  const dz = (x - bx) * offset
  return !sightBlocked(x, z, bx - dx, bz - dz, dropWalls) && !sightBlocked(x, z, bx + dx, bz + dz, dropWalls)
}

async function cutToLot() {
  await fade(1, 1200)
  G().set({ where: 'outside', floorY: 0, sitting: false, lying: false, lid: false, clock: '20:05' })
  teleport('outside', LOT_VIEW.pos, LOT_VIEW.yaw)
  await sleep(500)
  await fade(0, 1200)
}

async function supplyDrop() {
  if (G().flags.supplyDrop) return
  // inside the van when it comes (checked in from the RV): it's heard first, then go out and see
  if (G().where !== 'outside') {
    objective('外面有动静，出去看看')
    while (G().where !== 'outside') await waitFor('tick')
  }
  while (edgeTalking || G().popup || !hasDropView()) await waitFor('tick')
  objective('')
  if (G().lid) G().set({ lid: false })
  // right by the door (came out of the van): the awning would hide the drone overhead, so step
  // back into the lot first, facing the doorstep
  if (Math.hypot(player.x - SUPPLY_BOX[0], player.z - SUPPLY_BOX[1]) < 5) {
    G().set({ frozen: true, face: { at: [SUPPLY_BOX[0], 3, SUPPLY_BOX[1]], stand: STEP_BACK, glide: true, dur: 1.4, n: Math.random() } })
    await sleep(1500)
  }
  const drop = { t0: performance.now() }
  const now = () => dropTime(drop)
  G().set({ frozen: true, drop, zoom: 50, track: { at: () => dropLook(now()), speed: 2.2 } })
  const until = async (t) => { while (now() < t) await sleep(50) }
  await until(DROP.release)
  G().flag('supplyDrop')
  sfx('pickup')
  // the Prismbook gets the bot's notice even shut (1-9a): first line on screen, both in the channel
  irc('1-9a', { auto: true, speed: 3 })
  const first = ircNodes('1-9a').find((n) => n.type === 'irc')?.lines[0]?.text
  if (first) {
    const toast = 'ranger-bot' + (G().lang === 'en' ? ': ' : '：') + first
    G().set({ toast })
    setTimeout(() => G().toast === toast && G().set({ toast: null }), 4500)
  }
  await until(DROP.look)
  G().set({ frozen: false, track: null, zoom: null })
  until(DROP.gone + 0.5).then(() => G().set({ drop: null }))
  objective('打开门口的补给箱')
  const m = setTarget(SUPPLY_BOX[0], SUPPLY_BOX[1], 'use')
  await waitUse('supplybox')
  clearTarget(m)
}

export default async function chapter1() {
  setupChapter(1, {
    date: '2046-06-14', clock: '06:50', time: 'morning', battery: 0, hasPrism: false, prismOn: false, // flat: "按电源键。没有反应"
    charging: false, aps: { ...DEFAULT_APS }, bus: null, teleport: { pos: [0, 53], yaw: 0 }, fade: 1,
    flags: {}, names: [], notes: [], nick: 'yaox', firstNick: 'yao', dimitriHere: true, away: { dimitri: true },
  })
  if (cp(0)) {
    // 1-0 opening (script 12-07). User 12-07: no black screen and no shuttle: an empty shot comes
    // down from the sky while Yao's lines type out, and lands in Yao's own eyes outside the south gate.
    // New game only; chapter select and Continue start at the gate.
    if (isNewGame()) {
      const text = G().lang === 'en' && !hasEn('1-0') ? blockEn('1-0') || block('1-0', 0) : block('1-0', 0)
      const paras = text.split(/\n\s*\n/).map((c) => c.trim()).filter(Boolean)
      // about how long the typing takes, so the descent lands as the last line ends
      const secs = Math.max(20, paras.join('').length * 0.1 + paras.length * 1.6 + 2)
      const T = (k) => +(k * secs).toFixed(2)
      // the morning fog eats anything past ~80 m, so the shot starts low over the road, looking up
      G().set({ frozen: true, cinema: true, shot: { pos: [0, 32, 100], path: [
        [0.01, 0, 32, 100, 0, 52, 20],
        [T(0.35), 0, 30, 82, 0, 20, 0], // above the pines south of the road
        [T(0.65), 0, 22, 64, 0, 6, 20],
        [T(0.85), 0, 8, 56.5, 0, 2.5, 30], // over the road, then straight down to eye height
        [T(1), 0, 1.7, 53, 0, 1.7, 40], // the player's start: road outside the gate, facing it
      ] } })
      const t0 = performance.now()
      await fade(0, 2500)
      await introType(paras)
      // skipped ahead with Enter: let a short remainder play out, cut a long one through black
      const left = secs - (performance.now() - t0) / 1000
      if (left > 3) await fade(1, 700)
      else if (left > 0) await sleep(left * 1000)
      G().set({ shot: null, cinema: false, frozen: false, teleport: { pos: [0, 53], yaw: 0 } })
      if (G().fade > 0) fade(0, 900)
      await card('第一章 · 新人', '2046 年 6 月 14 日 · 星期四')
    } else {
      await card('第一章 · 新人', '2046 年 6 月 14 日 · 星期四')
      await fade(0, 1600)
    }

    // 1-2, 1-3
    objective('门卫亭的窗台上好像压着一张纸')
    await waitUse('note')
    G().set({ time: 'morning', clock: '07:30' })

  }
  if (cp(1)) {
    // 1-4 the RV
    objective('去 RV（园区西边的旧停车场，B25 旁边）')
    // straight up the ladder counts too
    const f0 = () => G().flags
    if (!f0().wireSeen && !f0().panelClean && !f0().used_1_rvprism) {
      const m = setTarget(things.get('rvdoor').pos[0], things.get('rvdoor').pos[2], 'go', 'outside')
      while (G().where !== 'rv' && G().where !== 'roof') await waitFor('tick')
      clearTarget(m)
    }
    // the Prismbook first if they came in through the door; the roof work can happen any time
    if (!f0().used_1_rvprism && G().where === 'rv') {
      objective('桌上是 Prismbook')
      const look = await Promise.race([
        waitUse('rvprism', '拿起 Prismbook', { replace: true }),
        (async () => { while (G().where === 'rv') await waitFor('tick') })(),
      ])
      if (look === 'rvprism') await popup(examine('1-4', '拿起 Prismbook'))
      else unwant('rvprism')
    }
    await solarRepair()

    objective('等它充一会儿电')
    // EN blind run: stuck on the roof for minutes looking for the way down
    if (G().where === 'roof') hint('先下车顶：梯子在车尾那头，走过去按 E。充到 5% 就能开机，可以坐到车里的床上等')
    else hint('充到 5% 就能开机。坐到车里的床上（按 E）可以直接等；出去走走也行，一会儿就好')
    const rvbed = things.get('rvbed')
    let waited = false
    const afternoon = () => {
      G().set({ time: 'day', clock: '16:40', battery: Math.max(G().battery, 31), timeEase: 0.2 })
      sleep(15000).then(() => G().time === 'day' && G().set({ timeEase: null }), () => {})
    }
    const sitWait = (async () => {
      await waitUse('rvbed', '坐下等', { replace: true })
      if (waited) return
      sitOnRvBed()
      await sleep(1500)
      // Dimitri sleeps in the afternoon and comes on in the evening: wait into the afternoon (12-06).
      // No black (user 12-15: a leftover of the old "afternoon" card): the light just eases over
      afternoon()
      await sleep(2500)
      G().set({ sitting: false })
    })()
    const walkWait = (async () => {
      // user 12-09: it boots at 5% (about 15 s on the panel), no fixed wait
      // 5% comes quickly now that it charges wherever the player is (EN re-check 12-15: the cut came
      // while still on the roof): wait until they are down, not reading, and have had a while to walk
      const t0 = Date.now()
      while (!waited && (G().battery < 5 || G().where === 'roof' || G().popup || Date.now() - t0 < 25000)) await waitFor('tick')
      if (waited) return
      // the same few hours as sitting on the bed (EN retest 12-14c: a bare 07:48 → 16:40 with 11%)
      waited = true
      unwant('rvbed')
      afternoon()
    })()
    await Promise.race([sitWait, walkWait])
    waited = true
    unwant('rvbed')
    objective('拿上 Prismbook')
    if (G().where !== 'rv') hint('回 RV 拿上 Prismbook')
    await waitUse('rvprism', '拿起 Prismbook', { replace: true })
    G().set({ hasPrism: true, prismOn: true })
    void rvbed

  }
  if (cp(2)) {
    // 1-5 first boot
    objective('打开 Prismbook')
    await openLid('按 B 打开 Prismbook，Esc 合上', 'open')
    objective('') // EN blind run: "Open the Prismbook" stayed up with it open
    await bootAndLdap()
    await irc('1-5', { to: 1 })
    G().set({
      checklist: [
        { text: 'Geek Square：记录喷泉状态', done: false },
        { text: 'B21：确认正门是否关闭', done: false },
        { text: '回到本频道打卡', done: false },
      ],
    })
    // Ian's note came along in the pocket: his name is the first one in the Prismbook (names.md)
    {
      const got = gain(['Ian C.'], '门卫亭的便签')
      if (got) {
        G().set({ toast: gotLine(got) })
        setTimeout(() => G().toast === gotLine(got) && G().set({ toast: null }), 3500)
      }
    }
    // Dimitri wakes up for the new name in the channel (only if the lid is still open)
    await sleep(3500)
    if (G().lid) await dimitriIntro()
    hint('可以在输入框里打字。合上 Prismbook，去完成清单。Prismbook 合着的时候收得到消息，回不了话。')
    objective('合上 Prismbook（Esc），去完成清单')
    await closeLid()

  }
  if (cp(3)) {
    // 1-6, 1-7
    dimitriIntro() // closed before he spoke: he speaks at the next open
    // the objective drops each item as it's done
    const left = ['检查广场喷泉', '检查 B21 正门']
    const show = () => objective(left.length ? left.join(' · ') : '')
    const done = (x) => { left.splice(left.indexOf(x), 1); show() }
    show()
    // B21 first, so the compass ends up on the fountain: nearer, and listed first (playtest)
    await Promise.all([
      (async () => {
        await waitUse('b21door', null, { early: true })
        check(1, '关闭。没锁。门后有东西。')
        done('检查 B21 正门')
      })(),
      (async () => {
        await waitUse(['tree', 'coins'], '看看喷泉', { early: true })
        // the checklist item is the fountain: say what got noted (testers: it ticked off on "看树" alone)
        await popup(['（记下了：喷泉不喷了，池子里长了一棵树。）'])
        check(0)
        done('检查广场喷泉')
      })(),
    ])

  }
  if (cp(4)) {
    // 1-8 meeting Dimitri
    // not said yet: skip it (never after the evening talk); being said: let him finish
    G().flag('dimitriIntro')
    if (introRun) await introRun
    // check in from wherever there is signal (testers were sent back to the RV with full Wi-Fi)
    // he said "傍晚再说": the afternoon passes before the check-in (r26: he was back at 16:40,
    // then the clock jumped to 19:13 mid-chat)
    // user 12-07: no "Evening" card; the light just goes over to dusk, slowly, while you walk
    if (G().clock < '18:00' && !G().lid) {
      G().set({ clock: '18:40', time: 'dusk', timeEase: 0.2 })
      sleep(15000).then(() => G().time === 'dusk' && G().set({ timeEase: null }), () => {})
    }
    objective('打开 Prismbook（B），在频道里打卡：输入 !checkin，或直接按 Enter')
    if (G().signal <= 0) hint('这里没有信号。回广场附近再打卡。')
    G().set({ clock: '18:40', time: 'dusk' })
    await irc('1-8', { to: 1 })
    check(2)
    // the long first talk: the sky goes down while they talk (老季: "太阳都被我说下去了")
    G().set({ timeEase: 0.05, time: 'blue' })
    let talking = true
    ;(async () => {
      let m = 18 * 60 + 40
      while (talking && m < 20 * 60 + 15) {
        await sleep(G().fastForward ? 300 : 3000)
        m += 3
        G().set({ clock: `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` })
      }
    })()
    await irc('1-8', { from: 1 })
    talking = false
    G().set({ clock: '20:15', timeEase: null })
    G().flag('dimitriMet') // ambient lines may start (ambient.md: ch1 only after 1-8)

  }
  if (cp(5)) {
    // 1-9 dusk
    // late enough that the garden lights read as a trail (testers: 19:40 was still bright gold)
    G().set({ time: 'blue' })
    objective('天快黑了，回 RV 吧')
    if (G().lid) await closeLid()
    // already at (or in) the van: nothing to go back for, the drone comes now
    while (G().teleport) await waitFor('tick')
    const atRv = G().where === 'rv' || G().where === 'roof' || hasDropView()
    const how = atRv ? 2 : await pick('回 RV 休息', ['直接回去', '自己走回去（沿着太阳能小灯，约 1 分钟）'])
    if (how === 2) {
      await supplyDrop()
    } else if (how === 0) {
      await cutToLot()
      await supplyDrop()
    } else {
      hint('信号只覆盖广场附近。走出范围，聊天就离线。')
      hint('地上的太阳能小灯会一路亮到 RV。')
      edgeOfWifi()
      // the compass follows the garden lights, a few ahead of the nearest one
      let done = false
      ;(async () => {
        let m = null
        await sleep(100) // after arrive('rv') has set its mark, so the light mark is on top
        let far = 0 // the trail only moves forward (blind run: the mark flipped between two lights)
        while (!done) {
          let near = 0
          let bd = Infinity
          SOLAR_PATH.forEach(([x, z], i) => {
            const d = Math.hypot(x - player.x, z - player.z)
            if (d < bd) { bd = d; near = i }
          })
          far = Math.max(far, near)
          // close to the RV: leave the compass on the RV door itself
          if (Math.hypot(player.x + 42.6, player.z - 26.6) < 18) break
          const [tx, tz] = SOLAR_PATH[Math.min(SOLAR_PATH.length - 1, far + 2)]
          if (!m || m.x !== tx) {
            clearTarget(m)
            m = setTarget(tx, tz, 'go')
            m.distTo = { x: -42.6, z: 26.6 } // the number counts down to the RV, not to the next light
          }
          if (far >= SOLAR_PATH.length - 2 || G().where === 'rv') break
          await sleep(500)
        }
        clearTarget(m)
      })()
      await supplyDrop()
      done = true
    }
    objective('进 RV 休息')

  }
  if (cp(6)) {
    // 1-10 night falls once Yao Xu is inside the RV
    if (G().where !== 'rv') await arrive('rv')
    objective('')
    await caption('窗外的天慢慢黑下来。', 2500)
    G().set({ time: 'night', clock: '21:30' })
    objective('到床上躺下')
    await waitUse('rvbed', '躺下', { replace: true })
    lieDown()
    objective('')
    await openLid()
    await irc('1-10')
    G().set({ inputLocked: G().battery < 20 ? 'battery low · input disabled' : 'night mode · input disabled', toast: null })
    await closeLid()
    // script 1-10 (eb368c2): crickets in the dark, then they stop; two or three seconds of quiet; one
    // far-off fox scream, sharp, almost human; then full black
    G().set({ inputLocked: null, insectsInDark: true })
    await fade(0.88, 2500)
    await sleep(3000)
    G().set({ hush: true })
    await sleep(2600)
    sfx('foxcry')
    await sleep(1900)
    await fade(1, 1400)
    await sleep(1200)
    G().set({ insectsInDark: false, hush: false })
    await card('第一章 完', null, 3200)
    G().set({ sitting: false, lying: false })
  }
}
