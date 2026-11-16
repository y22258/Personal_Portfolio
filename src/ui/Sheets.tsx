/** Full-screen panels: a shop's shelf, the contact kiosk, the catalogue and the backpack. */
import { useEffect, useRef, type ReactNode } from 'react'
import { CHAPTERS, CONTACT, INTERESTS, PROFILE, THEMES, chIdx, chapterName, domOf, has, spineColor, themeById } from '../content'
import { PACK_NAMES } from '../content/constants'
import { closeOverlay, goContact, goFog, goNextShop, gotoShop, openCatalog, openShop } from '../engine/actions'
import { shops } from '../engine/world'
import { T } from '../i18n'
import { useUI } from '../store'
import { CatalogBody } from './Catalog'
import { ContactRows, Todo, untitled } from './common'
import { HoverDemo } from './HoverDemo'
import { ANIM, PG, PS, PixelIcon } from './pixel'

export const packTitle = () => T('背包・一路陪著我的興趣', 'Backpack · the interests I carry')

function Sheet({ labelledBy, header, headerStyle, children, foot, wide }: {
  labelledBy: string
  header: ReactNode
  headerStyle?: React.CSSProperties
  children: ReactNode
  foot?: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.querySelector('button')?.focus()
  }, [])
  return (
    <div className="overlay">
      <div ref={ref} className="sheet" role="dialog" aria-modal="true" aria-labelledby={labelledBy} style={wide === false ? { width: 'min(720px,100%)' } : undefined}>
        <header style={headerStyle}>
          <div>{header}</div>
          <button type="button" className="btn sm" onClick={closeOverlay}>
            {T('關閉', 'Close')}
          </button>
        </header>
        {children}
        {foot && <div className="foot">{foot}</div>}
      </div>
    </div>
  )
}

export function Sheets() {
  const overlay = useUI((s) => s.overlay)
  if (overlay === 'shop') return <ShopSheet />
  if (overlay === 'contact') return <ContactSheet />
  if (overlay === 'catalog') return <CatalogSheet />
  if (overlay === 'pack') return <PackSheet />
  return null
}

/* ---------------- shop ---------------- */

