import type { ComponentType } from 'react'
import type { ZoneId } from '../../content/zones'
import { AboutSection } from './AboutSection'
import { ContactSection } from './ContactSection'
import { ExperienceSection } from './ExperienceSection'
import { ProjectsSection } from './ProjectsSection'
import { SkillsSection } from './SkillsSection'

/** Readable DOM content per zone — used by the in-world panel and the classic page. */
export const sections: Record<ZoneId, ComponentType> = {
  about: AboutSection,
  skills: SkillsSection,
  projects: ProjectsSection,
  experience: ExperienceSection,
  contact: ContactSection,
}
