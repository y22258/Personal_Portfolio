import { useEffect, useRef } from 'react'
import { mountEngine } from './engine'
import { gotoShop, openShop } from './engine/actions'
import { LANG, T } from './i18n'
import { siteName } from './ui/common'
import { GrowthNotice, Hud } from './ui/Hud'
import { Prompt } from './ui/Prompt'
import { SelectScreen } from './ui/SelectScreen'
import { Sheets } from './ui/Sheets'

/** Deep links from the standalone catalogue: ?shop=<theme>&i=<book> opens a shop, ?goto=<theme> walks there. */
function handleDeepLink() {
  const q = new URLSearchParams(location.search)
  const shop = q.get('shop')
  const goto = q.get('goto')
  if (shop) openShop(shop, +(q.get('i') ?? 0))
  else if (goto) gotoShop(goto)
  // Keep ?lang so a copied link opens in the same language.
  if (shop || goto) history.replaceState(null, '', location.pathname + '?lang=' + LANG)
}

export default function App() {
  const stage = useRef<HTMLDivElement>(null)
  document.title = siteName()
  document.querySelector('meta[name=description]')?.setAttribute(
    'content',
    T(
      '洪柏彥，系統整合與控制系統開發工程師。走一條書店街，看我一路走過的經歷。',
      'Po-Yen Hung, system integration and control systems engineer. Walk a street of bookshops and browse the experiences along my way.',
    ),
  )
  useEffect(() => {
    if (stage.current) mountEngine(stage.current).then(handleDeepLink)
  }, [])
  return (
    <>
      <div id="stage" ref={stage} />
      <Hud />
      <GrowthNotice />
      <Prompt />
      <SelectScreen />
      <Sheets />
    </>
  )
}
