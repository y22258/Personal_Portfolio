import type { CSSProperties } from 'react'
import { profile } from '../content/profile'
import { zones } from '../content/zones'
import { hasWebGL } from '../utils/webgl'
import { sections } from './sections'

/**
 * Plain, fast, accessible version of the whole portfolio. Served at ?classic and
 * automatically when WebGL is unavailable. Also what search engines and busy
 * recruiters get to read.
 */
export function ClassicView() {
  return (
    <div className="classic">
      <header className="classic__hero">
        <p className="intro__eyebrow">Portfolio</p>
        <h1>{profile.name}</h1>
        <p className="intro__tagline">{profile.tagline}</p>
        {hasWebGL() && (
          <a className="button button--primary" href="./">
            開車逛互動版 →
          </a>
        )}
      </header>
      <main>
        {zones.map((zone) => {
          const Section = sections[zone.id]
          return (
            <section
              key={zone.id}
              id={zone.id}
              className="classic__section"
              style={{ '--zone': zone.color } as CSSProperties}
            >
              <h2>
                {zone.title} <small>{zone.subtitle}</small>
              </h2>
              <Section />
            </section>
          )
        })}
      </main>
    </div>
  )
}
