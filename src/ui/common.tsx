/** Small shared pieces: placeholder text for unfinished content, contact rows, recurring labels. */
import type { ReactNode } from 'react'
import { CONTACT, PROFILE, has } from '../content'
import { trackInfo } from '../audio/music'
import type { HeroKey } from '../content/constants'
import { T } from '../i18n'

export const siteName = () => T(PROFILE.name + '的書店街', PROFILE.name + "'s Bookstreet")

/** "♪ title · credit" for the character's recorded track, or nothing when it has none. */
export function NowPlaying({ hero }: { hero: HeroKey }) {
  const info = trackInfo(hero)
  if (!info) return null
  return (
    <p className="now-playing">
      ♪ {info.title}
      {info.title && info.credit ? ' · ' : ''}
      {info.credit}
    </p>
  )
}

export const untitled = () => T('未命名的經歷', 'Untitled experience')

/** Show the value, or a visible 【待補】 marker so drafts never pass for final copy. */
export function Todo({ v, label }: { v: string | undefined; label: string }) {
  return has(v) ? <>{v}</> : <span className="todo">{T('【待補：' + label + '】', '[To do: ' + label + ']')}</span>
}

/** One line per bullet: text with several lines becomes a list, a single line stays a paragraph. */
export function Bullets({ v, label, className }: { v: string | undefined; label: string; className?: string }) {
  const items = (v ?? '').split('\n').map((x) => x.trim()).filter(Boolean)
  if (items.length < 2)
    return (
      <p className={className}>
        <Todo v={v} label={label} />
      </p>
    )
  return (
    <ul className={'bullets' + (className ? ' ' + className : '')}>
      {items.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </ul>
  )
}

function LinkOr({ v, label, text }: { v: string; label: string; text?: string }) {
  return has(v) ? (
    <a href={v} target="_blank" rel="noopener">
      {text ?? v}
    </a>
  ) : (
    <Todo v="" label={label} />
  )
}

export function ContactRows() {
  const c = CONTACT
  const row = (k: string, body: ReactNode) => (
    <div>
      <b>{k}</b>
      {body}
    </div>
  )
  return (
    <div className="contact-list">
      {row('Email', has(c.email) ? <a href={'mailto:' + c.email}>{c.email}</a> : <Todo v="" label="Email" />)}
      {has(c.phone) && row(T('電話', 'Phone'), c.phone)}
      {row('LinkedIn', <LinkOr v={c.linkedin} label="LinkedIn" text="linkedin.com/in/po-yen-hung" />)}
      {row(T('履歷', 'Résumé'), <LinkOr v={c.resume} label={T('履歷連結', 'résumé link')} text={T('打開履歷（Google 文件）', 'Open my résumé (Google Docs)')} />)}
      {has(c.github) && row('GitHub', <LinkOr v={c.github} label="GitHub" />)}
    </div>
  )
}
