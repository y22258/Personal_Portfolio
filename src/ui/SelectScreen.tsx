/** Opening "choose your class" screen: the character on a pedestal, ◀ ▶ to switch, three ways in. */
import { useEffect, useRef } from 'react'
import { PROFILE } from '../content'
import { freeRoam, openCatalog, startTour } from '../engine/actions'
import { HEROES, cycleHero, heroLabel } from '../engine/hero'
import { T } from '../i18n'
import { useUI } from '../store'
import { playlistLabel, siteName } from './common'
import { LangToggle } from './LangToggle'

export function SelectScreen() {
  const overlay = useUI((s) => s.overlay)
  const heroKey = useUI((s) => s.heroKey)
  const ready = useUI((s) => s.modelsReady)
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (overlay === 'intro') first.current?.focus()
  }, [overlay])
  if (overlay !== 'intro') return null

  const i = Math.max(0, HEROES.findIndex((h) => h.key === heroKey))
  const h = HEROES[i]
  return (
    <div className="overlay select">
      <div className="sel-top">
        <LangToggle className="btn sm sel-lang" />
        <span className="role">{PROFILE.role}</span>
        <h1>{siteName()}</h1>
        <p className="tagline">{PROFILE.tagline}</p>
      </div>
      <button type="button" className="sel-arrow l" aria-label={T('上一個角色', 'Previous character')} onClick={() => cycleHero(-1)}>
        ◀
      </button>
      <button type="button" className="sel-arrow r" aria-label={T('下一個角色', 'Next character')} onClick={() => cycleHero(1)}>
        ▶
      </button>
      {!ready && <div className="sel-loading">{T('角色準備中…', 'Getting the characters ready…')}</div>}
      <div className="sel-bottom" role="dialog" aria-modal="true" aria-labelledby="selName">
        <div className="sel-class">
          <div className="sel-head">
            <span className="k">
              {T('選擇角色', 'Choose a character')}　{i + 1} / {HEROES.length}
            </span>
            <div className="sel-dots">
              {HEROES.map((x, k) => (
                <i key={x.key} className={k === i ? 'on' : ''} />
              ))}
            </div>
          </div>
          <h2 id="selName">{heroLabel(h.key)}</h2>
          <p>{h.doing}</p>
          <p className="sel-move">
            <b>
              {T('空白鍵｜', 'Space | ')}
              {h.move}
            </b>
            <span>{h.desc}</span>
          </p>
          <p style={{ margin: '8px 0 0' }}>
            <a className="btn sm" href={h.playlist} target="_blank" rel="noopener">
              {playlistLabel(heroLabel(h.key))}
            </a>
          </p>
          <p className="sel-note">
            {T('四個角色，是我的四個興趣。用 ◀ ▶ 或鍵盤左右鍵切換。', 'The four characters are my four interests. Switch with ◀ ▶ or the left/right keys.')}
          </p>
        </div>
        <div className="sel-go">
          <p className="me">{PROFILE.intro}</p>
          <div className="entries">
            <button ref={first} type="button" className="entry" style={{ background: '#2F6E5E', color: '#fff' }} onClick={startTour}>
              <b>{T('▶ 完整旅程', '▶ Full tour')}</b>
              <span>
                {T(
                  '從出發點一路走過每一章，聽我說每一段的故事，最後走到已知的盡頭。',
                  'Walk every chapter from the start, hear the story of each stop, and end at the edge of the known.',
                )}
              </span>
            </button>
            <button type="button" className="entry" style={{ background: '#F4EBDD', color: '#2B1D2E' }} onClick={freeRoam}>
              <b>{T('◆ 自由探索', '◆ Explore freely')}</b>
              <span>
                {T(
                  '路上、路外都能走。越往前，地圖越少，最後是一片還沒人走過的霧。',
                  'Walk on or off the road. The further you go the less map there is, until only fog no one has walked.',
                )}
              </span>
            </button>
            <button type="button" className="entry" style={{ background: '#F2B33D', color: '#2B1D2E' }} onClick={openCatalog}>
              <b>{T('■ 圖書目錄', '■ Catalogue')}</b>
              <span>{T('30 秒看完所有經歷與作品，可以直接傳送到任何一站。', 'Every experience and project in 30 seconds, with a jump to any stop.')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
