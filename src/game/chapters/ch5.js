// 第五章 · Last Commit, first half (docs/script/ch5-last-commit.md 5-11 … 5-15); ch6.js plays 5-16 … 5-19
import { G } from '../store.js'
import { emit, player } from '../events.js'
import { cp, setupChapter, carryBattery } from '../run.js'
import { arrive, caption, card, clearTarget, closeUp, fade, hint, irc, near, objective, on, play, popup, reach, setTarget, sleep, teleport, things, waitFor, waitUse } from '../director.js'
import { choose, freeText, say } from '../irc.js'
import { openCloset } from '../things.js'
import { HUNT_TOTAL, MANY, NOT_STAFF, foundCount, gain, gotLine, zhNum } from '../names.js'
import { block, ircNodes, section } from '../../story/script.js'
import { PINE_CARVED } from '../../world/vegetation.js'
import { heightAt } from '../../world/terrain.js'
import { SSH_NOTE, handRow, humanRow, inList, remoteShell, termChoose } from '../shell.js'
import { closeLid, newDay, openLid, passClock, pick, termStep, toTab, todo } from './common.js'
import { B23_STAIRS } from '../../world/StoryProps.jsx'
import { BASEMENT_COT } from './ch4.js'

const term = termStep
// 5-12: the fox sits on the walk below the B23 stair exit, facing it (the exit's top is near (20.25, -42))
// Shuyang 12-07: the fox sits right at the edge of the steps (top right corner of the stairwell), close enough to see
// below the player on the steps; the caption now says so (EN retest 12-14c: it read "the top of the steps")
const STAIR_FOX = { pos: [20.3, -43.1], yaw: Math.PI + 0.45, pose: 'sit', y: 0.02 }
// the top of the outdoor stairwell, back on the ground (script 5-12: 上半层楼梯，到 B23 东侧的楼梯口; the EN run
// had "top of the stairs" said down on the landing)
const STAIR_SPOT = [19.8, -41.5] // west of the blade sign, which hid the fox
const ALL_ON = { plaza1: 'on', plaza2: 'on', south: 'on', lot: 'on', b22: 'on', north: 'on', b23: 'on' }

async function listen(id, opts) {
  await irc(id, opts)
}

