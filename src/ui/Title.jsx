import { useState } from 'react'
import { G, useGame } from '../game/store.js'
import { t, useT } from '../game/i18n.js'
import { loadSave, startGame } from '../game/run.js'
import { Controls, lockPointer } from './GameUI.jsx'

export function TitleScreen() {
  useT()
  const lang = useGame((s) => s.lang)
  const [pick, setPick] = useState(false)
  const save = loadSave()
  const go = (ch, fromSave) => {
    lockPointer()
    startGame(ch, fromSave ? save : null)
  }
  const toggle = () => {
    const l = lang === 'zh' ? 'en' : 'zh'
    localStorage.setItem('lastcommit.lang', l)
    G().set({ lang: l })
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
            <button className={save ? 'btn ghost' : 'btn'} onClick={() => go(1)}>
              {t('newGame')}
            </button>
            <button className="btn ghost" onClick={() => setPick(true)}>
              {t('chapters')}
            </button>
          </div>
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
    </div>
  )
}
