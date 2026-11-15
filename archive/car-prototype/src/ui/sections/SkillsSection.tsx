import { profile } from '../../content/profile'

export function SkillsSection() {
  return (
    <div className="section">
      {profile.skills.map((group) => (
        <div key={group.category} className="skill-group">
          <h3>{group.category}</h3>
          <ul className="meters">
            {group.items.map((skill) => (
              <li key={skill.name}>
                <span>{skill.name}</span>
                <meter min={0} max={5} value={skill.level} aria-label={`${skill.name} ${skill.level}/5`} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
