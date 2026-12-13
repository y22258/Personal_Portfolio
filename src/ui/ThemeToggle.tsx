/** 暗房 / 白天 switch: two quiet words, the current one lit. */
import { T } from '../i18n'
import { setTheme, useTheme, type Theme } from '../theme'

export function ThemeToggle({ className = '' }: { className?: string }) {
  const t = useTheme()
  const opt = (v: Theme, label: string) => (
    <button type="button" className="unlit-btn" aria-pressed={t === v} onClick={() => setTheme(v)}>
      {label}
    </button>
  )
  return (
    <div className={'toggle ' + className} role="group" aria-label={T('畫面主題', 'Theme')}>
      {opt('dark', T('暗房', 'Dark'))}
      {opt('light', T('白天', 'Day'))}
    </div>
  )
}
