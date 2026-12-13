/**
 * 暗房 / 白天 (dark / day), switched by hand and remembered; never detected automatically
 * (礦燈工坊 design system). The 3D street and the panels both follow it.
 */
import { useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'

const KEY = 'bookstreet-theme'
const subs = new Set<() => void>()

function stored(): Theme {
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'dark' || v === 'light') return v
  } catch {
    /* storage blocked: fall back to the default */
  }
  return 'dark'
}

let current: Theme = stored()

function paint(t: Theme) {
  const el = document.documentElement
  el.dataset.theme = t
  el.style.colorScheme = t
}
paint(current)

export const theme = () => current

export function setTheme(t: Theme) {
  if (t === current) return
  current = t
  paint(t)
  try {
    localStorage.setItem(KEY, t)
  } catch {
    /* not remembered, still switched */
  }
  subs.forEach((f) => f())
}

export function useTheme() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    theme,
    theme,
  )
}
