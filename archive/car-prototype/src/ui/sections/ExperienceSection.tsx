import { profile } from '../../content/profile'

export function ExperienceSection() {
  return (
    <ol className="section timeline">
      {profile.experience.map((item) => (
        <li key={item.period}>
          <small className="muted">{item.period}</small>
          <h3>
            {item.title} <span className="muted">@ {item.org}</span>
          </h3>
          <p>{item.summary}</p>
        </li>
      ))}
    </ol>
  )
}
