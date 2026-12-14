import { G } from './store.js'
import { ircBusy, say } from './irc.js'
import { block, ircNodes } from '../story/script.js'

// What happens when the player types freely into #campus-watch.
// ranger-bot only knows three commands. Dimitri answers only in scripted scenes.
import { sleep } from './events.js'

export async function freeLine(text) {
  const s = G()
  text = text.trim()
  if (!text) return
  if (text.startsWith('/')) return slash(text)
  say('yaox', text)
  // running gag: lunch is always chicken (also during scripted scenes)
  const lunch = /午饭|午餐|中饭|中午吃|吃什么|lunch/i.test(text)
  if (s.freeInput) {
    s.freeInput(text)
    if (lunch) chicken(s)
    return
  }
  await sleep(700)
  const bot = (l) => say('ranger-bot', l)
  if (lunch) return chicken(s, true)
  if (text === '!help') {
    bot('!checkin  打卡')
    bot('!weather  天气与空气质量')
    bot('!help     显示本帮助')
    bot('本助手为规则脚本。依《历史遗址保护条例》，遗址内不运行自主 agent。')
    bot('如需其他帮助，请联系您所在地区的服务中心。')
  } else if (text === '!checkin') {
    const c = G().checklist
    const done = c.filter((x) => x.done).length
    bot(c.length ? `已打卡。今日清单完成 ${done}/${c.length}。${done === c.length ? '做得好。' : ''}` : '已打卡。')
  } else if (text === '!weather') {
    bot(G().weather || '今日天气：晴，最高 27°C。空气质量：良（AQI 41）。')
  } else if (/^[!]/.test(text) || (!s.dimitriLive && !s.inputHint && s.chapter !== 4 && !ircBusy() && s.chapter < 5)) {
    // not in the middle of a scene, and not in the last chapter (EN run 12-14: it answered a line typed to Dimitri after his pause)
    // ch4 is his silence: words left for him just stay in the channel (pacing playtest r33)
    bot('抱歉，我只能处理以下指令：!checkin !weather !help')
  }
}

async function chicken(s, now) {
  if (!now) await sleep(900)
  const en = G().lang === 'en'
  if (s.dimitriLive || G().dimitriLive) say('dimitri', en ? "Chicken. It's always chicken." : '鸡肉。永远是鸡肉。')
  else say('ranger-bot', en ? "Today's lunch: chicken. Enjoy your meal." : '今日午餐：鸡肉。祝您用餐愉快。')
}

function sys(text) {
  G().addMessage({ kind: 'sys', text })
}

function slash(text) {
  const [cmd, ...rest] = text.slice(1).split(/\s+/)
  const s = G()
  switch (cmd) {
    case 'help':
      for (const l of block('2-9', 0).split('\n').slice(1)) sys(l)
      break
    case 'away':
      sys('You have been marked as being away')
      break
    case 'me':
      s.addMessage({ kind: 'act', nick: s.nick, text: `${s.nick} ${rest.join(' ')}` })
      break
    case 'names':
      sys(`#campus-watch: @ranger-bot ${s.dimitriHere === false ? '' : s.away?.dimitri ? 'dimitri (away) ' : 'dimitri '}${s.nick}`)
      break
    case 'topic':
      sys(`topic: ${s.topic}`)
      break
    case 'whois': {
      const who = (rest[0] || '').toLowerCase()
      const ws = ircNodes('2-9')
      const pick = who === 'dimitri' ? ws[0] : who === s.nick ? ws[1] : who === 'asha' ? ws[2] : null // asha: last seen 2035-08-28 23:43 (script 2-9, any time)
      if (pick) for (const l of pick.lines) sys(`${l.nick} ${l.text}`.replace(/\byaox\b/g, s.nick))
      else if (who === 'ranger-bot') sys('[ranger-bot] (bot@reserve-gw): Historic Site Ranger Assistant · rule-based · no agent')
      else sys(`${who}: No such nick/channel`)
      if (who === 'dimitri') s.flag('whoisDimitri')
      break
    }
    case 'quit':
    case 'part':
    case 'leave':
      // in the help list (user 12-07: "/quit" said unknown command). The ranger's client rejoins:
      // the volunteer has to stay reachable on site
      s.addMessage({ kind: 'act', nick: s.nick, text: `${s.nick} has quit (${rest.join(' ') || 'Client Quit'})` })
      setTimeout(() => {
        G().addMessage({ kind: 'act', nick: G().nick, text: `${G().nick} has joined #campus-watch` })
        say('ranger-bot', '值守期间，巡护员需保持在线。已为您自动重新连接。')
      }, 1800)
      break
    default:
      sys(`unknown command: /${cmd}`)
  }
}