function ShopSheet() {
  const shop = useUI((s) => s.shop)
  const visited = useUI((s) => s.visited)
  const th = shop && themeById(shop.id)
  if (!shop || !th) return null
  const ci = chIdx(th.chapterId)
  const c = CHAPTERS[ci]
  const bi = shop.bi
  const st = th.books[bi]
  const nextTh = THEMES[THEMES.indexOf(th) + 1]
  const color = shops.find((s) => s.id === th.id)?.color

  return (
    <Sheet
      labelledBy="shopTitle"
      headerStyle={{ background: color }}
      header={
        <>
          <span className="k">
            {chapterName(ci)}
            {c.years && '　' + c.years}
          </span>
          <h2 id="shopTitle">{th.title}</h2>
          {has(th.summary) && <p className="sub">{th.summary}</p>}
        </>
      }
      foot={
        <>
          <button type="button" className="btn sm" onClick={closeOverlay}>
            {T('← 回到路上', '← Back to the road')}
          </button>
          <button type="button" className="btn sm" onClick={openCatalog}>
            {T('打開圖書目錄', 'Open the catalogue')}
          </button>
          {bi + 1 < th.books.length ? (
            <button type="button" className="btn sm primary" onClick={() => openShop(th.id, bi + 1)}>
              {T('下一本：', 'Next book: ')}
              {th.books[bi + 1].title} →
            </button>
          ) : nextTh ? (
            <button type="button" className="btn sm primary" onClick={() => goNextShop(nextTh.id)}>
              {T('前往下一間店：', 'Next shop: ')}
              {nextTh.title} →
            </button>
          ) : (
            <button type="button" className="btn sm primary" onClick={goContact}>
              {T('前往聯絡站 →', 'To the contact post →')}
            </button>
          )}
        </>
      }
    >
      <div className="body shop-body">
        <div className="shelf">
          <span className="shelf-k">{T('書架・' + th.books.length + ' 本', 'Shelf · ' + th.books.length + (th.books.length === 1 ? ' book' : ' books'))}</span>
          {th.books.map((b, j) => (
            <button key={b.id} type="button" className="shelf-book" aria-pressed={j === bi} onClick={() => openShop(th.id, j)}>
              <span className="spn" style={{ background: spineColor(b) }} />
              <span>
                <b>{b.title || untitled()}</b>
                <small>
                  {b.org}
                  {b.when && T('・', ' · ') + b.when}
                </small>
              </span>
              {visited.includes(b.id) && <i>{T('已交換', 'Traded')}</i>}
            </button>
          ))}
        </div>
        {st ? (
          <div className="detail">
            <div>
              <span className="k">
                {st.org}
                {st.when && T('・', ' · ') + st.when}
              </span>
              <h3>{st.title || untitled()}</h3>
            </div>
            {st.draft && <div className="draft">{T('草稿：這段文字還沒經過本人確認', 'Draft: this text has not been confirmed by me yet')}</div>}
            {has(st.role) && (
              <div className="role">
                {T('我的角色：', 'My role: ')}
                <b>{st.role}</b>
              </div>
            )}
            {st.demo === 'hover' ? (
              <HoverDemo key={st.id} explain={!!st.explain} />
            ) : (
              <div className="media" style={{ minHeight: 150 }}>
                {has(st.media) ? st.media : T('【作品內容】截圖／系統架構圖／影片', '[Work] screenshots / system diagram / video')}
              </div>
            )}
            <p className="one">
              <Todo v={st.oneLiner} label={T('一句話', 'one-liner')} />
            </p>
            <p className="story">
              <Todo v={st.story} label={T('導覽旁白', 'narration')} />
            </p>
            <div className="tags-row">
              {st.domains.map((d) => (
                <span key={d}>
                  <i style={{ background: domOf(d).color }} />
                  {domOf(d).label}
                </span>
              ))}
            </div>
            <span className="swap-h">{T('交換', 'The trade')}</span>
            <div className="side">
              <div className="cov" style={{ background: '#2F6E5E' }} />
              <div>
                <div className="t">{T('我借出的書', 'The book I lent')}</div>
                <div className="n">
                  <Todo v={st.gave} label={T('書名', 'book title')} />
                </div>
                <p>
                  <Todo v={st.gaveDetail} label={T('我帶進這裡的能力', 'what I brought here')} />
                </p>
                <div className="badge">{T('✓ 複本仍在我的書架上：知識不會因為借出而變少', '✓ A copy stays on my shelf: knowledge doesn\'t shrink when you lend it')}</div>
              </div>
            </div>
            <div className="swap-arrow">⇅</div>
            <div className="side">
              <div className="cov" style={{ background: spineColor(st, '#F2B33D') }} />
              <div>
                <div className="t">{T('我換回的書', 'The book I got back')}</div>
                <div className="n">
                  <Todo v={st.got} label={T('書名', 'book title')} />
                </div>
                <p>
                  <Todo v={st.gotDetail} label={T('我從這裡學到的', 'what I learned here')} />
                </p>
                <div className="badge gold">{T('已收進背包', 'In my backpack now')}</div>
              </div>
            </div>
            {has(st.quote) && <div className="quote">{st.quote}</div>}
          </div>
        ) : (
          <div className="media">{T('這個主題還沒有經歷。', 'No experiences under this theme yet.')}</div>
        )}
      </div>
    </Sheet>
  )
}

/* ---------------- contact ---------------- */

