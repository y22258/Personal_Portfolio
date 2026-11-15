import { profile } from '../../content/profile'

export function AboutSection() {
  const { about } = profile
  return (
    <div className="section">
      <p className="section__lead">
        {profile.name} <span className="muted">· {profile.englishName}</span>
      </p>
      <p className="muted">
        {profile.role} · {profile.location}
      </p>
      {about.paragraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      <dl className="stats">
        {about.highlights.map((h) => (
          <div key={h.label} className="stats__item">
            <dt>{h.label}</dt>
            <dd>{h.value}</dd>
          </div>
        ))}
      </dl>
      <ul className="chips" aria-label="興趣">
        {about.interests.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
    </div>
  )
}
