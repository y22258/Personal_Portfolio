import { useSyncExternalStore } from 'react'

/** Phones in either orientation: narrow, or short (landscape). */
export const COMPACT_QUERY = '(max-width: 760px), (max-height: 500px)'

const mq = typeof window !== 'undefined' ? window.matchMedia(COMPACT_QUERY) : null
const subscribe = (cb: () => void) => {
  mq?.addEventListener('change', cb)
  return () => mq?.removeEventListener('change', cb)
}

export const useCompact = () => useSyncExternalStore(subscribe, () => !!mq?.matches)

/** Touch-first device (no hover, coarse pointer). */
export const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
