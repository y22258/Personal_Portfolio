/** Bottom-centre dialog: tour narration, "E to enter", and the fog lines. */
import { CHAPTERS, CONTACT, chIdx, has, themeById } from '../content'
import { FOG_LINES } from '../content/constants'
import { backToContact, endTour, nextTour, openContact, openKiosk, openShop } from '../engine/actions'
import { useUI } from '../store'
import { Todo } from './common'

export function Prompt() {
  const p = useUI((s) => s.prompt)
  const overlay = useUI((s) => s.overlay)
  if (!p || overlay === 'intro') return null
  return <div className="hud prompt">{body(p)}</div>
}

function body(p: NonNullable<ReturnType<typeof useUI.getState>['prompt']>) {
  switch (p.kind) {
    case 'tour-shop': {
      const th = themeById(p.themeId)!
      const ci = chIdx(th.chapterId)
      return (
        <div className="dlg">
          <span className="k">
            完整旅程 {p.idx + 1} / {p.len}・第{ci + 1}章 {CHAPTERS[ci].title}
          </span>
          <span className="h">
            {th.title}・{th.books.length} 本
          </span>
          <p>{p.arrived ? <Todo v={th.summary} label="主題說明" /> : '前往中…'}</p>
          <div className="acts">
            <button type="button" className="btn sm" onClick={endTour}>
              結束旅程，自由探索
            </button>
            {p.arrived && (
              <button type="button" className="btn sm" onClick={() => openShop(th.id)}>
                進店看看
              </button>
            )}
            <button type="button" className="btn sm primary" onClick={nextTour}>
              下一站 →
            </button>
          </div>
        </div>
      )
    }
    case 'tour-contact':
      return (
        <div className="dlg">
          <span className="k">
            完整旅程 {p.idx + 1} / {p.len}
          </span>
          <span className="h">聯絡站</span>
          <p>{p.arrived ? (has(CONTACT.closing) ? CONTACT.closing : '已知的路走到這裡。') : '前往中…'}</p>
          <div className="acts">
            <button type="button" className="btn sm" onClick={endTour}>
              結束旅程
            </button>
            {p.arrived && (
              <button type="button" className="btn sm" onClick={openContact}>
                看聯絡方式
              </button>
            )}
            <button type="button" className="btn sm primary" onClick={nextTour}>
              繼續往前 →
            </button>
          </div>
        </div>
      )
    case 'tour-edge':
      return (
        <div className="dlg">
          <span className="k">完整旅程・最後一站</span>
          <span className="h">已知的盡頭</span>
          <p>{p.arrived ? '旅程在這裡結束，但路沒有。前面是還不知道的事，想走就繼續往霧裡走。' : '前往中…'}</p>
          <div className="acts">
            <button type="button" className="btn sm primary" onClick={endTour}>
              自己往前走
            </button>
          </div>
        </div>
      )
    case 'near-shop': {
      const th = themeById(p.themeId)!
      return (
        <div className="dlg">
          <span className="k">
            第{chIdx(th.chapterId) + 1}章・{th.books.length} 段經歷
          </span>
          <span className="h">{th.title}</span>
          <p>{has(th.summary) ? th.summary : th.books.map((b) => b.title).join('、')}</p>
          <div className="acts">
            <button type="button" className="btn sm primary" onClick={() => openShop(th.id)}>
              E　進店翻閱
            </button>
          </div>
        </div>
      )
    }
    case 'near-kiosk':
      return (
        <div className="dlg">
          <span className="h">{p.label}</span>
          <div className="acts">
            <button type="button" className="btn sm primary" onClick={() => openKiosk(p.key)}>
              E　打開
            </button>
          </div>
        </div>
      )
    case 'fog': {
      let line = FOG_LINES[0][1]
      for (const [atD, txt] of FOG_LINES) if (p.walked >= atD) line = txt
      return (
        <div className="dlg fog">
          <span className="k">
            未知領域・已走 {p.walked} m・最遠 {p.farthest} m
          </span>
          <p>{line}</p>
          {p.walked >= 220 && (
            <div className="acts">
              <button type="button" className="btn sm primary" onClick={backToContact}>
                回聯絡站
              </button>
            </div>
          )}
        </div>
      )
    }
  }
}