function ContactSheet() {
  const visited = useUI((s) => s.visited)
  return (
    <Sheet
      labelledBy="ctTitle"
      wide={false}
      headerStyle={{ background: '#F2B33D' }}
      header={
        <>
          <span className="k">{T('已知的路的盡頭', 'Where the known road ends')}</span>
          <h2 id="ctTitle">{T('聯絡站', 'Contact post')}</h2>
        </>
      }
      foot={
        <>
          <button type="button" className="btn sm" onClick={closeOverlay}>
            {T('← 回到路上', '← Back to the road')}
          </button>
          <button type="button" className="btn sm primary" onClick={goFog}>
            {T('往未知走 →', 'Into the unknown →')}
          </button>
        </>
      }
    >
      <div className="cat">
        <p className="big">
          {T('這一路，你陪我換到了 ' + visited.length + ' 本書', 'Along the way you helped me trade ' + visited.length + (visited.length === 1 ? ' book' : ' books'))}
        </p>
        <p>
          <Todo v={CONTACT.closing} label={T('結尾的話', 'closing words')} />
        </p>
        <ContactRows />
        <p className="muted">{T('聯絡站後面，路還在繼續，只是還沒有名字。', 'Past the contact post the road goes on. It just has no name yet.')}</p>
      </div>
    </Sheet>
  )
}

/* ---------------- catalogue ---------------- */

function CatalogSheet() {
  return (
    <Sheet
      labelledBy="catTitle"
      header={
        <>
          <span className="k">
            {PROFILE.name}・{PROFILE.role}
          </span>
          <h2 id="catTitle">{T('圖書目錄', 'Catalogue')}</h2>
          <p className="sub intro">{PROFILE.intro}</p>
        </>
      }
    >
      <CatalogBody onOpen={(id, i) => openShop(id, i)} onGoto={gotoShop} />
    </Sheet>
  )
}

/* ---------------- backpack ---------------- */

function PackSheet() {
  const chapter = useUI((s) => s.chapter)
  const level = useUI((s) => s.level)
  const heroKey = useUI((s) => s.heroKey)
  const cur = chapter >= 0 ? chapter : chapter === -2 ? CHAPTERS.length - 1 : 0
  return (
    <Sheet
      labelledBy="packTitle"
      headerStyle={{ background: '#C8553D', color: '#F4EBDD' }}
      header={
        <>
          <span className="k" style={{ color: '#F4EBDD' }}>
            {PACK_NAMES[level - 1]}
            {T('・走到哪一章，背包裡就多一樣', ' · every chapter adds something to the pack')}
          </span>
          <h2 id="packTitle">{packTitle()}</h2>
        </>
      }
    >
      <div className="pack-grid">
        {INTERESTS.map((it) => {
          const ci = chIdx(it.chapterId)
          const later = ci > cur
          return (
            <article key={it.id} className={'pk' + (later ? ' later' : '')}>
              <PixelCanvas anim={it.icon} label={it.label} />
              <div className="pk-text">
                <span className="k">
                  {ci >= 0 ? T(chapterName(ci) + ' 開始背著', 'Carried since ' + chapterName(ci)) : ''}
                  {later && T('（你還沒走到）', ' (you haven\'t got there yet)')}
                </span>
                <h3>
                  {it.label || T('未命名的興趣', 'Untitled interest')}
                  {it.icon === heroKey && <small className="you">{T('你選的角色', 'Your character')}</small>}
                </h3>
                <p>
                  <Todo v={it.story} label={T('這個興趣怎麼陪著我', 'how this interest has stayed with me')} />
                </p>
              </div>
            </article>
          )
        })}
      </div>
    </Sheet>
  )
}

function PixelCanvas({ anim, label }: { anim: string; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    const f = ANIM[anim]
    if (!ctx || !f) return
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const t0 = performance.now()
    let raf = 0
    const frame = (now: number) => {
      f(ctx, still ? 0.6 : (now - t0) / 1000)
      if (!still) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [anim])
  return ANIM[anim] ? (
    <canvas ref={ref} width={PG * PS} height={PG * PS} role="img" aria-label={T(label + '的像素動畫', 'Pixel animation: ' + label)} />
  ) : (
    <PixelIcon name={anim} size={128} />
  )
}
