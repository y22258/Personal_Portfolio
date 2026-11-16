/**
 * Two languages, picked once per page load: ?lang=zh|en, else the visitor's last choice,
 * else the browser language. Switching reloads the page, so the 3D signs, the content and
 * every label are built in one language and nothing has to be re-rendered live.
 */
export type Lang = 'zh' | 'en'

/** A piece of copy in both languages (portfolio.json uses this shape for every visible string). */
export interface Loc {
  zh: string
  en: string
}

const KEY = 'bookstreet-lang'
const isLang = (v: unknown): v is Lang => v === 'zh' || v === 'en'

function detect(): Lang {
  if (typeof window === 'undefined') return 'zh'
  const q = new URLSearchParams(window.location.search).get('lang')
  if (isLang(q)) {
    try {
      localStorage.setItem(KEY, q)
    } catch {
      /* private mode: the URL still decides */
    }
    return q
  }
  try {
    const saved = localStorage.getItem(KEY)
    if (isLang(saved)) return saved
  } catch {
    /* ignore */
  }
  return /^zh/i.test(navigator.language || '') ? 'zh' : 'en'
}

export const LANG: Lang = detect()
export const EN = LANG === 'en'

if (typeof document !== 'undefined') document.documentElement.lang = EN ? 'en' : 'zh-Hant'

/** Inline UI string: T('中文', 'English'). */
export const T = (zh: string, en: string) => (EN ? en : zh)

/** Pick the current language from a Loc; plain strings (names, URLs) pass through. */
export const pick = (v: Loc | string | undefined): string => (v == null ? '' : typeof v === 'string' ? v : (v[LANG] ?? ''))

const isLoc = (v: unknown): v is Loc => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false
  const k = Object.keys(v)
  return k.length > 0 && k.every((x) => x === 'zh' || x === 'en')
}

/** Resolve every Loc inside a JSON tree to the current language. */
export function localize<T>(v: unknown): T {
  if (isLoc(v)) return pick(v) as T
  if (Array.isArray(v)) return v.map((x) => localize(x)) as T
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, localize(x)])) as T
  return v as T
}

/** Reload in the other language, keeping whatever the URL already says (e.g. a deep link). */
export function switchLang(extra: Record<string, string> = {}) {
  const next: Lang = EN ? 'zh' : 'en'
  try {
    localStorage.setItem(KEY, next)
  } catch {
    /* ignore */
  }
  const u = new URL(window.location.href)
  u.searchParams.set('lang', next)
  for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v)
  window.location.href = u.toString()
}
