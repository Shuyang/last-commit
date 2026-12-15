import { useEffect, useMemo, useRef, useState } from 'react'
import { G, plugged, useGame } from '../game/store.js'
import { emit } from '../game/events.js'
import { IS_MAC, keys, L, t, useT } from '../game/i18n.js'
import { IS_TOUCH } from '../game/touch.js'
import { foundIn } from '../game/names.js'
import { freeLine } from '../game/bot.js'
import { hurry } from '../game/irc.js'
import { termLine, termComplete } from '../game/terminal.js'
import { Bars, Battery, setLid } from './GameUI.jsx'

// a "wifi: <ssid>  n/4" status line (boot screen, IRC status) draws the same Wi-Fi arcs as the HUD (user 12-14)
const WIFI_LINE = /^(\s*wifi:\s*\S+)\s+(?:(\d)\/4|[▂▄▆█_]+)\s*$/
function wifiLine(l, live) {
  const m = WIFI_LINE.exec(l || '')
  if (!m) return null
  return <>{m[1]} <Bars n={m[2] != null ? +m[2] : live} /></>
}
import { highlight, promptParts, ircText } from './termHighlight.jsx'

const NICK_COLORS = { dimitri: '#f0a860', 'ranger-bot': '#7fb8c8', 'warden-bot': '#7fb8c8' }

function Line({ m, nick }) {
  if (m.kind === 'sys') return <div className={`irc-sys ${m.status ? 'batt-line' : ''}`}>{m.stamp && <span className="stamp">{m.stamp} </span>}{wifiLine(m.text, m.wifi) || ircText(L(m.text), true)}</div>
  if (m.kind === 'act') return <div className="irc-act">{m.stamp && <span className="stamp">{m.stamp} </span>}* {m.nick && !m.text.startsWith(m.nick) ? `${m.nick} ` : ''}{L(m.text)}</div>
  const col = m.mine ? '#c8e6a0' : NICK_COLORS[m.nick] || '#ddd'
  // someone says the player's nick: the line lights up a little, like a real client
  const me = G().nick
  // only the nick that is the player's (user 12-15: "yao", the name that was taken, is somebody else)
  const mention = !m.mine && me && new RegExp(`(^|[^\\w])${me}([^\\w]|$)`, 'i').test(m.text)
  return (
    <div className={'irc-msg' + (mention ? ' mention' : '')}>
      {m.stamp && <span className="stamp">{m.stamp} </span>}
      <span className="nick" style={{ color: col }}>&lt;{m.nick}&gt;</span> {ircText(L(m.text), m.nick === 'ranger-bot')}
    </div>
  )
}

function Irc() {
  useT()
  const s = useGame()
  const [text, setText] = useState('')
  const list = useRef()
  const input = useRef()
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [s.messages.length, s.choice, s.suggest])
  useEffect(() => {
    if (!IS_TOUCH) input.current?.focus() // phones: the keyboard only when the input is tapped
  })
  const online = s.signal > 0 || s.montage
  // Enter on an empty line fast-forwards; so that a run of those presses doesn't also send the
  // next prefilled reply unread, a reply can only be sent a moment after it appears
  const suggestAt = useRef(0)
  useEffect(() => {
    if (s.suggest) suggestAt.current = performance.now()
  }, [s.suggest])
  useEffect(() => {
    const key = (e) => {
      const st = G()
      // Alt/Ctrl+digit switches tabs; it must not also pick a reply (Windows: Alt+1 has e.key '1')
      if (!st.choice || !online || e.altKey || e.ctrlKey || e.metaKey) return
      const n = Number(e.key)
      const opts = st.choice.options
      if (n >= 1 && n <= opts.length) {
        e.preventDefault()
        st.choice.resolve(opts[n - 1].key)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [online])

  const submit = (e) => {
    e.preventDefault()
    if (!online) return
    if (s.suggest) {
      if (performance.now() - suggestAt.current < 700) return
      emit('sent')
      return
    }
    if (s.inputLocked || s.choice) return
    // EN run 12-14: Enter on the grey ghost ('/whois dimitri') sends it, like Tab
    const v = !text.trim() && s.ircGhost ? s.ircGhost : text
    if (!v.trim()) return hurry()
    setText('')
    freeLine(v)
  }

  let box
  if (!online) box = <div className="irc-input off">{t('offline')}</div>
  else if (s.choice)
    box = (
      <div className="irc-choices">
        {s.choice.options.map((o, i) => (
          <button key={o.key} onClick={() => s.choice.resolve(o.key)}>
            <kbd>{i + 1}</kbd> {L(o.text)}
          </button>
        ))}
      </div>
    )
  else if (s.inputLocked) box = <div className="irc-input off">{L(s.inputLocked)}</div>
  else
    box = (
      <form onSubmit={submit} className="irc-form">
        <span className="me">&lt;{s.nick}&gt;</span>
        <input
          ref={input}
          value={s.suggest ?? text}
          readOnly={!!s.suggest}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // Tab completes a nick or a /command, like a real IRC client (Shuyang 12-06)
            if (e.key !== 'Tab' || s.suggest) return
            e.preventDefault()
            const m = text.match(/(\S*)$/)
            const word = m[1].toLowerCase()
            // grey ghost text in the empty input (ch2 2-9 '/whois dimitri'): Tab takes it
            if (!text && s.ircGhost) return setText(s.ircGhost)
            if (!word) return
            const st = G()
            const pool = word.startsWith('/')
              ? ['/help', '/whois', '/names', '/me', '/away', '/topic', '/quit']
              : ['dimitri', 'ranger-bot', st.nick]
            const hit = pool.find((w) => w.toLowerCase().startsWith(word) && w.toLowerCase() !== word)
            if (!hit) return
            const head = text.slice(0, text.length - m[1].length)
            const tail = word.startsWith('/') ? ' ' : head.trim() ? ' ' : ': '
            setText(head + hit + tail)
          }}
          placeholder={s.ircGhost || L(s.inputHint) || t('typeHere')}
          className={s.suggest ? 'suggest' : ''}
        />
        {s.suggest && !IS_TOUCH && <span className="send">{t('sendHint')}</span>}
        {IS_TOUCH && <button type="submit" className={'t-send' + (s.suggest ? ' glow' : '')}>↵</button>}
      </form>
    )
  return (
    <div className="pane irc">
      <div className="topic">#campus-watch · {s.topic}</div>
      <div className="irc-log" ref={list}>
        {s.messages.map((m, i) => (
          <Line key={i} m={m} />
        ))}
      </div>
      {box}
    </div>
  )
}

