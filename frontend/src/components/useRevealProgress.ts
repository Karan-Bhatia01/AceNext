import { useMotionValue } from 'framer-motion'
import { useEffect, type RefObject } from 'react'

/**
 * How far an element has scrolled into view, from 0 (its top is at the bottom of the screen)
 * to 1 (it is fully on screen, or has risen a full screen height). Measured directly from the
 * element's position on every scroll, so it also works for the last thing on the page.
 */
export function useRevealProgress(ref: RefObject<HTMLElement | null>) {
  const progress = useMotionValue(0)

  useEffect(() => {
    function update() {
      const element = ref.current
      if (!element) return
      const { top, height } = element.getBoundingClientRect()
      const screen = window.innerHeight
      const value = (screen - top) / Math.min(height, screen)
      progress.set(Math.min(1, Math.max(0, value)))
    }

    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [ref, progress])

  return progress
}
