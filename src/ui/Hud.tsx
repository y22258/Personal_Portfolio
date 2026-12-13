/**
 * HUD while walking (hidden on the select screen).
 * Desktop: the four-corner layout from the design. Phones: a compact layout — brand and
 * mini-map on top, the ability and a menu button at the bottom, everything else in a drawer.
 */
import { useEffect, useRef, useState } from 'react'
import { CHAPTERS, DOMAINS, PROFILE, STATIONS, chapterName } from '../content'
import { MODES, PACK_NAMES, chColor } from '../content/constants'
import { getVolume, setVolume, toggleMute } from '../audio/music'
import { freeRoam, goChapter, goFog, openCatalog, openContact, openPack, showIntro, startTour, toggleBookmark } from '../engine/actions'
import { heroDef, heroLabel, heroMove } from '../engine/hero'
import { attachMinimap, minimapClick, modeLabel } from '../engine'
import { T } from '../i18n'
import { useUI } from '../store'
import { NowPlaying, siteName } from './common'
import { LangToggle } from './LangToggle'
import { ThemeToggle } from './ThemeToggle'
import { LineIcon } from './icons'
import { packTitle } from './Sheets'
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
          <b>{siteName()}</b>
          <span>{PROFILE.role}</span>
        </div>
        <div className="top-tools">
          <EntryButtons />
          <LangToggle />
          <ThemeToggle />
        </div>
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
      <button type="button" className="btn" onClick={then(startTour)}>
        {T('完整旅程', 'Full tour')}
      </button>
      <button type="button" className="btn" onClick={then(freeRoam)}>
        {T('自由探索', 'Explore freely')}
      </button>
      <button type="button" className="btn" onClick={then(openCatalog)}>
        {T('圖書目錄', 'Catalogue')}
      </button>
      <button type="button" className="btn" onClick={then(openContact)}>
        {T('✉ 聯絡我・履歷', '✉ Contact · Résumé')}
      </button>
    </div>
  )
}

function Chapters({ after }: { after?: () => void }) {
  const chapter = useUI((s) => s.chapter)
  return (
    <div className="group">
      <span>{T('章節', 'Chapters')}</span>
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
        {T('未知', 'Unknown')}
      </button>
    </div>
  )
}

function Bookmarks({ after }: { after?: () => void }) {
  const bm = useUI((s) => s.bm)
  return (
    <div className="group">
      <span>{T('技能書籤', 'Skill bookmarks')}</span>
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
  if (cooldown > 0) return T(`${move}（${cooldown} 秒）`, `${move} (${cooldown} s)`)
  return compact ? move : T(`空白鍵｜${move}`, `Space | ${move}`)
}

const whereText = (chapter: number) =>
  chapter >= 0 ? chapterName(chapter) : chapter === -2 ? T('未知領域', 'Unknown territory') : T('出發點', 'Start')

/** What each walking mode feels like, and which chapter of my career it stands for. */
const GROWTH = [
  T('一開始的控制只有開和關，所以會晃、停下時會過衝。', 'Control starts as plain on/off, so the walk wobbles and overshoots when stopping.'),
  T('換成閉迴路 PID：依誤差平滑修正，走起來平穩、停得準。', 'Now closed-loop PID: it corrects smoothly against the error, so the walk is steady and stops on the spot.'),
  T('加入感測融合：用方向鍵走時，會自己繞開附近的障礙物。', 'Sensor fusion added: when you steer with the keys, it steers around nearby obstacles by itself.'),
  T('自主導航：阻尼調到臨界，轉向與停止最俐落。', 'Autonomous: critically damped, the sharpest turns and cleanest stops so far.'),
]

/** A notice when the walking control improves in a new chapter, so the growth doesn't go unnoticed. */
export function GrowthNotice() {
  const growth = useUI((s) => s.growth)
  const overlay = useUI((s) => s.overlay)
  const [shown, setShown] = useState<number | null>(null)
  useEffect(() => {
    if (!growth) return
    setShown(growth.n)
    const id = window.setTimeout(() => setShown(null), 6500)
    return () => window.clearTimeout(id)
  }, [growth])
  if (!growth || shown !== growth.n || overlay) return null
  return (
    <div className="hud growth" role="status" aria-live="polite">
      <span className="k">
        {chapterName(growth.chapter)}
        {T('・操控升級', ' · Control upgrade')}
      </span>
      <b>{MODES[growth.mode]}</b>
      <p>{GROWTH[growth.mode]}</p>
    </div>
  )
}

function Status() {
  const { chapter, mode, visited } = useUI()
  return (
    <>
      <div className="mode">
        {T('所在：', 'Where: ')}
        <b>{whereText(chapter)}</b>
      </div>
      <div className="mode">
        {T('操控：', 'Control: ')}
        <b>{modeLabel(chapter, mode)}</b>
        <small className="mode-note">{GROWTH[mode]}</small>
      </div>
      <div className="mode">
        {T('看過的經歷：', 'Experiences read: ')}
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
        <span>{packTitle()}</span>
        <small>{PACK_NAMES[level - 1]}</small>
      </h3>
      <div className="row-btns">
        <button type="button" className="btn sm" aria-disabled={cooldown > 0} onClick={heroMove}>
          {abilityText(cooldown)}
        </button>
        <button type="button" className="btn sm" onClick={openPack}>
          {T('打開背包', 'Backpack')}
        </button>
        <button type="button" className="btn sm" onClick={showIntro}>
          {T('換角色', 'Character')}
        </button>
      </div>
      <div className="mode">
        {heroLabel(heroKey)}
        {T('：', ': ')}
        {def.desc}
      </div>
      <Status />
    </div>
  )
}

function Hint() {
  const gone = useUI((s) => s.hintGone)
  if (gone) return null
  return (
    <span className="hint">
      {T(
        'WASD／方向鍵移動・按住左 Shift 加速・點地面或小地圖自動前往・拖曳旋轉視角・滾輪縮放・E 進店・空白鍵 特色動作・一直往前走就是未知',
        'WASD / arrow keys to walk · hold Left Shift to run · click the ground or mini-map to go there · drag to look around · scroll to zoom · E to enter · Space for your move · keep going forward into the unknown',
      )}
    </span>
  )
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
      aria-label={T('小地圖，點擊可前往該位置', 'Mini-map; click to go there')}
      onClick={(e) => minimapClick(e.clientX, e.clientY)}
    />
  )
}