function Term() {
  const s = useGame()
  const [text, setText] = useState('')
  const list = useRef()
  const input = useRef()
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [s.term.lines.length])
  useEffect(() => {
    if (!IS_TOUCH) input.current?.focus() // phones: the keyboard only when the input is tapped
  })
  // the prefilled name is selected, so typing replaces it (playtest: "yao" + "ro" = "yaoro")
  useEffect(() => {
    const t = setTimeout(() => input.current?.select(), 30)
    return () => clearTimeout(t)
  }, [s.ldap.value, s.ldap.error])
  const submit = (e) => {
    e.preventDefault()
    // still printing (cat humans.txt): Enter skips to the end, and what was typed waits for the
    // prompt, like typeahead in a real shell (EN blind run: new input interleaved with the output)
    if (G().term.busy) return G().termSet({ stop: true })
    // EN run 12-14: Enter on the grey ghost (`git commit`, `today`) takes it, as Tab does
    const v = !text && hint && !G().term.secret ? hint : text
    setText('')
    if (G().term.raw) return G().term.raw(v)
    termLine(v)
  }
  const hint = s.term.hint
  const lit = useMemo(() => highlight(s.term.lines), [s.term.lines])
  return (
    <div className="pane term" onClick={() => input.current?.focus()}>
      <div className="term-log" ref={list}>
        {lit}
        <form onSubmit={submit} className="term-form">
          {!s.term.busy && <span>{promptParts(s.term.prompt)}&nbsp;</span>}
          <span className="term-in">
            <input ref={input} type={s.term.secret ? 'password' : 'text'} value={text} onKeyDown={(e) => { if (e.key !== 'Tab') return; e.preventDefault(); if (hint && !text) { setText(hint); emit('typing'); return } const r = termComplete(text); if (r.text != null) { setText(r.text); emit('typing') } else if (r.list) { G().termPrint(`${G().term.prompt} ${text}`); G().termPrint(r.list) } }} onChange={(e) => { setText(e.target.value); emit('typing') }} spellCheck={false} autoComplete="off" />
            {hint && !text && !s.term.busy && <span className="ghost">{hint}</span>}
          </span>
          {IS_TOUCH && <button type="submit" className="t-send">↵</button>}
        </form>
      </div>
    </div>
  )
}

function Notes() {
  useT()
  const s = useGame()
  return (
    <div className="pane notes">
      {s.objective && (
        <section>
          <h4>{t('objective')}</h4>
          <p>{keys(s.objective)}</p>
        </section>
      )}
      {s.checklist.length > 0 && (
        <section>
          <h4>{t('checklist')}</h4>
          {s.checklist.map((c, i) => (
            <p key={i}>{c.done ? '[x]' : '[ ]'} {L(c.text)}{c.note ? ` —— ${L(c.note)}` : ''}</p>
          ))}
        </section>
      )}
      {s.notes.length > 0 && (
        <section>
          {s.notes.map((n, i) => (
            <p key={i}>· {L(n)}</p>
          ))}
        </section>
      )}
      {s.names.length > 0 && (
        <section>
          <h4>{t('names')} · {t('nameCount', foundIn(s.names).length)}</h4>
          <p className="names">{s.names.map((n) => n.name).join(' · ')}</p>
        </section>
      )}
    </div>
  )
}

