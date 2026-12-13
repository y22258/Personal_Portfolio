/** Thin line icons for the four interests (replaces the pixel icons in the HUD). */
const PATHS: Record<string, string[]> = {
  book: ['M3 4.5c2.5-1 5-1 7 .5 2-1.5 4.5-1.5 7-.5v11c-2.5-1-5-1-7 .5-2-1.5-4.5-1.5-7-.5z', 'M10 5v11'],
  coffee: ['M4 7h10v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z', 'M14 8.5h1.5a2 2 0 0 1 0 4H14', 'M7 3.5v1.5M10 3.5v1.5'],
  dance: ['M8 14.5V4l8-1.5v10', 'M4 14.5a2 2 0 1 0 4 0 2 2 0 1 0-4 0', 'M12 12.5a2 2 0 1 0 4 0 2 2 0 1 0-4 0'],
  gear: ['M10 2.5v3', 'M5.5 11a4.5 4.5 0 1 0 9 0 4.5 4.5 0 1 0-9 0', 'M8.5 16.5h3'],
}

export function LineIcon({ name, size = 20 }: { name: string; size?: number }) {
  const d = PATHS[name] ?? PATHS.book
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d.map((p) => (
        <path key={p} d={p} />
      ))}
    </svg>
  )
}
