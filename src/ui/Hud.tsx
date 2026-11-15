/**
 * HUD while walking (hidden on the select screen).
 * Desktop: the four-corner layout from the design. Phones: a compact layout — brand and
 * mini-map on top, the ability and a menu button at the bottom, everything else in a drawer.
 */
import { useEffect, useRef, useState } from 'react'
import { CHAPTERS, DOMAINS, INTERESTS, PROFILE, STATIONS, chIdx } from '../content'
import { PACK_NAMES, chColor } from '../content/constants'
import { getVolume, setVolume, toggleMute } from '../audio/music'
import { freeRoam, goChapter, goFog, openCatalog, openPack, showIntro, startTour, toggleBookmark } from '../engine/actions'
import { heroDef, heroLabel, heroMove } from '../engine/hero'
import { attachMinimap, minimapClick, modeLabel } from '../engine'
import { nCh } from '../engine/trail'
import { useUI } from '../store'
import { PixelIcon } from './pixel'
import { isTouch, useCompact } from './useCompact'

export function Hud() {
  const overlay = useUI((s) => s.overlay)
  const compact = useCompact()
  if (overlay === 'intro') return null
  return compact ? <CompactHud /> : <DesktopHud />
}

/* ---------------- desktop ---------------- */

function DesktopHud() {
  return (
    <>
      <div className="hud top">
        <div className="brand">
          <b>{PROFILE.name}的書店街</b>
          <span>{PROFILE.role}</span>
        </div>
        <EntryButtons />
      </div>
      <div className="hud row2">
        <Chapters />
        <Bookmarks />
      </div>
      <div className="hud bl">
        <PackCard />
      </div>
      <div className="hud br">
        <Hint />
        <Minimap />
        <Volume />
      </div>
    </>
  )
}

function EntryButtons({ after }: { after?: () => void }) {
  const then = (f: () => void) => () => {
    f()
    after?.()
  }
  return (
    <div className="bar">
      <button type="button" className="btn primary" onClick={then(startTour)}>
        ▶ 完整旅程
      </button>
      <button type="button" className="btn" onClick={then(freeRoam)}>
        ◆ 自由探索
      </button>
      <button type="button" className="btn gold" onClick={then(openCatalog)}>
        ■ 圖書目錄
      </button>
    </div>
  )
}

function Chapters({ after }: { after?: () => void }) {
  const chapter = useUI((s) => s.chapter)
  return (
    <div className="group">
      <span>章節</span>
      {CHAPTERS.map((c, i) => (
        <button
          key={c.id}
          type="button"
          className="chip"
          aria-pressed={chapter === i}
          onClick={() => {
            goChapter(i)
            after?.()
          }}
        >
          <i style={{ background: chColor(i) }} />
          {i + 1} {c.title}
        </button>
      ))}
      <button
        type="button"
        className="chip"
        aria-pressed={chapter === -2}
        onClick={() => {
          goFog()
          after?.()
        }}
      >
        <i style={{ background: '#9AA3AE' }} />
        未知
      </button>
    </div>
  )
}

function Bookmarks({ after }: { after?: () => void }) {
  const bm = useUI((s) => s.bm)
  return (
    <div className="group">
      <span>技能書籤</span>
      {DOMAINS.map((d) => (
        <button
          key={d.id}
          type="button"
          className="chip"
          aria-pressed={bm === d.id}
          onClick={() => {
            toggleBookmark(d.id)
            after?.()
          }}
        >
          <i style={{ background: d.color }} />
          {d.label}
        </button>
      ))}
    </div>
  )
}

function abilityText(cooldown: number, compact = false) {
  const move = heroDef().move
  if (cooldown > 0) return `${move}（${cooldown} 秒）`
  return compact ? move : `空白鍵｜${move}`
}

const whereText = (chapter: number) =>
  chapter >= 0 ? '第' + (chapter + 1) + '章・' + CHAPTERS[chapter].title : chapter === -2 ? '未知領域' : '出發點'

function PackSlots() {
  const chapter = useUI((s) => s.chapter)
  const ci = chapter >= 0 ? chapter : chapter === -2 ? nCh - 1 : 0
  return (
    <div className="pack">
      {INTERESTS.map((it) => {
        const at = chIdx(it.chapterId)
        return at <= ci ? (
          <button key={it.id} type="button" className="slot" aria-label={'打開背包：' + it.label} onClick={openPack}>
            <PixelIcon name={it.icon} size={28} />
            <em>{it.label}</em>
          </button>
        ) : (
          <button key={it.id} type="button" className="slot off" aria-label="打開背包：之後的章節才出現" onClick={openPack}>
            <em>第{at + 1}章</em>
          </button>
        )
      })}
    </div>
  )
}

function Status() {
  const { chapter, mode, visited } = useUI()
  return (
    <>
      <div className="mode">
        所在：<b>{whereText(chapter)}</b>　腳步：<b>{modeLabel(chapter, mode)}</b>
      </div>
      <div className="mode">
        背包裡換回的書：
        <b>
          {visited.length} / {STATIONS.length}
        </b>
      </div>
    </>
  )
}

