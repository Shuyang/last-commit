import { useEffect, useRef, useState } from 'react'
import { G, langUrl, useGame } from '../game/store.js'
import { t, useT } from '../game/i18n.js'
import { loadSave, startGame } from '../game/run.js'
import { CATALOG, TOTAL, everFound } from '../game/names.js'
import { Controls, lockPointer } from './GameUI.jsx'
const cleared = () => { try { return localStorage.getItem('lastcommit.cleared') === '1' } catch { return false } }

// Every name ever copied, across playthroughs (names.md: the achievement page). Unfound ones are
// blank lines: neither the name nor the place is given away.
function NamesPage({ back }) {
  const all = everFound()
  const n = CATALOG.filter((c) => all.includes(c[0])).length
  // keyboard paging (zh blind run 12-15: only the mouse wheel moved it); Esc goes back
  const list = useRef(null)
  useEffect(() => {
    const k = (e) => {
      const el = list.current
      if (e.code === 'Escape' || e.code === 'Backspace') return back()
      if (!el) return
      const page = el.clientHeight * 0.85
      const d = { ArrowDown: 60, KeyS: 60, ArrowUp: -60, KeyW: -60, PageDown: page, Space: page, PageUp: -page }[e.code]
      if (d) { e.preventDefault(); el.scrollBy({ top: d, behavior: 'smooth' }) }
      if (e.code === 'Home') el.scrollTo({ top: 0 })
      if (e.code === 'End') el.scrollTo({ top: el.scrollHeight })
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [back])
  return (
    <div className="names-page">
      <p className="names-head">names found: {n} / {TOTAL}{n === TOTAL ? ' · everyone you could find' : ''}</p>
      {n === 0 ? (
        <p className="names-none">{t('nobody')}</p>
      ) : (
        <ol className="names-list" ref={list} tabIndex={-1}>
          {CATALOG.map(([name, place]) =>
            all.includes(name) ? (
              <li key={name}>{name === 'Lan Shen' ? (G().lang === 'en' ? 'Lan Shen (沈岚)' : 'Lan Shen（沈岚）') : name} <small>· {place}</small></li>
            ) : (
              <li key={name} className="blank">__________</li>
            ),
          )}
        </ol>
      )}
      <button className="btn ghost small" onClick={back}>{t('back')}</button>
    </div>
  )
}

export function TitleScreen() {
  useT()
  const lang = useGame((s) => s.lang)
  const [pick, setPick] = useState(false)
  const save = loadSave()
  const go = (ch, fromSave, newGame) => {
    lockPointer()
    startGame(ch, fromSave ? save : null, { newGame })
  }
  const toggle = () => {
    const l = lang === 'zh' ? 'en' : 'zh'
    localStorage.setItem('lastcommit.lang', l)
    G().set({ lang: l })
    history.replaceState(null, '', langUrl(l))
    document.documentElement.lang = l === 'en' ? 'en' : 'zh-CN'
  }
  return (
    <div className="overlay title">
      <div className="title-card">
        <p className="eyebrow">Logoog · B21–B25</p>
        <h1>Last Commit</h1>
        <p className="sub">{t('subtitle')}</p>
        {!pick ? (
          <div className="menu">
            {save && (
              <button className="btn" onClick={() => go(save.chapter, true)}>
                {t('cont')} · {t('ch')[save.chapter]}
              </button>
            )}
            <button className={save ? 'btn ghost' : 'btn'} onClick={() => go(1, false, true)}>
              {t('newGame')}
            </button>
            <button className="btn ghost" onClick={() => setPick(true)}>
              {t('chapters')}
            </button>
            {/* only after the first full playthrough (Shuyang 12-07) */}
            {cleared() && (
              <button className="btn ghost" onClick={() => setPick('names')}>
                {t('namesPage')}
              </button>
            )}
          </div>
        ) : pick === 'names' ? (
          <NamesPage back={() => setPick(false)} />
        ) : (
          <div className="menu">
            {[1, 2, 3, 4, 5].map((c) => ( // five chapters (12-06); internal chapter 6 is the second half of 5
              <button key={c} className="btn ghost" onClick={() => go(c)}>
                {t('ch')[c]}
              </button>
            ))}
            <button className="btn ghost small" onClick={() => setPick(false)}>
              {t('back')}
            </button>
          </div>
        )}
        <Controls />
        <p className="foot">
          <button className="link" onClick={toggle}>{t('lang')}</button> · {t('lite')}
          {t('langNote') && <><br />{t('langNote')}</>}
        </p>
      </div>
      {/* user 12-20: a visible date for search (fresh result); same date as the page's dateModified */}
      <time dateTime={__BUILD_DATE__} style={{ position: 'absolute', right: 14, bottom: 10, fontSize: 11, letterSpacing: '.06em', opacity: 0.45, pointerEvents: 'none' }}>
        {t('updated', __BUILD_DATE__)}
      </time>
    </div>
  )
}
