/**
 * Opening "choose your interest" screen. The character stands in the middle with its lamp;
 * the one lit sheet is the chosen interest, with the one action (start the tour).
 * Everything else — the other ways in, the links — waits in the dark until you reach for it.
 */
import { useEffect, useRef } from 'react'
import { CONTACT, PROFILE, has } from '../content'
import { freeRoam, openCatalog, startTour } from '../engine/actions'
import { HEROES, cycleHero, heroLabel } from '../engine/hero'
import { T } from '../i18n'
import { useUI } from '../store'
import { NowPlaying } from './common'
import { LangToggle } from './LangToggle'
import { ThemeToggle } from './ThemeToggle'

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
      <div className="sel-id">
        <b>{PROFILE.name}</b>
        <span>{PROFILE.role}</span>
        <p className="me">{PROFILE.intro}</p>
      </div>
      <div className="sel-tools">
        <LangToggle className="unlit-btn" />
        <ThemeToggle />
      </div>
      <h1 className="sel-title">{PROFILE.tagline}</h1>

      <button type="button" className="sel-arrow l" aria-label={T('上一個角色', 'Previous character')} onClick={() => cycleHero(-1)}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M12.5 4 6.5 10l6 6" />
        </svg>
      </button>
      <button type="button" className="sel-arrow r" aria-label={T('下一個角色', 'Next character')} onClick={() => cycleHero(1)}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="m7.5 4 6 6-6 6" />
        </svg>
      </button>
      {!ready && <div className="sel-loading">{T('角色準備中…', 'Getting the characters ready…')}</div>}

      <div className="sel-card" role="dialog" aria-modal="true" aria-labelledby="selName">
        <span className="k">
          {T('興趣', 'Interest')} {i + 1} / {HEROES.length}
        </span>
        <h2 id="selName">{heroLabel(h.key)}</h2>
        <p className="desc">{h.desc}</p>
        <p className="move">{T('特色動作：' + h.move + '（空白鍵）', 'Your move: ' + h.move + ' (Space)')}</p>
        <NowPlaying hero={h.key} />
        <p className="note">
          {T('角色的操控會隨章節成長：一開始會晃、會過衝，越往後越精準。', 'The controls grow with each chapter: wobbly at first, more precise as you go.')}
        </p>
        <div className="sel-card-foot">
          <div className="sel-dots" aria-hidden="true">
            {HEROES.map((x, k) => (
              <i key={x.key} className={k === i ? 'on' : ''} />
            ))}
          </div>
          <button ref={first} type="button" className="btn primary" onClick={startTour}>
            {T('開始旅程', 'Start the tour')}
          </button>
        </div>
      </div>

      <div className="sel-more">
        <button type="button" className="unlit-btn" onClick={freeRoam}>
          {T('自由探索', 'Explore freely')}
        </button>
        <button type="button" className="unlit-btn" onClick={openCatalog}>
          {T('圖書目錄', 'Catalogue')}
        </button>
      </div>
      <p className="sel-links">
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
  )
}