function PackCard() {
  const heroKey = useUI((s) => s.heroKey)
  const level = useUI((s) => s.level)
  const cooldown = useUI((s) => s.cooldown)
  const def = heroDef()
  return (
    <div className="card">
      <h3>
        <span>背包・一路陪著我的興趣</span>
        <small>{PACK_NAMES[level - 1]}</small>
      </h3>
      <div className="row-btns">
        <button type="button" className="btn sm primary" aria-disabled={cooldown > 0} onClick={heroMove}>
          {abilityText(cooldown)}
        </button>
        <button type="button" className="btn sm" onClick={openPack}>
          打開背包
        </button>
        <button type="button" className="btn sm" onClick={showIntro}>
          換角色
        </button>
        <a className="btn sm" href={def.playlist} target="_blank" rel="noopener">
          ♪ {heroLabel(heroKey)}歌單（Spotify）
        </a>
      </div>
      <div className="mode">
        {heroLabel(heroKey)}：{def.desc}
      </div>
      <PackSlots />
      <Status />
    </div>
  )
}

function Hint() {
  const gone = useUI((s) => s.hintGone)
  if (gone) return null
  return <span className="hint">WASD／方向鍵移動・點地面或小地圖自動前往・拖曳旋轉視角・滾輪縮放・E 進店・空白鍵 特色動作・一直往前走就是未知</span>
}

function Minimap() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    attachMinimap(ref.current)
    return () => attachMinimap(null)
  }, [])
  return (
    <canvas
      ref={ref}
      id="mini"
      width={180}
      height={180}
      aria-label="小地圖，點擊可前往該位置"
      onClick={(e) => minimapClick(e.clientX, e.clientY)}
    />
  )
}

function Volume() {
  const [v, setV] = useState(getVolume)
  return (
    <div className="vol">
      <button type="button" aria-pressed={v.muted || v.vol === 0} aria-label="音樂開關" title="音樂開關" onClick={() => setV({ ...toggleMute() })}>
        ♪
      </button>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(v.vol * 100)}
        aria-label="音樂音量"
        onChange={(e) => {
          setVolume(+e.target.value / 100)
          setV({ ...getVolume() })
        }}
        // Drop focus after dragging so the arrow keys walk again instead of moving the slider.
        onPointerUp={(e) => e.currentTarget.blur()}
        onKeyUp={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
    </div>
  )
}

/* ---------------- phones ---------------- */

function CompactHud() {
  const [menu, setMenu] = useState(false)
  const chapter = useUI((s) => s.chapter)
  const heroKey = useUI((s) => s.heroKey)
  const cooldown = useUI((s) => s.cooldown)
  const gone = useUI((s) => s.hintGone)
  return (
    <>
      <div className="hud m-top">
        <div className="brand m-brand">
          <b>{PROFILE.name}的書店街</b>
          <span>{whereText(chapter)}</span>
        </div>
        <Minimap />
      </div>
      {!gone && (
        <div className="hud m-hint">
          <span className="hint">{isTouch() ? '點地面就走過去・拖曳轉視角・兩指縮放・一直往前走就是未知' : '點地面或方向鍵移動・拖曳轉視角・E 進店・空白鍵 特色動作'}</span>
        </div>
      )}
      <div className="hud m-bottom">
        <button type="button" className="btn primary m-ability" aria-disabled={cooldown > 0} onClick={heroMove}>
          <PixelIcon name={heroKey} size={22} />
          {abilityText(cooldown, true)}
        </button>
        <button type="button" className="btn m-menu-btn" aria-haspopup="dialog" onClick={() => setMenu(true)}>
          ☰ 選單
        </button>
      </div>
      {menu && <MenuSheet onClose={() => setMenu(false)} />}
    </>
  )
}

function MenuSheet({ onClose }: { onClose: () => void }) {
  const heroKey = useUI((s) => s.heroKey)
  const level = useUI((s) => s.level)
  const def = heroDef()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>('.m-menu-close')?.focus()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  const then = (f: () => void) => () => {
    f()
    onClose()
  }
  return (
    <div className="overlay m-menu" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className="sheet m-menu-sheet" role="dialog" aria-modal="true" aria-labelledby="menuTitle">
        <header>
          <div>
            <span className="k">
              {PROFILE.name}・{PROFILE.role}
            </span>
            <h2 id="menuTitle">選單</h2>
          </div>
          <button type="button" className="btn sm m-menu-close" onClick={onClose}>
            關閉
          </button>
        </header>
        <div className="m-menu-body">
          <section>
            <h3>前往</h3>
            <EntryButtons after={onClose} />
          </section>
          <section>
            <Chapters after={onClose} />
          </section>
          <section>
            <Bookmarks after={onClose} />
          </section>
          <section>
            <h3>
              背包・一路陪著我的興趣<small>{PACK_NAMES[level - 1]}</small>
            </h3>
            <p className="m-hero">
              {heroLabel(heroKey)}：{def.desc}
            </p>
            <PackSlots />
            <Status />
            <div className="row-btns">
              <button type="button" className="btn sm" onClick={then(openPack)}>
                打開背包
              </button>
              <button type="button" className="btn sm" onClick={then(showIntro)}>
                換角色
              </button>
              <a className="btn sm" href={def.playlist} target="_blank" rel="noopener">
                ♪ {heroLabel(heroKey)}歌單
              </a>
            </div>
          </section>
          <section>
            <h3>音樂</h3>
            <Volume />
          </section>
        </div>
      </div>
    </div>
  )
}
