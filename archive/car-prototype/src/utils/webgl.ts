export function hasWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

const params = new URLSearchParams(window.location.search)

/** `?classic` → plain, accessible HTML version (also used when WebGL is missing). */
export const isClassicMode = params.has('classic') || !hasWebGL()

/** `?debug` → draw physics colliders. */
export const isDebugMode = params.has('debug')
