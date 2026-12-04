import { motion, useMotionValueEvent, useScroll } from 'framer-motion'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/context'
import { Logo } from './Logo'
import { EASE } from './motion'
import { ThemeToggle } from './ThemeToggle'

const SECTIONS = [
  { href: '/#curriculum', label: 'Curriculum' },
  { href: '/#how', label: 'How it works' },
  { href: '/#report', label: 'Report card' },
  { href: '/#privacy', label: 'Privacy' },
]

/** Slides away while you scroll down to read, and comes back as soon as you scroll up. */
export function SiteHeader() {
  const { session } = useAuth()
  const { scrollY } = useScroll()
  const [hidden, setHidden] = useState(false)

  useMotionValueEvent(scrollY, 'change', (y) => {
    const previous = scrollY.getPrevious() ?? 0
    setHidden(y > previous && y > 160)
  })

  return (
    <motion.header
      animate={{ y: hidden ? '-100%' : '0%' }}
      transition={{ duration: 0.35, ease: EASE }}
      className="sticky top-0 z-40 border-b border-line bg-bg/75 backdrop-blur-xl backdrop-saturate-150"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3.5">
        <Logo />
        <nav aria-label="Sections" className="hidden items-center gap-7 text-sm text-muted md:flex">
          {SECTIONS.map((section) => (
            <a key={section.href} href={section.href} className="transition-colors hover:text-fg">{section.label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-3 text-sm">
          <ThemeToggle />
          {session ? (
            <Link to="/app" className="rounded-full bg-fg px-4 py-2 font-medium text-bg transition hover:opacity-85">Open app</Link>
          ) : (
            <>
              <Link to="/signin" className="hidden px-2 py-2 font-medium sm:block">Sign in</Link>
              <Link to="/signup" className="rounded-full bg-fg px-4 py-2 font-medium text-bg transition hover:opacity-85">Get started</Link>
            </>
          )}
        </div>
      </div>
    </motion.header>
  )
}
