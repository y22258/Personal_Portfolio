import { useProgress } from '@react-three/drei'
import { profile } from '../content/profile'
import { useGameStore } from '../store/useGameStore'

/** Title card shown while loading, then waits for the visitor to press start. */
export function LoadingScreen() {
  const phase = useGameStore((s) => s.phase)
  const start = useGameStore((s) => s.start)
  const { progress } = useProgress()
  if (phase !== 'loading' && phase !== 'ready') return null

  const ready = phase === 'ready'

  return (
    <div className="intro">
      <div className="intro__card">
        <p className="intro__eyebrow">Interactive Portfolio</p>
        <h1>{profile.name}</h1>
        <p className="intro__tagline">{profile.tagline}</p>

        {ready ? (
          <button className="button button--primary button--large" onClick={start} autoFocus>
            開始探索 →
          </button>
        ) : (
          <div className="intro__progress" role="progressbar" aria-valuenow={Math.round(progress)}>
            <div style={{ width: `${Math.max(progress, 8)}%` }} />
          </div>
        )}

        <p className="intro__hint">
          <kbd>W A S D</kbd> / 方向鍵 開車 · 停在光圈上按 <kbd>E</kbd> 進入
        </p>
        <a className="intro__classic" href="?classic">
          沒時間玩？看簡易版 →
        </a>
      </div>
    </div>
  )
}
