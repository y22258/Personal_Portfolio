import { tokens } from '../design/tokens'

export type ZoneId = 'about' | 'skills' | 'projects' | 'experience' | 'contact'

export interface Zone {
  id: ZoneId
  title: string
  subtitle: string
  color: string
  /** Centre of the zone pad in the driving world. */
  position: [number, number, number]
  /** Drive inside this radius to get the "enter" prompt. */
  radius: number
}

/**
 * The areas the car can visit. To add one:
 * 1. add an entry here,
 * 2. add its 3D interior in src/scenes and register it in src/scenes/ZoneScene.tsx,
 * 3. add its DOM section in src/ui/sections and register it in src/ui/sections/index.ts.
 */
export const zones: Zone[] = [
  { id: 'about', title: '關於我', subtitle: 'About', color: tokens.zone.about, position: [0, 0, -28], radius: 5 },
  { id: 'skills', title: '專業技能', subtitle: 'Skills', color: tokens.zone.skills, position: [30, 0, -10], radius: 5 },
  { id: 'projects', title: '作品集', subtitle: 'Projects', color: tokens.zone.projects, position: [22, 0, 22], radius: 5 },
  { id: 'experience', title: '經歷', subtitle: 'Experience', color: tokens.zone.experience, position: [-22, 0, 22], radius: 5 },
  { id: 'contact', title: '聯絡我', subtitle: 'Contact', color: tokens.zone.contact, position: [-30, 0, -10], radius: 5 },
]

export const zoneById = Object.fromEntries(zones.map((z) => [z.id, z])) as Record<ZoneId, Zone>

/** Half the width of the square driving world. */
export const WORLD_HALF_SIZE = 60
