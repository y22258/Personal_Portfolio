/**
 * Design tokens — the single source of truth for every visual decision.
 *
 * Shared by the DOM UI (exposed as CSS custom properties via `applyCssTokens`)
 * and by the 3D scenes (imported directly into materials / lights).
 * When a design iteration lands from Claude Design, update this file first.
 * See docs/DESIGN_HANDOFF.md.
 */
export const tokens = {
  color: {
    // World
    sky: '#f6efe2',
    ground: '#ead9b8',
    road: '#d8c39a',
    tree: '#5e9c6a',
    trunk: '#8a5a3b',
    crate: '#e29a5b',
    // Zone interiors
    stageBg: '#1d1a26',
    stageFloor: '#2a2636',
    // UI
    ink: '#1f1b16',
    inkMuted: '#6b6257',
    inkInverse: '#fffaf0',
    surface: '#fffaf0',
    surfaceAlt: '#f1e8d8',
    overlay: 'rgba(20, 17, 26, 0.72)',
    primary: '#ff6b3d',
    vehicle: '#ff6b3d',
    vehicleTrim: '#2b2730',
  },
  zone: {
    about: '#ff6b3d',
    skills: '#3d8bff',
    projects: '#8b5cf6',
    experience: '#14b88a',
    contact: '#f5b301',
  },
  font: {
    display: '"Space Grotesk", "Noto Sans TC", system-ui, sans-serif',
    body: '"Noto Sans TC", system-ui, sans-serif',
  },
  radius: {
    sm: '8px',
    md: '14px',
    lg: '24px',
    pill: '999px',
  },
  shadow: {
    card: '0 12px 40px rgba(31, 27, 22, 0.18)',
    pop: '0 6px 0 rgba(31, 27, 22, 0.9)',
  },
  motion: {
    fast: '160ms',
    base: '320ms',
    /** Duration (ms) of the fade between the world and a zone interior. */
    fadeMs: 450,
  },
} as const

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)

/** Writes the tokens onto :root as CSS variables, e.g. --color-ink, --zone-about. */
export function applyCssTokens(root: HTMLElement = document.documentElement) {
  const groups: Record<string, Record<string, string | number>> = {
    color: tokens.color,
    zone: tokens.zone,
    font: tokens.font,
    radius: tokens.radius,
    shadow: tokens.shadow,
    motion: tokens.motion,
  }
  for (const [group, values] of Object.entries(groups)) {
    for (const [key, value] of Object.entries(values)) {
      root.style.setProperty(`--${group}-${kebab(key)}`, String(value))
    }
  }
}