function Volume() {
  const [v, setV] = useState(getVolume)
  return (
    <div className="vol">
      <button type="button" aria-pressed={v.muted || v.vol === 0} aria-label={T('音樂開關', 'Music on/off')} title={T('音樂開關', 'Music on/off')} onClick={() => setV({ ...toggleMute() })}>
        ♪
      </button>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(v.vol * 100)}
        aria-label={T('音樂音量', 'Music volume')}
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
          <b>{siteName()}</b>
          <span>{whereText(chapter)}</span>
        </div>
        <Minimap />
      </div>
      {!gone && (
        <div className="hud m-hint">
          <span className="hint">
            {isTouch()
              ? T('點地面就走過去・拖曳轉視角・兩指縮放・一直往前走就是未知', 'Tap the ground to walk · drag to look · pinch to zoom · keep going forward into the unknown')
              : T('點地面或方向鍵移動・左 Shift 加速・拖曳轉視角・E 進店・空白鍵 特色動作', 'Click the ground or use the arrow keys · Left Shift to run · drag to look · E to enter · Space for your move')}
          </span>
        </div>
      )}
      <div className="hud m-bottom">
        <button type="button" className="btn primary m-ability" aria-disabled={cooldown > 0} onClick={heroMove}>
          <LineIcon name={heroKey} />
          {abilityText(cooldown, true)}
        </button>
        <button type="button" className="btn m-menu-btn" aria-haspopup="dialog" onClick={() => setMenu(true)}>
          {T('☰ 選單', '☰ Menu')}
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
            <h2 id="menuTitle">{T('選單', 'Menu')}</h2>
          </div>
          <LangToggle className="unlit-btn" />
          <ThemeToggle />
          <button type="button" className="btn sm m-menu-close" onClick={onClose}>
            {T('關閉', 'Close')}
          </button>
        </header>
        <div className="m-menu-body">
          <section>
            <h3>{T('前往', 'Go')}</h3>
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
              {packTitle()}
              <small>{PACK_NAMES[level - 1]}</small>
            </h3>
            <p className="m-hero">
              {heroLabel(heroKey)}
              {T('：', ': ')}
              {def.desc}
            </p>
            <Status />
            <div className="row-btns">
              <button type="button" className="btn sm" onClick={then(openPack)}>
                {T('打開背包', 'Open backpack')}
              </button>
              <button type="button" className="btn sm" onClick={then(showIntro)}>
                {T('換角色', 'Switch character')}
              </button>
            </div>
          </section>
          <section>
            <h3>{T('音樂', 'Music')}</h3>
            <NowPlaying hero={heroKey} />
            <Volume />
          </section>
        </div>
      </div>
    </div>
  )
}
