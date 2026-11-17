/**
 * The 30-second catalogue: every chapter, shop and experience on one page.
 * Rendered inside the 3D site (actions jump into the world) and as the standalone
 * catalog.html page (actions become links into the world).
 */
import { useState } from 'react'
import { CHAPTERS, DOMAINS, THEMES, chIdx, chapterName, spineColor } from '../content'
import { chColor } from '../content/constants'
import { LANG, T } from '../i18n'
import { useUI } from '../store'
import { ContactRows, untitled } from './common'

interface Props {
  /** In-world: open a shop panel. Omit on the standalone page. */
  onOpen?: (themeId: string, i: number) => void
  /** In-world: teleport next to a shop. Omit on the standalone page. */
  onGoto?: (themeId: string) => void
}

const worldLink = (q: string) => './?' + q + '&lang=' + LANG

export function CatalogBody({ onOpen, onGoto }: Props) {
  const inWorld = !!onOpen
  // The in-world filter persists between openings; the page keeps its own.
  const storeDom = useUI((s) => s.catDom)
  const [pageDom, setPageDom] = useState<string | null>(null)
  const f = inWorld ? storeDom : pageDom
  const setF = (id: string | null) => (inWorld ? useUI.getState().set({ catDom: id }) : setPageDom(id))

  return (
    <div className="cat">
      <div className="cat-filter">
        <span>{T('領域', 'Field')}</span>
        <button type="button" className="chip" aria-pressed={!f} onClick={() => setF(null)}>
          {T('全部', 'All')}
        </button>
        {DOMAINS.map((d) => (
          <button key={d.id} type="button" className="chip" aria-pressed={f === d.id} onClick={() => setF(d.id)}>
            <i style={{ background: d.color }} />
            {d.label}
          </button>
        ))}
      </div>
      {CHAPTERS.map((c, i) => {
        const list = THEMES.filter((t) => chIdx(t.chapterId) === i && (!f || t.doms.includes(f)))
        if (!list.length) return null
        return (
          <section key={c.id} className="cat-ch">
            <h3>
              <i style={{ background: chColor(i) }} />
              {chapterName(i)}
              {c.years && <small>　{c.years}</small>}
            </h3>
            {!inWorld && <p className="cat-sum">{c.summary}</p>}
            <div className="cat-grid">
              {list.map((t) => (
                <article key={t.id} className="bk">
                  <div className="sp" style={{ background: chColor(i) }} />
                  <div className="in">
                    <b>{t.title}</b>
                    {t.summary && <small>{t.summary}</small>}
                    <ul className="bk-list">
                      {t.books.map((b, j) =>
                        !f || b.domains.includes(f) ? (
                          <li key={b.id}>
                            {inWorld ? (
                              <button type="button" onClick={() => onOpen!(t.id, j)}>
                                <span className="dot" style={{ background: spineColor(b) }} />
                                <span>
                                  {b.title || untitled()}
                                  <small>
                                    {b.org}
                                    {b.when && T('・', ' · ') + b.when}
                                  </small>
                                </span>
                              </button>
                            ) : (
                              <a href={worldLink(`shop=${t.id}&i=${j}`)}>
                                <span className="dot" style={{ background: spineColor(b) }} />
                                <span>
                                  {b.title || untitled()}
                                  <small>
                                    {b.org}
                                    {T('・', ' · ')}
                                    {b.when}
                                  </small>
                                  <em>{b.oneLiner}</em>
                                </span>
                              </a>
                            )}
                          </li>
                        ) : null,
                      )}
                    </ul>
                  </div>
                  <div className="acts">
                    {inWorld ? (
                      <>
                        <button type="button" onClick={() => onGoto!(t.id)}>
                          {T('帶我去這間店', 'Take me there')}
                        </button>
                        <button type="button" onClick={() => onOpen!(t.id, 0)}>
                          {T('進店翻閱', 'Browse the shop')}
                        </button>
                      </>
                    ) : (
                      <>
                        <a href={worldLink('goto=' + t.id)}>{T('帶我去這間店', 'Take me there')}</a>
                        <a href={worldLink('shop=' + t.id)}>{T('進店翻閱', 'Browse the shop')}</a>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )
      })}
      <ContactRows />
    </div>
  )
}