export default async function chapter5() {
  setupChapter(5, {
    date: '2046-08-02', clock: '02:10', time: 'night', battery: carryBattery(5, 80), fade: 1, where: 'basement', teleport: { pos: BASEMENT_COT, yaw: 160 },
    termOpen: true, sshAllowed: true, aps: ALL_ON, sitting: true,
    term: { lines: [], cwd: '~', prompt: `${G().nick}@prismbook:~$`, handler: null },
  })
  G().set({ flags: { ...G().flags, basementOpen: true, basementWired: true, b23Open: true, vinesCleared: true, loggedIn: true } })
  if (!G().names.length) for (const n of block('2-3', 1).split('\n').filter(Boolean)) G().addName(n, '老丹的台座')
  // vim in the basement machine; set up before the sections so Continue keeps it
  let didNames = !!G().repo?.edited
  let didScroll = !!G().repo?.scroll
  // humans.txt is mid-edit (the names are in, the three questions not yet answered): scroll.js waits
  // (user 12-19: the Dimitri / Yao questions turned up after scroll.js, the count chat had sat on a tab switch)
  let namesBusy = false
  const n3b = () => section('5-14b').nodes.filter((n) => n.type === 'choice')
  const opt = (n) => n.options.map((o) => o.text)
  G().set({
    vimHandler: async (file) => {
      const out = (t) => G().termPrint(t)
      if (!G().flags.vimReady) return out(`"${file}" [readonly]  —— 许遥还没想好要往里写什么。先去把剩下的名字找齐。`)
      if (file === 'humans.txt') {
        out('"humans.txt" 2,013L')
        out('  # TODO: everyone else. directory gets wiped tomorrow at midnight. write down whoever we can find')
        if (didNames || G().repo?.edited) return out('（已经改过了。）')
        const names = G().names.filter((n) => !inList(n.name) && !/Dimitri/.test(n.name) && !NOT_STAFF.has(n.name)).map((n) => n.name)
        const k = await termChoose(null, [`插入笔记本里的名字（找到 ${foundCount()} 个，其中 ${names.length} 个不在名单上；Dimitri 另外说）`, ':q'])
        if (k !== 0) return
        namesBusy = true
        G().set({ repo: { ...(G().repo || {}), added: [...names] } })
        for (const n of names) out(`+${handRow(n)}`)
        // the afternoon goes by in here (no sky in the basement)
        out('')
        out('（许遥一个一个敲进去，对了三遍。）')
        // the afternoon goes by: a short fade over the open Prismbook (EN retest 12-14c: 13:13 → 18:05 in under a second)
        // user 12-19: no black over it; the clock runs on to 18:05 while she types
        await sleep(1500)
        await passClock('18:05', 5000)
        // 5-14n: how many names she copied, one of three lines from Dimitri (names.md)
        {
          const n = foundCount()
          const pickN = ircNodes('5-14n').filter((x) => x.type === 'irc')[n >= HUNT_TOTAL ? 2 : n >= MANY ? 1 : 0]
          if (pickN) {
            const num = G().lang === 'en' ? `${n}` : `${zhNum(n)}个`
            const node = { ...pickN, lines: pickN.lines.map((l) => ({ ...l, text: l.text.replace(/（N 个）/, num) })) }
            // user 12-19: waiting for the player to switch tabs left vim hanging (the questions came after
            // scroll.js): the chat comes up by itself, and the editor comes back once it's read
            G().set({ tab: 'irc' })
            await play([node])
            await sleep(2800)
            G().set({ tab: 'term' })
          }
        }
        // 5-3b: the cursor stops on Asha's last line
        const [c1, c2, c3] = n3b()
        out('')
        out(block('5-14b', 0))
        const k1 = await termChoose('这一行怎么办？', opt(c1))
        G().set({ repo: { ...G().repo, todo: ['asha', 'keep', 'delete'][k1] } })
        if (k1 === 0) out("+# Asha's already up there. she always was")
        if (k1 === 2) out('-# TODO: me  —Asha')
        let asked = false
        let k2
        while (true) {
          const opts = asked ? [c2.options[0].text, c2.options[2].text] : opt(c2)
          k2 = await termChoose('要不要把老季加回去？', opts)
          if (asked && k2 === 1) k2 = 2
          if (!asked && k2 === 1) {
            asked = true
            out('（切到 IRC 问问他。）')
            G().set({ tab: 'irc' })
            await play(c2.branches.B || [])
            // the player goes back to the terminal (Alt+2) when done reading (EN run 12-14: an
            // automatic switch hid his "you decide")
            await sleep(1200)
            await toTab('term')
            continue
          }
          break
        }
        G().set({ repo: { ...G().repo, dimitri: k2 === 0 } })
        if (k2 === 0) out('+' + humanRow('Dimitri Volkov', 'dimitri', 2004))
        const k3 = await termChoose('要不要加上许遥自己？', opt(c3))
        G().set({ repo: { ...G().repo, self: k3 === 0 } })
        if (k3 === 0) out('+' + humanRow('Yao Xu', G().nick, 2046))
        out(':wq')
        out(`"humans.txt" written`)
        didNames = true
        namesBusy = false
        G().set({ repo: { ...G().repo, edited: true } })
        G().emitVim?.('names')
        return
      }
      if (file === 'scroll.js') {
        if (namesBusy) return out('（humans.txt 还开着，先把它写完。）')
        out('"scroll.js"')
        out('  // TODO: what happens after the last name?')
        out('  //       loop back to the first? or stay on black?')
        out('  //       ask D. he\'ll say "loop back, so it never crashes". he always thinks about not crashing.')
        out('  // for now: scrolls once, exits, screen goes black.')
        out('  // figure it out tomorrow.')
        if (didScroll || G().repo?.scroll) return out('（已经改过了。）')
        const k = await termChoose(null, ['回到第一个（"这样不会挂"）', '停在黑屏（电影 credits 本来的样子）'])
        G().set({ repo: { ...(G().repo || {}), scroll: k === 0 ? 'loop' : 'stop' } })
        for (const l of block('5-14b', k + 1).split('\n')) out(l)
        out(':wq')
        didScroll = true
        return
      }
      out(`"${file}" [New File]`)
      out(':q')
    },
  })

  if (cp(0)) {
    await card('第五章 · Last Commit', '2046 年 8 月 2 日 · 凌晨')
    await fade(0, 1400)

    // 5-11 that night, in the basement: her; the last night; then he goes for water
    await openLid()
    G().set({ tab: 'irc' })
    await listen('5-11')
    await listen('5-11/第一节')
    await listen('5-11/第二节') // ends with "* dimitri is away: 倒水"
    await sleep(1500)
  }
  if (cp(1)) {
    G().set({ away: { ...G().away, dimitri: true } })
    // nothing answers; go up for some air (the stairwell, where 2-8 had signal)
    hint('上去透口气。')
    await closeLid()
    G().set({ sitting: false, lying: false })
    objective('上去透口气')
    // a mark on the way out (EN run: "Go up for some air" had none); from the basement it points at the exit
    if (G().where === 'basement') {
      const m = setTarget(STAIR_SPOT[0], STAIR_SPOT[1], 'go', 'outside')
      await arrive('outside')
      clearTarget(m)
    }
    if (!near(STAIR_SPOT[0], STAIR_SPOT[1], 1.6)) await reach(STAIR_SPOT[0], STAIR_SPOT[1], 1.6)
    // first night sky since the smoke: lights off (they're on a timer), stars; the fox on the walk
    G().set({ time: 'night', clock: '02:40', fox: STAIR_FOX, flags: { ...G().flags, foxScripted: true } })
    objective('抬头')
    G().flag('skyCue', true)
    await waitUse('lookup', '抬头', { replace: true })
    G().flag('skyCue', false)
    // Shuyang 12-06: the camera has to actually go up (stars), then come down to the fox
    // 12-07: step to a fixed spot on the landing first, so the fox is always in the same place in frame
    const [fx, , fz] = [STAIR_FOX.pos[0], 0, STAIR_FOX.pos[1]]
    // 12-11: look up to the east, over the rail: the old target (north, steep) was half B23's overhang and a tree
    G().set({ frozen: true, face: { at: [fx + 13.5, 25, fz + 3], stand: STAIR_SPOT, glide: true, dur: 2.6, n: Math.random() } })
    await sleep(3000)
    await popup(['星星。很多。', '烟散了以后，这是第一次看见。'])
    // down to the fox, and close in a little (narrower fov)
    G().set({ zoom: 46, face: { at: [fx, heightAt(fx, fz) + 0.35, fz], dur: 2.2, n: Math.random() } })
    await sleep(2400)
    await caption('台阶下面，坐着一只狐狸。它也在看你。', 4000) // the script's wording (5-12)
    G().set({ zoom: null, frozen: false })
    objective('')
  }
  if (cp(2)) {
    // 5-12 he's back; 第三节 后来; 第四节 the names and the machine
    G().set({ time: 'night', clock: '02:40', fox: STAIR_FOX, flags: { ...G().flags, foxScripted: true } })
    await openLid()
    G().set({ tab: 'irc' })
    await listen('5-12', { auto: true })
    await listen('5-12/第三节', { auto: true })
    const four = ircNodes('5-12/第四节')
    await play(four.slice(0, -1))
    // the md's long pause: input stays open; a soft placeholder says so (testers read 15 s of nothing as a hang)
    G().set({ dimitriLive: true, inputHint: '（他没再打字。你可以说点什么，也可以就这么等着。）' })
    const typed = await freeText(15000)
    G().set({ dimitriLive: false, inputHint: null })
    if (typed) {
      await sleep(1200)
      say('dimitri', '嗯')
    }
    await play(four.slice(-1))
    // 5-13 the decision, still on the stairs; then dawn
    await sleep(1500)
    await listen('5-13', { auto: true })
    await closeLid()
    G().set({ timeEase: 0.5, time: 'blue', clock: '04:50' })
    await sleep(3000)
    await fade(1, 1800)
    G().set({ fox: null, timeEase: null, flags: { ...G().flags, foxScripted: false } })
  }
  if (cp(3, { dark: true })) {
    // 5-14a names on the way, any order: the custodial closet (key on the frame) and the dino plinth (script 42ad699)
    await newDay({ date: '2046-08-02', label: '8 月 2 日 · 上午', clock: '10:00', time: 'morning', where: 'basement', pos: BASEMENT_COT, yaw: 160 })
    await openLid()
    G().set({ tab: 'irc' })
    const a = ircNodes('5-14a').filter((n) => n.type === 'irc')
    await play([a[0]])
    G().flag('closetKey') // he has said where the key is
    const L = ['楼梯间：值班表旁边那扇保洁间的门', '老丹台座背面最底下，被土埋住的签名']
    const look = todo(L)
    await closeLid()
    const dig = things.get('dinodig')
    dig.hold = 1.5
    // chats one after another, never on top of each other (Julian's sheet, the plinth talk)
    let chat = Promise.resolve()
    const talk = (fn) => (chat = chat.then(fn))
    // Julian's reply belongs at the sheet, even when its name was collected earlier.
    const gotSheet = (async () => {
      hint('到楼梯间，值班表旁边那扇小门。钥匙在门框上面。')
      await waitUse('custodial', '打开保洁间', { replace: true })
      await talk(async () => {
        // A different conversation may have occupied the queue: return to the sheet first.
        const sheet = things.get('custodial')
        const atSheet = () => G().where === sheet.where && near(sheet.pos[0], sheet.pos[2], sheet.range + 1.5) // EN run 12-14: E reaches 2.6 m, range is 1.8, so it asked for a second E
        if (!atSheet()) {
          hint('回到保洁排班表旁，把上面的名字告诉 Dimitri。')
          await waitUse('custodial', '再看保洁排班表', { replace: true })
        }
        const wasFrozen = G().frozen
        G().set({ frozen: true })
        try {
          await openCloset()
          await openLid('把排班表上的名字告诉 Dimitri。')
          G().set({ tab: 'irc' })
          await play([a[1]])
          look.done(L[0])
        } finally {
          G().set({ frozen: wasFrozen })
        }
      })
    })()
    const gotDino = (async () => {
      if (G().flags.dinoDig) return look.done(L[1])
      await waitUse('dinodig', '扒开土', { replace: true })
      G().flag('dinoDig')
      const got = gain(['Marisol Vega', 'T. Hughes', 'Dimitri V.'], '老丹台座最底下')
      await popup(['扒开土。最底下一层签名，最早的几年。', 'Marisol Vega 2003 · T. Hughes 2003 · Dimitri V. 2004', ...(got ? ['', gotLine(got)] : [])])
      look.done(L[1])
    })().then(() => talk(async () => {
      // 5-14d: his own name on the plinth (the why-did-you-delete-yourself talk is the night before, 5-12). Right there if there's signal, else at the
      // first place with signal (play waits); always before the noon chat and 5-14b
      if (G().flags.chat514d) return
      await openLid('', 'msg')
      G().set({ tab: 'irc' })
      await play(ircNodes('5-14d'))
      G().flag('chat514d')
    }))
    await Promise.all([gotSheet, gotDino])
    await chat
    G().flag('vimReady')
    // noon: he changes the subject (chicken)
    if (G().lid) await closeLid()
    // EN run 12-14: 10:36 → 12:23 with no transition; zh run 12-15: the short fade still read as a jump.
    // The late morning goes by on the clock instead, the light easing to midday
    G().set({ time: 'day', timeEase: 0.3 })
    await passClock('12:20', 5000)
    G().set({ timeEase: null })
    await openLid()
    G().set({ tab: 'irc' })
    await play([a[2]])
    await sleep(1200)
    await closeLid()
    // (no count note here: the Notes header counts live; a snapshot line went stale, EN run 12-14)
    // far from B23: no walk back needed (same choice as ch1)
    if (G().where !== 'basement' && !near(B23_STAIRS.x, B23_STAIRS.z, 18)) {
      const k = await pick('回地下室', ['直接回地下室', '自己走回去'])
      if (k === 0) {
        await fade(1, 1200)
        G().set({ clock: '13:10' })
        teleport('basement', BASEMENT_COT, 160)
        await card('下午', null, 2000)
        await fade(0, 1200)
      }
    }
    G().note(SSH_NOTE) // a chapter-select start never saw the sticky note (EN run 12-14)
    objective('回地下室。终端里 ssh dimitri@10.0.3.1，cd credits，vim humans.txt')
    if (G().where !== 'basement') await Promise.race([arrive('basement'), waitFor('tick', () => G().repo?.edited || G().repo?.scroll)])
    // the walking clock carries the time on (EN retest 12-14c: a hard 12:24 → 13:11 on coming back in)
  }
  if (cp(4)) {
    G().flag('vimReady')
    // script eb368c2: the last block of 5-14b plays first, back at the machine in the afternoon, before
    // vim humans.txt: how the machine kept its power ("现在在你手里了")
    if (!G().flags.machineTalk && !G().repo?.edited && !G().term?.raw) {
      const m = ircNodes('5-14b').filter((n) => n.type === 'irc').at(-1)
      if (m && /历史设备|historic/i.test(m.lines.map((l) => l.text).join(' '))) {
        await openLid(null, 'open')
        G().set({ tab: 'irc' })
        await play([m])
        G().flag('machineTalk')
        await sleep(1500)
      }
    }
    // 5-14b names and scroll.js, in the basement
    G().set({ lidCue: null })
    hint('终端：vim humans.txt，然后 vim scroll.js')
    const work = todo(['vim humans.txt 加名字', 'vim scroll.js 修 bug'], '终端：')
    let n1 = false
    let n2 = false
    while (!n1 || !n2) {
      await waitFor('tick')
      if (!n1 && (didNames || G().repo?.edited)) { n1 = true; work.done('vim humans.txt 加名字') }
      if (!n2 && (didScroll || G().repo?.scroll)) { n2 = true; work.done('vim scroll.js 修 bug') }
    }
    const fix = G().repo.scroll
    // both files are done: `git commit` works from here on, even during the chat below
    // (Shuyang 12-06: typing git commit didn't ask for the message)
    allowCommit()
    objective('切回 IRC（Alt+1）')
    await sleep(800)
    await toTab('irc')
    objective('')
    const b = ircNodes('5-14b').filter((n) => n.type === 'irc')
    await play([b[0]])
    await play([fix === 'loop' ? b[1] : b[2]])
    const tell = await choose({ options: [{ key: 'tell', text: '告诉他 scroll.js 里的那句话' }, { key: 'no', text: '（不说）' }] })
    if (tell === 'tell') await play([b[3]])
  }
  if (cp(5)) {
    // 5-15 commit, the same afternoon, right away
    G().set({ clock: '18:10' })
    let msg = G().repo?.committed ? G().repo.msg : null
    allowCommit((m) => { msg = m })
    // no separate git add (Shuyang 12-06: hard for players who never used git): `git commit` stages
    // both files itself; `git add …` / `git add .` still work if typed
    if (msg == null) {
      objective('终端：git commit')
      hint('切到终端（Alt+2），输入 git commit，把改好的两个文件提交上去')
      G().set({ needTab: 'term' })
      // grey `git commit` at an idle prompt after 20 s (Tab takes it), like the `today` ghost
      ;(async () => {
        const t0 = Date.now()
        while (msg == null && !G().commitPending) {
          await sleep(250)
          if (Date.now() - t0 > 20000 && G().term?.prompt?.startsWith('dimitri@') && !G().term.hint) G().termSet({ hint: 'git commit' })
        }
        if (G().term?.hint === 'git commit') G().termSet({ hint: null })
      })()
    }
    while (msg == null) await waitFor('tick')
    G().set({ commitHandler: null, needTab: null })
    objective('')
    await sleep(2500)
    objective('切回 IRC（Alt+1）')
    await toTab('irc')
    objective('')
    const c = ircNodes('5-15')
    await play([c[0]])
    const k = await choose(c[1])
    if (k === 'A') {
      say(G().nick, msg)
      await sleep(300)
      await play([{ ...c[1].branches.A[0], lines: c[1].branches.A[0].lines.slice(1) }, ...c[1].branches.A.slice(1)])
    } else {
      // B opens with Yao's own "不告诉你" (choose() doesn't echo the option): play it as written
      await play(c[1].branches.B)
    }
    await play([c[2]])
    // the last lines stay until the player closes the lid (playtest: Enter skipped past them)
    await sleep(2500)
    hint('合上 Prismbook')
    await Promise.race([closeLid(), sleep(30000)])
    G().set({ lidCue: null, vimHandler: null, objective: '', hints: [] })
    // no end card: up the stairs, straight on to the screen (ch6.js, same chapter for the player)
    objective('上楼。门口的大屏')
    if (G().where === 'basement') await arrive('outside')
    objective('')
    G().set({ fromCh5: true })
  }
}

