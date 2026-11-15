import { create } from 'zustand'

export interface Controls {
  forward: boolean
  backward: boolean
  left: boolean
  right: boolean
  brake: boolean
}

interface InputState extends Controls {
  setControl: (key: keyof Controls, pressed: boolean) => void
  releaseAll: () => void
}

const released: Controls = { forward: false, backward: false, left: false, right: false, brake: false }

/**
 * Device-agnostic driving input. Keyboard and touch controls both write here;
 * the vehicle reads it every frame with `useInput.getState()` (no re-renders).
 */
export const useInput = create<InputState>()((set) => ({
  ...released,
  setControl: (key, pressed) => set({ [key]: pressed } as Partial<Controls>),
  releaseAll: () => set(released),
}))
