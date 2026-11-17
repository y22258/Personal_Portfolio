/** Opening "choose your class" screen: the character on a pedestal, ◀ ▶ to switch, three ways in. */
import { useEffect, useRef } from 'react'
import { CONTACT, PROFILE, has } from '../content'
import { freeRoam, openCatalog, startTour } from '../engine/actions'
import { HEROES, cycleHero, heroLabel } from '../engine/hero'
import { T } from '../i18n'
import { useUI } from '../store'
import { NowPlaying, siteName } from './common'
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
              {T('興趣角色', 'Interest')}　{i + 1} / {HEROES.length}
            </span>
            <div className="sel-dots">
              {HEROES.map((x, k) => (
                <i key={x.key} className={k === i ? 'on' : ''} />
              ))}
            </div>
          </div>
          <p className="sel-invite">{T('請挑選一個我的興趣角色，並跟我一起探索。', 'Pick one of my interests as your character and explore with me.')}</p>
          <h2 id="selName">{heroLabel(h.key)}</h2>
          <p className="sel-move">
            <b>
              {T('空白鍵｜', 'Space | ')}
              {h.move}
            </b>
            <span>{h.desc}</span>
          </p>
          <NowPlaying hero={h.key} />
          <p className="sel-note">
            {T(
              '用 ◀ ▶ 或鍵盤左右鍵切換，按空白鍵直接以這個角色自由探索。角色的操控會隨章節成長：一開始會晃、會過衝，越往後越精準。',
              'Switch with ◀ ▶ or the left/right keys; press Space to explore freely as this character. The controls grow with each chapter: wobbly and overshooting at first, more precise as you go.',
            )}
          </p>
        </div>
        <div className="sel-go">
          <p className="me">{PROFILE.intro}</p>
          <div className="entries">
            <button ref={first} type="button" className="entry" style={{ background: '#2F6E5E', color: '#fff' }} onClick={startTour}>
              <b>{T('▶ 完整旅程', '▶ Full tour')}</b>
            </button>
            <button type="button" className="entry" style={{ background: '#F4EBDD', color: '#2B1D2E' }} onClick={freeRoam}>
              <b>{T('◆ 自由探索', '◆ Explore freely')}</b>
            </button>
            <button type="button" className="entry" style={{ background: '#F2B33D', color: '#2B1D2E' }} onClick={openCatalog}>
              <b>{T('■ 圖書目錄', '■ Catalogue')}</b>
            </button>
          </div>
          <p className="sel-quick">
            {has(CONTACT.resume) && (
              <a href={CONTACT.resume} target="_blank" rel="noopener noreferrer">
                {T('履歷', 'Résumé')}
              </a>
            )}
            {has(CONTACT.linkedin) && (
              <a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer">
                LinkedIn
              </a>
            )}
            {has(CONTACT.email) && <a href={'mailto:' + CONTACT.email}>Email</a>}
          </p>
        </div>
      </div>
    </div>
  )
}