// `git commit` is live once humans.txt and scroll.js are edited. No `git add` needed first
// (it stages them, like commit -a): the message line opens straight away.
let onCommit = null
globalThis.__lcAllowCommit = (done) => allowCommit(done) // terminal tests (tools/playtest/terminal.mjs)
function allowCommit(done) {
  onCommit = done || null
  G().set({
    commitHandler: (rest = []) => {
      const r = G().repo || {}
      if (r.committed) return G().termPrint('nothing to commit, working tree clean')
      if (!r.staged) {
        G().set({ repo: { ...r, staged: true } })
        emit('term', 'git add')
      }
      // `git commit -m "msg"` in one go works too (playtest: the message was dropped)
      const mi = rest.findIndex((a) => a === '-m' || a === '-am')
      const given = mi >= 0 ? rest.slice(mi + 1).join(' ').replace(/^["']|["']$/g, '').trim() : ''
      commitLine((m) => onCommit?.(m), given || null)
    },
  })
}

// `git commit` on the basement machine: the -m line, grey "today" after 5 s idle, then the real output
export function commitLine(done, given = null) {
  const PROMPT = G().term.prompt
  G().set({ commitPending: true })
  // Shuyang 12-07: like real git, `git commit` opens the editor on COMMIT_EDITMSG; the input line is
  // the buffer's first line (no shell prompt), Enter saves and quits, :q aborts.
  const EDIT = '>'
  const back = () => {
    G().set({ commitPending: false })
    G().termSet({ raw: null, hint: null, prompt: PROMPT, handler: remoteShell })
  }
  G().termSet({
    prompt: given ? PROMPT : EDIT,
    handler: null,
    hint: null,
    raw: (typed, echoed = false) => {
      const line = typed.trim()
      if (!echoed && /^:(q!?|cq)$/i.test(line)) {
        G().termPrint(':q')
        G().termPrint('Aborting commit due to empty commit message.')
        G().termPrint('# 没有提交。想好了再 git commit。')
        return back()
      }
      if (!echoed && (!line || line.startsWith('#') || /^:(wq?|x)!?$/i.test(line))) {
        G().termPrint(`${EDIT} ${typed}`)
        G().termPrint('# 第一行写提交说明（# 开头的行会被忽略）。写完按回车保存。')
        return
      }
      // a command typed here isn't a message (r26: `git status` became the commit message)
      if (!echoed && /^(git|ls|ll|cd|cat|vim|vi|ssh|pwd|clear|help|exit)(\s|$)/i.test(line)) {
        G().termPrint(`${EDIT} ${typed}`)
        G().termPrint('# 这里是提交说明的编辑器，要写的是一句话，不是命令。写完按回车保存。')
        return
      }
      const msg = typed.replace(/^["']+|["']+$/g, '').trim() || 'today'
      back()
      if (!echoed) {
        G().termPrint(`${msg}`)
        G().termPrint(':wq')
        G().termPrint('".git/COMMIT_EDITMSG" 1L written')
      }
      const r = G().repo || {}
      const ins = (r.added || []).length + (r.dimitri ? 1 : 0) + (r.self ? 1 : 0) + (r.todo === 'asha' ? 1 : 0) + (r.scroll === 'loop' ? 2 : r.scroll === 'stop' ? 1 : 0)
      const del = (r.todo === 'asha' || r.todo === 'delete' ? 1 : 0) + (r.scroll ? 2 : 0)
      const hash = (block('5-15', 2).match(/\[main (\w+)\]/) || [])[1] || 'a7c04d6'
      G().termPrint(`[main ${hash}] ${msg}`)
      G().termPrint(` 2 files changed, ${ins} insertions(+), ${del} deletions(-)`)
      G().set({ repo: { ...r, committed: true, msg, hash, staged: false } })
      setTimeout(() => {
        G().termPrint(`${PROMPT} git log --oneline -2`)
        G().termPrint(`${hash} ${msg}`)
        G().termPrint(block('4-5', 1).split('\n').filter(Boolean)[0]) // Dimitri's `wip: finish tomorrow`, same hash as ch4's git log
        done(msg)
      }, G().fastForward ? 50 : 1800)
    },
  })
  if (given) return G().term.raw(given, true)
  const r = G().repo || {}
  const files = ['humans.txt', ...(r.scroll ? ['scroll.js'] : [])]
  G().termPrint('hint: Waiting for your editor to close the file...')
  G().termPrint('—— vim .git/COMMIT_EDITMSG ——')
  for (const l of [
    '',
    '# Please enter the commit message for your changes. Lines starting',
    "# with '#' will be ignored, and an empty message aborts the commit.",
    '#',
    '# On branch main',
    '# Changes to be committed:',
    ...files.map((f) => `#\tmodified:   ${f}`),
    '#',
    '-- INSERT --   写一句提交说明（这次改了什么），按回车保存并提交。:q 放弃',
  ]) G().termPrint(l)
  // grey "today" after 5 s without typing (Shuyang 12-10: 20 s felt too long)
  ;(async () => {
    // wall-clock time, not loop counts: on a slow machine the timer runs once per frame
    let since = Date.now()
    const off = on((t) => t === 'typing' && (since = Date.now()))
    while (G().commitPending) {
      await sleep(100)
      if (!G().lid || G().tab !== 'term') {
        since = Date.now()
        continue
      }
      if (Date.now() - since > 5000 && !G().term.hint) G().termSet({ hint: 'today' })
    }
    off()
    if (G().term.hint === 'today') G().termSet({ hint: null }) // EN retest 12-14d: it stayed at the shell prompt
  })()
}
