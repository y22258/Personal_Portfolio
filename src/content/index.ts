/**
 * Content layer. Everything a visitor reads comes from portfolio.json;
 * this module only types it and derives the shapes the world and UI need.
 */
import raw from './portfolio.json'
import { T, localize } from '../i18n'

export interface Chapter {
  id: string
  title: string
  years: string
  summary: string
  /** 0–3: how steady the walk feels in this chapter (higher = steadier). */
  mode: number
}

export interface Station {
  id: string
  chapterId: string
  themeId: string
  title: string
  org: string
  when: string
  role: string
  oneLiner: string
  story: string
  /** Short headline + detail: what I built or contributed here. */
  did: string
  didDetail: string
  /** Short headline + detail: what this stop taught me. */
  learned: string
  learnedDetail: string
  domains: string[]
  quote?: string
  demo?: 'hover'
  explain?: boolean
  draft?: boolean
  /** External links (company sites, product pages), shown with their address. */
  links?: { label: string; url: string }[]
}

export interface Interest {
  id: string
  label: string
  icon: 'book' | 'coffee' | 'dance' | 'gear'
  chapterId: string
  story: string
  draft?: boolean
}

export interface Domain {
  id: string
  label: string
  color: string
}

export interface Contact {
  email: string
  phone: string
  linkedin: string
  resume: string
  github: string
  closing: string
}

export interface Profile {
  name: string
  role: string
  tagline: string
  intro: string
}

interface ThemeRaw {
  id: string
  chapterId: string
  title: string
  summary: string
}

/** A theme is one shop on the road; its books are the experiences filed under it. */
export interface Theme {
  id: string
  chapterId: string
  title: string
  summary: string
  books: Station[]
  doms: string[]
}

/** portfolio.json holds every visible string as { zh, en }; resolve them once for this page load. */
const data = localize<{
  profile: Profile
  chapters: Chapter[]
  themes: ThemeRaw[]
  stations: Station[]
  interests: Interest[]
  domains: Domain[]
  contact: Contact
}>(raw)

export const PROFILE = data.profile
export const CHAPTERS = data.chapters
export const DOMAINS = data.domains
export const INTERESTS = data.interests
export const CONTACT = data.contact

export const chIdx = (id: string) => CHAPTERS.findIndex((c) => c.id === id)

/** 「第 2 章」 / "Ch. 2" */
export const chapterNo = (i: number) => T('第' + (i + 1) + '章', 'Ch. ' + (i + 1))
/** 「第 2 章・成長」 / "Ch. 2 · Growth" */
export const chapterName = (i: number) => chapterNo(i) + T('・', ' · ') + (CHAPTERS[i]?.title ?? '')
export const domOf = (id: string): Domain => DOMAINS.find((d) => d.id === id) ?? { id, label: id, color: '#999' }

export const STATIONS = data.stations
  .slice()
  .sort((a, b) => chIdx(a.chapterId) - chIdx(b.chapterId) || data.stations.indexOf(a) - data.stations.indexOf(b))

/** Shops in road order. An experience with no theme becomes a shop of its own. */
export const THEMES: Theme[] = []
for (const c of CHAPTERS) {
  for (const t of data.themes.filter((t) => t.chapterId === c.id)) {
    THEMES.push({
      id: t.id,
      chapterId: c.id,
      title: t.title || T('未命名的主題', 'Untitled theme'),
      summary: t.summary || '',
      books: STATIONS.filter((s) => s.themeId === t.id),
      doms: [],
    })
  }
  STATIONS.filter(
    (s) => s.chapterId === c.id && !data.themes.some((t) => t.id === s.themeId && t.chapterId === c.id),
  ).forEach((s) =>
    THEMES.push({ id: 'solo-' + s.id, chapterId: c.id, title: s.title || T('未命名', 'Untitled'), summary: '', books: [s], doms: [] }),
  )
}
for (const t of THEMES) t.doms = [...new Set(t.books.flatMap((b) => b.domains))]

export const themeById = (id: string) => THEMES.find((t) => t.id === id)

export const has = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0

/** Primary colour of a book's spine: its first skill domain. */
export const spineColor = (s: Station, fallback = '#C9B8A6') => (s.domains[0] ? domOf(s.domains[0]).color : fallback)
