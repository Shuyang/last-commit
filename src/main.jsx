import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'

window.__boot?.('搭建园区 / Building the campus', 60)
createRoot(document.getElementById('root')).render(<App />)

// the page's language follows the game's (URL /en/ or /zh/, else the last one picked)
import('./game/store.js').then(({ G }) => { document.documentElement.lang = G().lang === 'en' ? 'en' : 'zh-CN' })

// handwriting fonts load at boot, not on the first note (user 12-14: the text showed in a fallback, then flashed)
document.fonts?.load?.("20px 'LC Hand Latin'", 'Aa').catch(() => {})
document.fonts?.load?.("20px 'LC Hand CJK'", '名字').catch(() => {})
