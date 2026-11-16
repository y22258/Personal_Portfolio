import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { mediaFor, type MediaItem } from '../content/media'
import { T } from '../i18n'

const svgCache = new Map<string, string>()

function useSvg(item: MediaItem | undefined): string | null {
  const [svg, setSvg] = useState<string | null>(() => (item ? (svgCache.get(item.id) ?? null) : null))
  useEffect(() => {
    if (!item?.svg) return setSvg(null)
    const hit = svgCache.get(item.id)
    if (hit != null) return setSvg(hit)
    let live = true
    setSvg(null)
    item.svg().then((s) => {
      svgCache.set(item.id, s)
      if (live) setSvg(s)
    })
    return () => {
      live = false
    }
  }, [item])
  return svg
}

function Figure({ item, svg }: { item: MediaItem; svg: string | null }) {
  if (item.url) return <img src={item.url} alt={item.alt} loading="lazy" decoding="async" />
  if (svg) return <div className="mv-svg" role="img" aria-label={item.alt} dangerouslySetInnerHTML={{ __html: svg }} />
  return <div className="mv-wait">{T('載入中…', 'Loading…')}</div>
}

/**
 * The shop's work area: diagrams and photos from src/content/media/<stationId>/, with a full-screen view.
 * `optional`: render nothing when the station has no media (used next to the hover demo).
 */
export function MediaView({ stationId, optional = false }: { stationId: string; optional?: boolean }) {
  const items = mediaFor(stationId)
  const [i, setI] = useState(0)
  const [big, setBig] = useState(false)
  useEffect(() => setI(0), [stationId])
  const item = items[Math.min(i, items.length - 1)]
  const svg = useSvg(item)

  useEffect(() => {
    if (!big) return
    // Capture phase, so Esc closes the viewer and not the shop behind it.
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBig(false)
      else if (e.key === 'ArrowLeft') setI((x) => (x + items.length - 1) % items.length)
      else if (e.key === 'ArrowRight') setI((x) => (x + 1) % items.length)
      else return
      e.stopPropagation()
      e.preventDefault()
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [big, items.length])

  if (!item && optional) return null
  if (!item)
    return (
      <div className="media" style={{ minHeight: 150 }}>
        {T('【作品內容】架構圖與照片整理中', '[Work] diagrams and photos coming soon')}
      </div>
    )

  const many = items.length > 1
  const step = (d: number) => setI((x) => (x + items.length + d) % items.length)
  const nav = many && (
    <div className="mv-nav">
      <button className="btn sm" onClick={() => step(-1)} aria-label={T('上一張', 'Previous')}>
        ◀
      </button>
      <span>
        {i + 1} / {items.length}
      </span>
      <button className="btn sm" onClick={() => step(1)} aria-label={T('下一張', 'Next')}>
        ▶
      </button>
    </div>
  )

  return (
    <figure className="mv">
      <button
        className={`mv-frame ${item.kind}`}
        onClick={() => setBig(true)}
        aria-label={T('放大檢視：', 'Enlarge: ') + item.caption}
        title={T('點擊放大', 'Click to enlarge')}
      >
        <Figure item={item} svg={svg} />
      </button>
      <figcaption>
        <span>{item.caption}</span>
        {nav}
      </figcaption>
      {big &&
        createPortal(
          <div className="mv-box" role="dialog" aria-modal="true" aria-label={item.caption} onClick={() => setBig(false)}>
            <div className="mv-box-in" onClick={(e) => e.stopPropagation()}>
              <div className={`mv-box-fig ${item.kind}`}>
                <Figure item={item} svg={svg} />
              </div>
              <div className="mv-box-bar">
                <span>{item.caption}</span>
                {nav}
                <button className="btn sm" onClick={() => setBig(false)}>
                  {T('關閉', 'Close')}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </figure>
  )
}
