/** 中文 ⇄ EN. Reloads in the other language; an open shop stays open after the reload. */
import { EN, switchLang } from '../i18n'
import { useUI } from '../store'

export function LangToggle({ className = 'btn sm' }: { className?: string }) {
  const go = () => {
    const { overlay, shop } = useUI.getState()
    switchLang(overlay === 'shop' && shop ? { shop: shop.id, i: String(shop.bi) } : {})
  }
  return (
    <button
      type="button"
      className={className + ' lang-btn'}
      lang={EN ? 'zh-Hant' : 'en'}
      aria-label={EN ? '切換成中文' : 'Switch to English'}
      title={EN ? '切換成中文' : 'Switch to English'}
      onClick={go}
    >
      {EN ? '中文' : 'EN'}
    </button>
  )
}
