/**
 * The 30-second catalogue: every chapter, shop and experience on one page.
 * Rendered inside the 3D site (actions jump into the world) and as the standalone
 * catalog.html page (actions become links into the world).
 */
import { useState } from 'react'
import { CHAPTERS, DOMAINS, THEMES, chIdx, spineColor } from '../content'
import { chColor } from '../content/constants'
import { useUI } from '../store'
import { ContactRows } from './common'

interface Props {
  /** In-world: open a shop panel. Omit on the standalone page. */
  onOpen?: (themeId: string, i: number) => void
  /** In-world: teleport next to a shop. Omit on the standalone page. */
  onGoto?: (themeId: string) => void
}

const worldLink = (q: string) => './?' + q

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
        <span>領域</span>
        <button type="button" className="chip" aria-pressed={!f} onClick={() => setF(null)}>
          全部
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
              第{i + 1}章・{c.title}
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
                                {b.title || '未命名的經歷'}
                              </button>
                            ) : (
                              <a href={worldLink(`shop=${t.id}&i=${j}`)}>
                                <span className="dot" style={{ background: spineColor(b) }} />
                                <span>
                                  {b.title || '未命名的經歷'}
                                  <small>
                                    {b.org}・{b.when}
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
                          帶我去這間店
                        </button>
                        <button type="button" onClick={() => onOpen!(t.id, 0)}>
                          進店翻閱
                        </button>
                      </>
                    ) : (
                      <>
                        <a href={worldLink('goto=' + t.id)}>帶我去這間店</a>
                        <a href={worldLink('shop=' + t.id)}>進店翻閱</a>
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
