import { INTERACTABLES } from './world/layout.js'

export function Hud({ locked, focus }) {
  if (!locked) {
    return (
      <div className="overlay">
        <div className="title-card">
          <p className="eyebrow">prototype 0.2</p>
          <h1>Last Commit</h1>
          <p className="sub">人类保护区 · Logoog Bayside Campus Historic Site (#A-0291) · Mountain Park, CA</p>
          <button id="start-button">点击进入</button>
          <ul className="controls">
            <li><kbd>W A S D</kbd> 移动</li>
            <li><kbd>Shift</kbd> 跑</li>
            <li><kbd>鼠标</kbd> 环顾</li>
            <li><kbd>E</kbd> 查看 / 关闭</li>
            <li><kbd>Esc</kbd> 暂停</li>
          </ul>
        </div>
      </div>
    )
  }
  const prompt = focus && INTERACTABLES.find((i) => i.id === focus)?.prompt
  return (
    <>
      <div className={`crosshair ${focus ? 'active' : ''}`} />
      {prompt && <div className="prompt"><kbd>E</kbd> {prompt}</div>}
    </>
  )
}

// Text from docs/script/ch1-baodao.md where the script has it; placeholders otherwise.
const LINES = {
  sign: ['标牌上写着 Gogol。'],
  o: ['一个字母。很重，搬不动。'],
  rv: ['一辆白色的 RV trailer，轮胎瘪了，用四个千斤顶撑着。门边贴着：遗址看护人 · 临时住所。', '（车里、Prismbook 和修太阳能板还没做进原型。）'],
  signatures: [
    '底座背面密密麻麻全是签名，马克笔、圆珠笔、刻的。',
    '有的旁边画了个笑脸，有的写着日期。最上面一行：happy bday 老丹。',
  ],
}

export function Reader({ id }) {
  if (id === 'note') return <NoteReader />
  if (id === 'plaque') return <PlaqueReader />
  return (
    <div className="line-box">
      {LINES[id].map((l, i) => (
        <p key={i}>{l}</p>
      ))}
      <p className="note-close"><kbd>E</kbd> 关闭</p>
    </div>
  )
}

function NoteReader() {
  return (
    <div className="note-backdrop">
      <article className="note-paper">
        <p className="note-meta">便签 · 用一块小石头压在长椅上</p>
        <p>给下一任看护人：</p>
        <ol>
          <li>你住的 RV 停在园区西边的旧停车场（B25 旁边）。门没锁。Prismbook 在桌上。别指望它的电池。车顶有太阳能板，线自己接。</li>
          <li>每天早上 bot 会发清单。不做也没人管，但做完了会舒服一点。</li>
          <li>喷泉里那棵树别砍。</li>
          <li>晚上很安静。真的很安静。</li>
        </ol>
        <p className="note-sign">—— Ian C.，2046.5.29</p>
        <p className="note-ps">P.S. 频道里有个老头，说是巡护员计划配的志愿陪聊。人还行。话多。</p>
        <p className="note-close"><kbd>E</kbd> 放下</p>
      </article>
    </div>
  )
}

function PlaqueReader() {
  return (
    <div className="note-backdrop">
      <article className="plaque">
        <h2>老丹</h2>
        <p>Logoog Bayside Campus · 资深员工</p>
        <p>入职：白垩纪晚期</p>
        <p>请勿攀爬</p>
        <p className="note-close"><kbd>E</kbd> 关闭</p>
      </article>
    </div>
  )
}
