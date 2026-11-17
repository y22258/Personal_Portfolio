/**
 * UI state shared between the 3D engine and the React panels.
 * The engine writes here only when something visible changes (never per frame);
 * React reads it with hooks, the engine reads it with getState().
 */
import { create } from 'zustand'
import type { HeroKey } from './content/constants'

export type Overlay = 'intro' | 'shop' | 'catalog' | 'contact' | 'pack' | null

export type Prompt =
  | { kind: 'tour-shop'; idx: number; len: number; themeId: string; arrived: boolean }
  | { kind: 'tour-contact'; idx: number; len: number; arrived: boolean }
  | { kind: 'tour-edge'; arrived: boolean }
  | { kind: 'near-shop'; themeId: string }
  | { kind: 'near-kiosk'; key: 'catalog' | 'contact'; label: string }
  | { kind: 'fog'; walked: number; farthest: number }

interface UIState {
  overlay: Overlay
  /** Open shop and which book on its shelf is shown. */
  shop: { id: string; bi: number } | null
  heroKey: HeroKey
  /** Chapter index; -1 = start, -2 = fog. */
  chapter: number
  /** Backpack size 1–4. */
  level: number
  /** Walking-feel mode 0–3. */
  mode: number
  visited: string[]
  /** Skill bookmark that lights up matching shops. */
  bm: string | null
  /** Domain filter inside the catalog. */
  catDom: string | null
  tour: { active: boolean; idx: number }
  prompt: Prompt | null
  /** Whole seconds left on the ability cooldown (0 = ready). */
  cooldown: number
  hintGone: boolean
  modelsReady: boolean
  /** Walking-control upgrade just unlocked (shown as a notice for a few seconds), or null. */
  growth: { mode: number; chapter: number; n: number } | null

  set: (patch: Partial<UIState>) => void
  visit: (stationId: string) => void
}

export const useUI = create<UIState>()((set, get) => ({
  overlay: 'intro',
  shop: null,
  heroKey: 'book',
  chapter: -1,
  level: 1,
  mode: 0,
  visited: [],
  bm: null,
  catDom: null,
  tour: { active: false, idx: -1 },
  prompt: null,
  cooldown: 0,
  hintGone: false,
  modelsReady: false,
  growth: null,

  set: (patch) => set(patch),
  visit: (id) => {
    if (!get().visited.includes(id)) set({ visited: [...get().visited, id] })
  },
}))

export const anyOverlay = () => useUI.getState().overlay !== null
