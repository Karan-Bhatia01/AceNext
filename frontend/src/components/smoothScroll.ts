import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { useEffect } from 'react'

// One smooth-scroll instance for the whole site, so any component can scroll with it.
let lenis: Lenis | null = null

/**
 * Turns on momentum scrolling for the page. People who ask their OS for reduced motion get
 * normal scrolling (Lenis handles that). Inner scroll areas keep scrolling on their own.
 */
export function useSmoothScroll() {
  useEffect(() => {
    lenis = new Lenis({ autoRaf: true, lerp: 0.1, allowNestedScroll: true, stopInertiaOnNavigate: true })
    return () => {
      lenis?.destroy()
      lenis = null
    }
  }, [])
}

/** Glides to a section, leaving room for the floating header. */
export function scrollToSection(selector: string) {
  const target = document.querySelector(selector)
  if (!target) return
  if (lenis) lenis.scrollTo(target as HTMLElement, { offset: -88 })
  else target.scrollIntoView({ behavior: 'smooth' })
}

/** Glides back to the top of the page. */
export function scrollToTop() {
  if (lenis) lenis.scrollTo(0)
  else window.scrollTo({ top: 0, behavior: 'smooth' })
}

/** Jumps straight to the top, without animating, e.g. when a new page opens. */
export function jumpToTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
  else window.scrollTo(0, 0)
}
