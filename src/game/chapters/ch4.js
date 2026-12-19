// 第四章 · 沉默 (docs/script/ch4-zuihoudetijiao.md)
import { G } from '../store.js'
import { carryBattery, cp, setupChapter } from '../run.js'
import { arrive, caption, card, closeUp, fade, hint, irc, objective, popup, sleep, things, montage, unwant, waitFor, waitUse } from '../director.js'
import { freeText } from '../irc.js'
import { emit } from '../events.js'
import { block, examine, ircNodes } from '../../story/script.js'
import { DINO, ROOMS } from '../../world/layout.js'
import { inList, SSH_NOTE } from '../shell.js'
import { NOT_STAFF, foundCount } from '../names.js'
import { closeLid, endChapter, newDay, openLid, sitOnCot, termStep, toTab } from './common.js'

export const BASEMENT_COT = [ROOMS.basement.x + 4.4, ROOMS.basement.z - 2.6]
const term = termStep

export default async function chapter4() {
  setupChapter(4, {
    date: '2046-07-24', clock: '23:50', time: 'night', smoke: 4, battery: carryBattery(4, 34), fade: 1, where: 'basement',
    teleport: { pos: BASEMENT_COT, yaw: 160 }, termOpen: true, sshAllowed: true,
    aps: { plaza1: 'yellow', plaza2: 'on', south: 'yellow', lot: 'on', b22: 'yellow', north: 'yellow', b23: 'on' }, // lot stays on: RV_AP
    term: { lines: [], cwd: '~', prompt: `${G().nick}@prismbook:~$`, handler: null },
  })
  G().set({ flags: { ...G().flags, basementOpen: true, basementWired: true, b23Open: true, loggedIn: false } })
  if (cp(0)) {
    await card('第四章 · 沉默', '2046 年 7 月 24 日 · 深夜')
    await fade(0, 1400)

    // 4-1 the login
    await popup(['Prismbook 插上墙上的插座。', 'charging ⚡']) // no number: the HUD has the live one (EN runs: 34% vs 59%, 38% vs 49%)
    objective('看看折叠床边那台台式机') // user 12-14: "那台机器" said which machine?
    // a player who already knows the address can ssh in first (EN retest 12-14d: the night then hung on
    // a second ssh): logging in skips the desktop and the password steps
    const early = await Promise.race([waitUse('tower', '晃一下鼠标', { replace: true }).then(() => false), waitFor('tick', () => !!G().flags.loggedIn).then(() => true)])
    if (early) unwant('tower')
    if (!early) {
    // Shuyang 12-07: turn to face the monitor and see the login screen and the sticky note on it
    const b = ROOMS.basement
    G().set({ frozen: true, zoom: 40, face: { at: [b.x + 2.95, 1.08, b.z - 4.66], stand: [b.x + 3.3, b.z - 3.6], glide: true, dur: 1.4, n: Math.random() } })
    await sleep(1600)
    await popup(['桌上键盘的线被剪断了，按下去没反应。', '晃一下鼠标。'])
    G().flag('screenWoke')
    await sleep(900)
    await caption('屏保 still here. 消失，露出登录界面。显示器边上贴着一张便签：ssh dimitri@10.0.3.1', 4500)
    if (!G().notes.includes(SSH_NOTE)) G().note(SSH_NOTE)
    G().set({ frozen: false, zoom: null })
    objective('在 Prismbook 的终端里连过去：ssh dimitri@10.0.3.1')
    hint('打开 Prismbook（B），切到终端（Alt+2）。输入时按 Tab 可以补全')
    G().set({ tab: 'term' }) // opens straight on the terminal (EN run 12-14: the "new message" cue opened it)
    await openLid(null, 'open')
    G().set({ tab: 'term' })
    G().termPrint(`Prismbook terminal · type help`)
    }
    if (!G().notes.includes(SSH_NOTE)) G().note(SSH_NOTE)
    const first = G().flags.loggedIn ? 'ok' : await Promise.race([term('badpw').then(() => 'bad'), term('login').then(() => 'ok')])
    if (first === 'bad') {
      // EN blind run: the night hung on an unsent IRC line while the player had already found the
      // password. Logging in at any point now skips straight on; the line plays by itself.
      const inNow = () => !!G().flags.loggedIn
      const loggedIn = () => waitFor('tick', inNow)
      objective('密码提示：喷泉里那棵树是什么树？')
      await sleep(2500)
      hint('切回 IRC（Alt+1）问问老季')
      await Promise.race([waitFor('tick', () => G().tab === 'irc' || inNow()), sleep(12000)])
      if (!inNow()) {
        if (G().lid) G().set({ tab: 'irc' })
        // user 12-09: Yao's lines wait for Enter again (auto:true made the whole exchange play by
        // itself). The hang the EN blind run hit (already logged in, a reply still waiting) is
        // handled here instead: a login mid-chat lets the rest of it run out on its own.
        const o = {}
        const chat = irc('4-1', o)
        await Promise.race([chat, loggedIn()])
        if (inNow()) {
          o.auto = true
          G().set({ suggest: null })
          emit('sent')
        }
        await chat
        G().set({ away: { dimitri: true } })
        await sleep(1500)
      }
      if (!inNow()) {
        await Promise.race([closeLid(), loggedIn()])
        if (G().lidCue === 'close') G().set({ lidCue: null }) // logged in first: no stale "Esc closes" (EN run 12-14)
        // in the objective itself, top left (Shuyang 12-07: as a caption it was hard to see)
        if (!inNow()) objective('很晚了。明天再出去找找，先躺下睡吧。')
        const slept = await Promise.race([waitUse('cot', '躺下', { replace: true }).then(() => true), loggedIn().then(() => false)])
        if (!slept) unwant('cot')
        objective('') // EN run 12-14: "it's late, sleep" stayed up after waking
        if (slept && !inNow()) {
          sitOnCot({ lying: true })
          await sleep(2200)
          await fade(1, 1500)

          // 4-2 an hour in the smoke
          await newDay({ date: '2046-07-25', label: '7 月 25 日', clock: '08:20', time: 'morning', where: 'basement', pos: BASEMENT_COT, yaw: 160, patch: { smoke: 3 } })
          await openLid('早上了')
          G().set({ tab: 'irc' })
          await irc('4-2')
          objective('哪里会写树的名字？')
          await Promise.race([closeLid(), loggedIn()])
        if (G().lidCue === 'close') G().set({ lidCue: null }) // logged in first: no stale "Esc closes" (EN run 12-14)
          let found = false
          ;(async () => {
            const tips = ['那棵树开着粉紫色的花。', '园区里有没有介绍植物的东西？', '喷泉那棵树旁边好像有一块小牌子，被落叶盖住了。']
            for (const tip of tips) {
              for (let i = 0; i < 700 && !found && !inNow(); i++) await waitFor('tick')
              if (found || inNow()) return
              G().note(tip)
              hint(tip)
            }
          })()
          const sign = things.get('plantsign')
          sign.hold = 1.5
          const read = await Promise.race([waitUse('plantsign', '拨开落叶', { replace: true }).then(() => true), loggedIn().then(() => false)])
          sign.hold = false
          found = true
          if (read) {
            G().flag('vinesCleared')
            await closeUp('treeTagMyrtle')
          } else unwant('plantsign')
          G().note('喷泉里那棵树：紫薇 / crape myrtle')
          things.get('tree').text = ['许遥挠了挠树干。叶子好像真的动了一下。也可能是风。']
          if (!inNow()) {
            objective('登录（终端：ssh dimitri@10.0.3.1，有信号的地方都能连）')
            await term('login')
          }
        }
      }
    }

  }
  if (cp(1)) {
    // 4-3 .. 4-6 reading
    objective('看看这台机器里有什么：读一读 credits 文件夹里的 humans.txt')
    hint('cd credits，ls，然后 cat humans.txt（Tab 可以补全）')
    G().note('终端：ls · cd · cat · git log · git show <commit>')
    await term('cat humans.txt')
    await sleep(3200) // EN run 12-14: the popup came up over the end of the file before it could be read
    const missing = G().names.filter((n) => !inList(n.name) && !NOT_STAFF.has(n.name)) // not staff: never meant for the list
    // the same count as the vim option and Yao's answer in ch5 (EN playtest: 20 / 22 / 28)
    await popup([`你在园区里捡到 ${foundCount()} 个名字，其中 ${missing.length} 个不在这份名单里。`], '笔记本自动比对')
    G().note(`humans.txt：约 2,000 人。捡到的名字里有 ${missing.length} 个不在名单上。`)
    objective('名单为什么没做完？看看最后一次提交（git log，再 git show 最上面那个编号）')
    hint('git log，然后 git show 3f9a1c2')
    await term('git show 3f9a1c2')
    await sleep(2500)

  }
  if (cp(2)) {
    // 4-7 right there, right after git show (12-06: no fade to "that night"; no sky in the basement)
    G().set({ away: { dimitri: true } })
    objective('切回 IRC（Alt+1）')
    await toTab('irc')
    objective('')
    await irc('4-7')
    // one optional line for him, then close the lid (12-06: was up to three 25 s waits at a silent input)
    // the grey prompt sits in the input right after his silence, never as a floating hint (Shuyang 12-07)
    G().set({ dimitriLive: true, inputHint: '老季没有回。给他留一句话？（可以不留）' })
    const words = []
    const t = await Promise.race([freeText(14000), waitFor('lid', (v) => !v).then(() => null)])
    if (t) words.push(t)
    if (words.length) G().flag('silentWords', words)
    await closeLid()
    G().set({ dimitriLive: false, inputHint: null })

  }
  if (cp(3)) {
    // 4-8 silence, one continuous stretch (~30 s): the bot's seven evenings and Yao's four lines (script
    // eb368c2: 11 lines) typed under four shots,
    // no day cards, no Enter
    const L = ircNodes('4-8')[0]?.lines || []
    const at = (i, j) => ({ type: 'irc', lines: L.slice(i, j) })
    await montage([
      { nodes: [at(0, 4)], date: '2046-07-26', clock: '10:20', shot: { pos: [19.5, 3.4, -1.4], look: [17, 3.2, -3.6], drift: [0.03, 0, 0.03] }, patch: { time: 'day', smoke: 2, aps: { ...G().aps, b22: 'on' } } },
      { nodes: [at(4, 8)], date: '2046-07-28', clock: '11:10', shot: { pos: [-41, 1.3, 28.5], look: [-44, 0.9, 26], drift: [0, 0, 0.05] }, patch: { time: 'day', smoke: 0.5, aps: { plaza1: 'on', plaza2: 'on', south: 'on', lot: 'on', b22: 'on', north: 'on', b23: 'on' } } },
      { nodes: [at(8, 10)], date: '2046-07-30', clock: '15:30', shot: { pos: [DINO.x - 8, 1.3, DINO.z + 7], look: [DINO.x - 3, 5, DINO.z], drift: [0.08, 0, 0] }, patch: { time: 'day', smoke: 0 } },
      // 8/1 dusk: Yao Xu walks back to B23 (not playable)
      { nodes: [at(10, 11)], date: '2046-08-01', clock: '19:30', shot: { pos: [0, 1.6, -12], look: [0, 1.8, -36], drift: [0, 0, -0.18] }, patch: { time: 'dusk', smoke: 0 } },
    ], { pace: 1300 })

  }
  if (cp(4, { dark: true })) {
    // 4-9 the log
    await newDay({ date: '2046-08-02', label: '8 月 2 日 · 凌晨', clock: '01:40', time: 'night', where: 'basement', pos: BASEMENT_COT, yaw: 160 })
    sitOnCot() // sitting at the machine since the evening, not lying down (script 12-15, user: Yao stays in the basement through the silence, never moves back to the RV)
    objective('睡不着。看看 ~/ircd？')
    G().set({ tab: 'term' })
    await openLid(null, 'open') // the terminal, not a "new message" (EN re-check 12-15: it promised a message)
    G().set({ tab: 'term' })
    // reading it from anywhere counts, also if it was read before (playtest)
    // zh blind run 12-15: the ssh session sits in ~/credits, so "cd ircd" failed: offer the next step as a ghost
    let ghosting = true
    ;(async () => {
      while (ghosting && !G().flags.hceRead && !G().flags.readLog) {
        const t = G().term || {}
        const want = !t.prompt?.startsWith('dimitri@') ? null : t.cwd === '~/ircd' ? 'cat hce.log' : 'cd ~/ircd'
        if (want && (!t.hint || t.hint === 'cd ~/ircd' || t.hint === 'cat hce.log') && t.hint !== want) G().termSet({ hint: want })
        await sleep(500)
      }
      if (['cd ~/ircd', 'cat hce.log'].includes(G().term?.hint)) G().termSet({ hint: null })
    })()
    if (!G().flags.readLog) await Promise.race([term('cat hce.log'), waitFor('tick', () => G().flags.hceRead || G().flags.readLog)])
    ghosting = false
    // then the ranger channel's log, which the player opens (script eb368c2: not automatic)
    if (!G().flags.readLog) {
      objective('还有一个日志：cat campus-watch.log')
      await waitFor('tick', () => G().flags.readLog)
      objective('')
    }
    await sleep(6000)

  }
  if (cp(5)) {
    // 4-10 are you still there
    objective('')
    hint('切回 IRC（Alt+1）')
    await toTab('irc')
    G().set({ inputLocked: '[许遥看着这句话，没有马上回。]' })
    await irc('4-10')
    // EN blind run: "any key" ended the chapter, so the Enter that hurried the lines also cut
    // to chapter 5 and the channel was gone. Hold on the question; the chapter ends when the
    // Prismbook is closed (as in ch3), or after a long beat.
    await sleep(4000)
    hint('合上 Prismbook')
    await Promise.race([closeLid(), sleep(30000)])
    G().set({ inputLocked: null, lidCue: null })
    await endChapter('第四章 完')
    G().set({ lid: false })
  }
}
