import { useEffect, useRef } from 'react'
import { mountEngine } from './engine'
import { gotoShop, openShop } from './engine/actions'
import { Hud } from './ui/Hud'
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
  if (shop || goto) history.replaceState(null, '', location.pathname)
}

export default function App() {
  const stage = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (stage.current) mountEngine(stage.current).then(handleDeepLink)
  }, [])
  return (
    <>
      <div id="stage" ref={stage} />
      <Hud />
      <Prompt />
      <SelectScreen />
      <Sheets />
    </>
  )
}
