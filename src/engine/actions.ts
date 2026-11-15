/** Things the UI (and keyboard) can ask the world to do: open panels, travel, run the guided tour. */
import { THEMES, themeById } from '../content'
import { useUI } from '../store'
import { refreshBeacon } from './hero'
import { resetMotion } from './movement'
import { clearNav, setNavTarget } from './nav'
import { player } from './state'
import { FRONTIER, KNOWN_END, SEG_START, pathX, sOf } from './trail'
import { ensureChunks, kiosks, shops } from './world'

const ui = () => useUI.getState()

/* ---------------- panels ---------------- */

export function openShop(id: string, bi = 0) {
  const th = themeById(id)
  if (!th) return
  bi = Math.max(0, Math.min(th.books.length - 1, bi))
  const st = th.books[bi]
  if (st) ui().visit(st.id)
  ui().set({ overlay: 'shop', shop: { id, bi } })
}
export const openCatalog = () => ui().set({ overlay: 'catalog' })
export const openContact = () => ui().set({ overlay: 'contact' })
export const openPack = () => ui().set({ overlay: 'pack' })
export const showIntro = () => ui().set({ overlay: 'intro' })
export const closeOverlay = () => ui().set({ overlay: null })

export function openKiosk(kind: string) {
  if (kind === 'contact') openContact()
  else if (kind === 'catalog') openCatalog()
  else openShop(kind)
}

/* ---------------- travel ---------------- */

export function teleport(p: { x: number; z: number }) {
  player.x = p.x
  player.z = p.z
  resetMotion()
  clearNav()
  ensureChunks(sOf(p.z))
}

const at = (s: number) => ({ x: pathX(s), z: -s })

export function gotoShop(id: string) {
  const sh = shops.find((x) => x.id === id)
  if (!sh) return
  closeOverlay()
  endTour()
  teleport(at(sh.s + 4))
  setNavTarget(sh.approach)
}

export function goNextShop(id: string) {
  const sh = shops.find((x) => x.id === id)
  if (!sh) return
  closeOverlay()
  setNavTarget(sh.approach, id)
}

export function goContact() {
  closeOverlay()
  setNavTarget(kiosks.contact.approach, 'contact')
}

export function backToContact() {
  teleport(at(KNOWN_END - 2))
  setNavTarget(kiosks.contact.approach, 'contact')
}

export function goChapter(i: number) {
  endTour()
  teleport(at(SEG_START[i] + 1))
}

export function goFog() {
  closeOverlay()
  endTour()
  const s = Math.max(FRONTIER, player.maxS - 6)
  teleport(at(s))
  setNavTarget(at(s + 30))
}

export function walkTo(p: { x: number; z: number }, openId: string | null = null) {
  endTour()
  setNavTarget(p, openId)
}

export function toggleBookmark(id: string) {
  const bm = ui().bm === id ? null : id
  ui().set({ bm })
  for (const sh of shops) refreshBeacon(sh, bm)
}

/* ---------------- guided tour ---------------- */

export const tourLen = () => THEMES.length + 2

export function tourStop(i: number) {
  if (i < THEMES.length) {
    const shop = shops.find((s) => s.id === THEMES[i].id)!
    return { kind: 'shop' as const, shop, point: shop.approach }
  }
  if (i === THEMES.length) return { kind: 'contact' as const, point: kiosks.contact.approach }
  return { kind: 'edge' as const, point: at(FRONTIER + 4) }
}

export function startTour() {
  closeOverlay()
  ui().set({ tour: { active: true, idx: 0 } })
  teleport(at(2))
  setNavTarget(tourStop(0).point)
}

export function nextTour() {
  const { idx } = ui().tour
  if (idx + 1 >= tourLen()) return endTour()
  ui().set({ tour: { active: true, idx: idx + 1 } })
  setNavTarget(tourStop(idx + 1).point)
}

export function endTour() {
  if (ui().tour.active) ui().set({ tour: { active: false, idx: -1 } })
}

/** Leave the select screen and walk freely. */
export function freeRoam() {
  closeOverlay()
  endTour()
}
