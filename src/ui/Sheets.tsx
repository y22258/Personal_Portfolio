/** Full-screen panels: a shop's shelf, the contact kiosk, the catalogue and the backpack. */
import { useEffect, useRef, type ReactNode } from 'react'
import { CHAPTERS, CONTACT, INTERESTS, PROFILE, THEMES, chIdx, domOf, has, spineColor, themeById } from '../content'
import { PACK_NAMES } from '../content/constants'
import { closeOverlay, goContact, goFog, goNextShop, gotoShop, openCatalog, openShop } from '../engine/actions'
import { shops } from '../engine/world'
import { useUI } from '../store'
import { CatalogBody } from './Catalog'
import { ContactRows, Todo } from './common'
import { HoverDemo } from './HoverDemo'
import { ANIM, PG, PS, PixelIcon } from './pixel'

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
            關閉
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
            第{ci + 1}章・{c.title}
            {c.years && '　' + c.years}
          </span>
          <h2 id="shopTitle">{th.title}</h2>
          {has(th.summary) && <p className="sub">{th.summary}</p>}
        </>
      }
      foot={
        <>
          <button type="button" className="btn sm" onClick={closeOverlay}>
            ← 回到路上
          </button>
          <button type="button" className="btn sm" onClick={openCatalog}>
            打開圖書目錄
          </button>
          {bi + 1 < th.books.length ? (
            <button type="button" className="btn sm primary" onClick={() => openShop(th.id, bi + 1)}>
              下一本：{th.books[bi + 1].title} →
            </button>
          ) : nextTh ? (
            <button type="button" className="btn sm primary" onClick={() => goNextShop(nextTh.id)}>
              前往下一間店：{nextTh.title} →
            </button>
          ) : (
            <button type="button" className="btn sm primary" onClick={goContact}>
              前往聯絡站 →
            </button>
          )}
        </>
      }
    >
      <div className="body shop-body">
        <div className="shelf">
          <span className="shelf-k">書架・{th.books.length} 本</span>
          {th.books.map((b, j) => (
            <button key={b.id} type="button" className="shelf-book" aria-pressed={j === bi} onClick={() => openShop(th.id, j)}>
              <span className="spn" style={{ background: spineColor(b) }} />
              <span>
                <b>{b.title || '未命名的經歷'}</b>
                <small>
                  {b.org}
                  {b.when && '・' + b.when}
                </small>
              </span>
              {visited.includes(b.id) && <i>已交換</i>}
            </button>
          ))}
        </div>
        {st ? (
          <div className="detail">
            <div>
              <span className="k">
                {st.org}
                {st.when && '・' + st.when}
              </span>
              <h3>{st.title || '未命名的經歷'}</h3>
            </div>
            {st.draft && <div className="draft">草稿：這段文字還沒經過本人確認</div>}
            {has(st.role) && (
              <div className="role">
                我的角色：<b>{st.role}</b>
              </div>
            )}
            {st.demo === 'hover' ? (
              <HoverDemo key={st.id} explain={!!st.explain} />
            ) : (
              <div className="media" style={{ minHeight: 150 }}>
                {has(st.media) ? st.media : '【作品內容】截圖／系統架構圖／影片'}
              </div>
            )}
            <p className="one">
              <Todo v={st.oneLiner} label="一句話" />
            </p>
            <p className="story">
              <Todo v={st.story} label="導覽旁白" />
            </p>
            <div className="tags-row">
              {st.domains.map((d) => (
                <span key={d}>
                  <i style={{ background: domOf(d).color }} />
                  {domOf(d).label}
                </span>
              ))}
            </div>
            <span className="swap-h">交換</span>
            <div className="side">
              <div className="cov" style={{ background: '#2F6E5E' }} />
              <div>
                <div className="t">我借出的書</div>
                <div className="n">
                  <Todo v={st.gave} label="書名" />
                </div>
                <p>
                  <Todo v={st.gaveDetail} label="我帶進這裡的能力" />
                </p>
                <div className="badge">✓ 複本仍在我的書架上：知識不會因為借出而變少</div>
              </div>
            </div>
            <div className="swap-arrow">⇅</div>
            <div className="side">
              <div className="cov" style={{ background: spineColor(st, '#F2B33D') }} />
              <div>
                <div className="t">我換回的書</div>
                <div className="n">
                  <Todo v={st.got} label="書名" />
                </div>
                <p>
                  <Todo v={st.gotDetail} label="我從這裡學到的" />
                </p>
                <div className="badge gold">已收進背包</div>
              </div>
            </div>
            {has(st.quote) && <div className="quote">{st.quote}</div>}
          </div>
        ) : (
          <div className="media">這個主題還沒有經歷。</div>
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
          <span className="k">已知的路的盡頭</span>
          <h2 id="ctTitle">聯絡站</h2>
        </>
      }
      foot={
        <>
          <button type="button" className="btn sm" onClick={closeOverlay}>
            ← 回到路上
          </button>
          <button type="button" className="btn sm primary" onClick={goFog}>
            往未知走 →
          </button>
        </>
      }
    >
      <div className="cat">
        <p className="big">這一路，你陪我換到了 {visited.length} 本書</p>
        <p>
          <Todo v={CONTACT.closing} label="結尾的話" />
        </p>
        <ContactRows />
        <p className="muted">聯絡站後面，路還在繼續，只是還沒有名字。</p>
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
          <h2 id="catTitle">圖書目錄</h2>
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
            {PACK_NAMES[level - 1]}・走到哪一章，背包裡就多一樣
          </span>
          <h2 id="packTitle">背包・一路陪著我的興趣</h2>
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
                  {ci >= 0 ? '第' + (ci + 1) + '章・' + CHAPTERS[ci].title + ' 開始背著' : ''}
                  {later && '（你還沒走到）'}
                </span>
                <h3>
                  {it.label || '未命名的興趣'}
                  {it.icon === heroKey && <small className="you">你選的角色</small>}
                </h3>
                <p>
                  <Todo v={it.story} label="這個興趣怎麼陪著我" />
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
    <canvas ref={ref} width={PG * PS} height={PG * PS} role="img" aria-label={label + '的像素動畫'} />
  ) : (
    <PixelIcon name={anim} size={128} />
  )
}
