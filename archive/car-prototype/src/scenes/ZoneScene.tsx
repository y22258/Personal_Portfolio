import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { ZoneId } from '../content/zones'

/** Zone interiors are code-split: a visitor only downloads the ones they enter. */
const scenes: Record<ZoneId, LazyExoticComponent<ComponentType>> = {
  about: lazy(() => import('./AboutScene')),
  skills: lazy(() => import('./SkillsScene')),
  projects: lazy(() => import('./ProjectsScene')),
  experience: lazy(() => import('./ExperienceScene')),
  contact: lazy(() => import('./ContactScene')),
}

export function ZoneScene({ zoneId }: { zoneId: ZoneId }) {
  const Scene = scenes[zoneId]
  return <Scene />
}