function Boot() {
  const s = useGame()
  return (
    <div className="pane boot">
      <div className="prism-logo">◭</div>
      {s.bootLines.map((l, i) => (
        <div key={i}>{wifiLine(l, s.signal) || l || ' '}</div>
      ))}
    </div>
  )
}

function Ldap() {
  const s = useGame()
  const [v, setV] = useState(s.ldap.value)
  const input = useRef()
  useEffect(() => setV(s.ldap.value), [s.ldap.value, s.ldap.error])
  useEffect(() => {
    if (!IS_TOUCH) input.current?.focus() // phones: the keyboard only when the input is tapped
  })
  // the prefilled name is selected, so typing replaces it (playtest: "yao" + "ro" = "yaoro")
  useEffect(() => {
    const t = setTimeout(() => input.current?.select(), 30)
    return () => clearTimeout(t)
  }, [s.ldap.value, s.ldap.error])
  const submit = (e) => {
    e.preventDefault()
    const name = v.trim().toLowerCase()
    if (!/^[a-z]{3,10}$/.test(name)) {
      G().set({ ldap: { ...s.ldap, warn: 'Lowercase letters only, 3–10 chars.' } })
      return
    }
    emit('ldap', name)
  }
  return (
    <div className="pane boot ldap">
      <div className="prism-logo">◭</div>
      <div>Logoog Directory · New User</div>
      {s.ldap.error ? (
        s.ldap.error.map((l, i) => <div key={i} className={i === 0 ? 'err' : ''}>{l}</div>)
      ) : (
        <div>Choose your LDAP username (lowercase letters, 3–10 chars):</div>
      )}
      <form onSubmit={submit}>
        &gt; <input ref={input} value={v} maxLength={10} onChange={(e) => setV(e.target.value)} spellCheck={false} />
      </form>
      {s.ldap.warn && <div className="warn">{s.ldap.warn}</div>}
    </div>
  )
}

export function Prismbook() {
  useT()
  const s = useGame()
  useEffect(() => {
    const k = (e) => {
      // e.code, not e.key: on a Mac, Option+1 types "¡". Ctrl+digit works too (some Mac
      // setups and input methods swallow Option+digit); Cmd+digit is left to the browser.
      const d = { Digit1: 1, Digit2: 2, Digit3: 3, Numpad1: 1, Numpad2: 2, Numpad3: 3 }[e.code]
      if ((e.altKey || e.ctrlKey) && !e.metaKey && d) {
        const tab = ['irc', 'term', 'notes'][d - 1]
        if (tab === 'term' && !G().termOpen) return
        G().set({ tab })
        e.preventDefault()
      }
      // scrollback from the keyboard too (EN run 12-14: cat output scrolled off with no way back): PageUp/PageDown,
      // Shift+↑/↓ (plain ↑/↓ stay with the terminal's history)
      const up = e.code === 'PageUp' || (e.shiftKey && e.code === 'ArrowUp')
      const down = e.code === 'PageDown' || (e.shiftKey && e.code === 'ArrowDown')
      if (up || down) {
        const log = [...document.querySelectorAll('.prism .term-log, .prism .irc-log')].find((x) => x.offsetParent)
        if (log) { log.scrollBy({ top: (up ? -0.8 : 0.8) * log.clientHeight }); e.preventDefault() }
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  const main = s.screen === 'main'
  return (
    <div className="prism-wrap">
      <div className="prism">
        <div className="prism-bar">
          {main && (
            <div className="tabs">
              {['irc', ...(s.termOpen ? ['term'] : []), 'notes'].map((tab, i) => (
                <button key={tab} className={s.tab === tab ? 'on' : ''} onClick={() => s.set({ tab })}>
                  {t(tab)} <small>{IS_MAC ? '⌥' : 'Alt+'}{tab === 'notes' ? 3 : i + 1}</small>
                </button>
              ))}
            </div>
          )}
          <div className="right">
            <span className="prism-net">{s.signal > 0 ? 'Logoog-Campus-Guest' : t('noSignal')} <Bars n={s.signal} /></span>
            <Battery v={s.battery} charging={plugged(s)} />
            <span className="clock">{s.clock}</span>
          </div>
        </div>
        {s.screen === 'boot' && <Boot />}
        {s.screen === 'ldap' && <Ldap />}
        {main && s.tab === 'irc' && <Irc />}
        {main && s.tab === 'term' && <Term />}
        {main && s.tab === 'notes' && <Notes />}
        <div className="prism-foot">
          {main && <span className="keys">{t('ircKeys')}</span>}
          {s.lidLocked ? '' : <span><kbd>Esc</kbd> {t('closeLid')}</span>}
        </div>
      </div>
      <div className="prism-base" />
    </div>
  )
}
