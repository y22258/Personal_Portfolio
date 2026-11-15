/** The four-corner HUD while walking (hidden on the select screen). */
import { useEffect, useRef, useState } from 'react'
import { CHAPTERS, DOMAINS, INTERESTS, PROFILE, STATIONS, chIdx } from '../content'
import { PACK_NAMES, chColor } from '../content/constants'
import { getVolume, setVolume, toggleMute } from '../audio/music'
import { goChapter, goFog, openCatalog, openPack, showIntro, startTour, freeRoam, toggleBookmark } from '../engine/actions'
import { heroDef, heroLabel, heroMove } from '../engine/hero'
import { attachMinimap, minimapClick, modeLabel } from '../engine'
import { nCh } from '../engine/trail'
import { useUI } from '../store'
import { PixelIcon } from './pixel'

export function Hud() {
  const overlay = useUI((s) => s.overlay)
  if (overlay === 'intro') return null
  return (
    <>
      <div className="hud top">
        <div className="brand">
          <b>{PROFILE.name}的書店街</b>
          <span>{PROFILE.role}</span>
        </div>
        <div className="bar">
          <button type="button" className="btn primary" onClick={startTour}>
            ▶ 完整旅程
          </button>
          <button type="button" className="btn" onClick={freeRoam}>
            ◆ 自由探索
          </button>
          <button type="button" className="btn gold" onClick={openCatalog}>
            ■ 圖書目錄
          </button>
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

function Chapters() {
  const chapter = useUI((s) => s.chapter)
  return (
    <div className="group">
      <span>章節</span>
      {CHAPTERS.map((c, i) => (
        <button key={c.id} type="button" className="chip" aria-pressed={chapter === i} onClick={() => goChapter(i)}>
          <i style={{ background: chColor(i) }} />
          {i + 1} {c.title}
        </button>
      ))}
      <button type="button" className="chip" aria-pressed={chapter === -2} onClick={goFog}>
        <i style={{ background: '#9AA3AE' }} />
        未知
      </button>
    </div>
  )
}

function Bookmarks() {
  const bm = useUI((s) => s.bm)
  return (
    <div className="group">
      <span>技能書籤</span>
      {DOMAINS.map((d) => (
        <button key={d.id} type="button" className="chip" aria-pressed={bm === d.id} onClick={() => toggleBookmark(d.id)}>
          <i style={{ background: d.color }} />
          {d.label}
        </button>
      ))}
    </div>
  )
}

function PackCard() {
  const { heroKey, chapter, level, mode, visited, cooldown } = useUI()
  const def = heroDef()
  const ci = chapter >= 0 ? chapter : chapter === -2 ? nCh - 1 : 0
  const where = chapter >= 0 ? '第' + (chapter + 1) + '章・' + CHAPTERS[chapter].title : chapter === -2 ? '未知領域' : '出發點'
  return (
    <div className="card">
      <h3>
        <span>背包・一路陪著我的興趣</span>
        <small>{PACK_NAMES[level - 1]}</small>
      </h3>
      <div className="row-btns">
        <button type="button" className="btn sm primary" aria-disabled={cooldown > 0} onClick={heroMove}>
          {cooldown > 0 ? `${def.move}（${cooldown} 秒）` : `空白鍵｜${def.move}`}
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
      <div className="mode">
        所在：<b>{where}</b>　腳步：<b>{modeLabel(chapter, mode)}</b>
      </div>
      <div className="mode">
        背包裡換回的書：
        <b>
          {visited.length} / {STATIONS.length}
        </b>
      </div>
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
