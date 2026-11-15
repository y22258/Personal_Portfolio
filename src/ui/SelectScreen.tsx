/** Opening "choose your class" screen: the character on a pedestal, ◀ ▶ to switch, three ways in. */
import { useEffect, useRef } from 'react'
import { PROFILE } from '../content'
import { freeRoam, openCatalog, startTour } from '../engine/actions'
import { HEROES, cycleHero, heroLabel } from '../engine/hero'
import { useUI } from '../store'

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
        <span className="role">{PROFILE.role}</span>
        <h1>{PROFILE.name}的書店街</h1>
        <p className="tagline">{PROFILE.tagline}</p>
      </div>
      <button type="button" className="sel-arrow l" aria-label="上一個角色" onClick={() => cycleHero(-1)}>
        ◀
      </button>
      <button type="button" className="sel-arrow r" aria-label="下一個角色" onClick={() => cycleHero(1)}>
        ▶
      </button>
      {!ready && <div className="sel-loading">角色準備中…</div>}
      <div className="sel-bottom" role="dialog" aria-modal="true" aria-labelledby="selName">
        <div className="sel-class">
          <div className="sel-head">
            <span className="k">
              選擇角色　{i + 1} / {HEROES.length}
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
            <b>空白鍵｜{h.move}</b>
            <span>{h.desc}</span>
          </p>
          <p style={{ margin: '8px 0 0' }}>
            <a className="btn sm" href={h.playlist} target="_blank" rel="noopener">
              ♪ {heroLabel(h.key)}歌單（Spotify）
            </a>
          </p>
          <p className="sel-note">四個角色，是我的四個興趣。用 ◀ ▶ 或鍵盤左右鍵切換。</p>
        </div>
        <div className="sel-go">
          <p className="me">{PROFILE.intro}</p>
          <div className="entries">
            <button ref={first} type="button" className="entry" style={{ background: '#2F6E5E', color: '#fff' }} onClick={startTour}>
              <b>▶ 完整旅程</b>
              <span>從出發點一路走過每一章，聽我說每一段的故事，最後走到已知的盡頭。</span>
            </button>
            <button type="button" className="entry" style={{ background: '#F4EBDD', color: '#2B1D2E' }} onClick={freeRoam}>
              <b>◆ 自由探索</b>
              <span>路上、路外都能走。越往前，地圖越少，最後是一片還沒人走過的霧。</span>
            </button>
            <button type="button" className="entry" style={{ background: '#F2B33D', color: '#2B1D2E' }} onClick={openCatalog}>
              <b>■ 圖書目錄</b>
              <span>30 秒看完所有經歷與作品，可以直接傳送到任何一站。</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
