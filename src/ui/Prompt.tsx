/** Bottom-centre dialog: tour narration, "E to enter", and the fog lines. */
import { CHAPTERS, CONTACT, chIdx, chapterNo, has, themeById } from '../content'
import { FOG_LINES } from '../content/constants'
import { backToContact, endTour, nextTour, openContact, openKiosk, openShop } from '../engine/actions'
import { T } from '../i18n'
import { useUI } from '../store'
import { Todo } from './common'

export function Prompt() {
  const p = useUI((s) => s.prompt)
  const overlay = useUI((s) => s.overlay)
  if (!p || overlay === 'intro') return null
  return <div className="hud prompt">{body(p)}</div>
}

const onTheWay = () => T('前往中…', 'On the way…')
const tourK = (idx: number, len: number) => T('完整旅程 ', 'Full tour ') + (idx + 1) + ' / ' + len

function body(p: NonNullable<ReturnType<typeof useUI.getState>['prompt']>) {
  switch (p.kind) {
    case 'tour-shop': {
      const th = themeById(p.themeId)!
      const ci = chIdx(th.chapterId)
      return (
        <div className="dlg">
          <span className="k">
            {tourK(p.idx, p.len)}
            {T('・', ' · ')}
            {chapterNo(ci)} {CHAPTERS[ci].title}
          </span>
          <span className="h">
            {th.title}
            {T('・' + th.books.length + ' 本', ' · ' + th.books.length + (th.books.length === 1 ? ' book' : ' books'))}
          </span>
          <p>{p.arrived ? <Todo v={th.summary} label={T('主題說明', 'theme summary')} /> : onTheWay()}</p>
          <div className="acts">
            <button type="button" className="btn sm" onClick={endTour}>
              {T('結束旅程，自由探索', 'End tour, explore freely')}
            </button>
            {p.arrived && (
              <button type="button" className="btn sm" onClick={() => openShop(th.id)}>
                {T('進店看看', 'Step inside')}
              </button>
            )}
            <button type="button" className="btn sm primary" onClick={nextTour}>
              {T('下一站 →', 'Next stop →')}
            </button>
          </div>
        </div>
      )
    }
    case 'tour-contact':
      return (
        <div className="dlg">
          <span className="k">{tourK(p.idx, p.len)}</span>
          <span className="h">{T('聯絡站', 'Contact post')}</span>
          <p>{p.arrived ? (has(CONTACT.closing) ? CONTACT.closing : T('已知的路走到這裡。', 'This is where the known road ends.')) : onTheWay()}</p>
          <div className="acts">
            <button type="button" className="btn sm" onClick={endTour}>
              {T('結束旅程', 'End tour')}
            </button>
            {p.arrived && (
              <button type="button" className="btn sm" onClick={openContact}>
                {T('看聯絡方式', 'Contact details')}
              </button>
            )}
            <button type="button" className="btn sm primary" onClick={nextTour}>
              {T('繼續往前 →', 'Keep going →')}
            </button>
          </div>
        </div>
      )
    case 'tour-edge':
      return (
        <div className="dlg">
          <span className="k">{T('完整旅程・最後一站', 'Full tour · last stop')}</span>
          <span className="h">{T('已知的盡頭', 'The edge of the known')}</span>
          <p>
            {p.arrived
              ? T(
                  '旅程在這裡結束，但路沒有。前面是還不知道的事，想走就繼續往霧裡走。',
                  "The tour ends here, but the road doesn't. Ahead is what nobody knows yet. Walk on into the fog if you like.",
                )
              : onTheWay()}
          </p>
          <div className="acts">
            <button type="button" className="btn sm primary" onClick={endTour}>
              {T('自己往前走', 'Walk on alone')}
            </button>
          </div>
        </div>
      )
    case 'near-shop': {
      const th = themeById(p.themeId)!
      const n = th.books.length
      return (
        <div className="dlg">
          <span className="k">
            {chapterNo(chIdx(th.chapterId))}
            {T('・' + n + ' 段經歷', ' · ' + n + (n === 1 ? ' experience' : ' experiences'))}
          </span>
          <span className="h">{th.title}</span>
          <p>{has(th.summary) ? th.summary : th.books.map((b) => b.title).join(T('、', ', '))}</p>
          <div className="acts">
            <button type="button" className="btn sm primary" onClick={() => openShop(th.id)}>
              {T('E　進店翻閱', 'E　Browse the shop')}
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
              {T('E　打開', 'E　Open')}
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
            {T(
              '未知領域・已走 ' + p.walked + ' m・最遠 ' + p.farthest + ' m',
              'Unknown territory · walked ' + p.walked + ' m · farthest ' + p.farthest + ' m',
            )}
          </span>
          <p>{line}</p>
          {p.walked >= 220 && (
            <div className="acts">
              <button type="button" className="btn sm primary" onClick={backToContact}>
                {T('回聯絡站', 'Back to the contact post')}
              </button>
            </div>
          )}
        </div>
      )
    }
  }
}
