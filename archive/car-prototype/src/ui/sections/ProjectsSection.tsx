import { useEffect, useRef } from 'react'
import { profile } from '../../content/profile'
import { useGameStore } from '../../store/useGameStore'

/** Selection is shared with the 3D gallery: click a card here or in the scene. */
export function ProjectsSection() {
  const selected = useGameStore((s) => s.selectedProject)
  const selectProject = useGameStore((s) => s.selectProject)
  const refs = useRef<Record<string, HTMLElement | null>>({})

  useEffect(() => {
    if (selected) refs.current[selected]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [selected])

  return (
    <div className="section">
      {profile.projects.map((p) => (
        <article
          key={p.id}
          ref={(el) => void (refs.current[p.id] = el)}
          className={`project${selected === p.id ? ' is-selected' : ''}`}
        >
          <button className="project__head" onClick={() => selectProject(selected === p.id ? null : p.id)}>
            <h3>{p.title}</h3>
            <span className="muted">
              {p.year} · {p.role}
            </span>
          </button>
          <p>{p.summary}</p>
          <ul className="chips chips--small">
            {p.tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          {(p.link || p.repo) && (
            <p className="project__links">
              {p.link && (
                <a href={p.link} target="_blank" rel="noreferrer">
                  查看作品 ↗
                </a>
              )}
              {p.repo && (
                <a href={p.repo} target="_blank" rel="noreferrer">
                  原始碼 ↗
                </a>
              )}
            </p>
          )}
        </article>
      ))}
    </div>
  )
}
