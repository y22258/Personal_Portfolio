/** Small shared pieces: placeholder text for unfinished content, contact rows. */
import type { ReactNode } from 'react'
import { CONTACT, has } from '../content'

/** Show the value, or a visible 【待補】 marker so drafts never pass for final copy. */
export function Todo({ v, label }: { v: string | undefined; label: string }) {
  return has(v) ? <>{v}</> : <span className="todo">【待補：{label}】</span>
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
      {has(c.phone) && row('電話', c.phone)}
      {row('LinkedIn', <LinkOr v={c.linkedin} label="LinkedIn" text="linkedin.com/in/po-yen-hung" />)}
      {row('履歷', <LinkOr v={c.resume} label="履歷連結" text="打開履歷（Google 文件）" />)}
      {has(c.github) && row('GitHub', <LinkOr v={c.github} label="GitHub" />)}
    </div>
  )
}
