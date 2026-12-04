// One easing curve for the whole site: quick to start, soft to land.
export const EASE = [0.2, 0.7, 0.2, 1] as const

// Shared enter/exit transition for multi-step wizard panels.
export const STEP_FADE = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
} as const
