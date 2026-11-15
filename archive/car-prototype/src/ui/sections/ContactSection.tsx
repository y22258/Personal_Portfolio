import { profile } from '../../content/profile'

export function ContactSection() {
  const { email, links } = profile.contact
  return (
    <div className="section">
      <p>有合作機會、想聊聊，或只是想說嗨，都歡迎來信。</p>
      <a className="button button--primary" href={`mailto:${email}`}>
        {email}
      </a>
      <ul className="link-list">
        {links.map((l) => (
          <li key={l.label}>
            <a href={l.url} target="_blank" rel="noreferrer">
              {l.label} ↗
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
