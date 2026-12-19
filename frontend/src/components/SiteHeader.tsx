import { motion, useMotionValueEvent, useScroll } from 'framer-motion'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/context'
import { LogoMark } from './Logo'
import { EASE } from './motion'
import { SectionLink } from './SectionLink'
import { ThemeToggle } from './ThemeToggle'

const SECTIONS = [
  { hash: '#curriculum', label: 'Curriculum' },
  { hash: '#how', label: 'How it works' },
  { hash: '#report', label: 'Report card' },
  { hash: '#privacy', label: 'Privacy' },
]

const pillButton = 'rounded-full bg-fg px-3.5 py-1.5 text-[13px] font-medium text-bg transition hover:opacity-85'

/** The section links. A soft highlight follows the pointer from link to link. */
function SectionNav() {
  const [hovered, setHovered] = useState<string | null>(null)

  return (
    <nav aria-label="Sections" className="hidden items-center md:flex" onMouseLeave={() => setHovered(null)}>
      {SECTIONS.map(({ hash, label }) => (
        <SectionLink
          key={hash}
          hash={hash}
          onMouseEnter={() => setHovered(hash)}
          className="relative px-3 py-1.5 text-[13px] text-muted transition-colors hover:text-fg"
        >
          <span className="relative z-10">{label}</span>
          {hovered === hash && (
            <motion.span
              layoutId="header-hover"
              className="absolute inset-0 rounded-full bg-fg/[0.06]"
              transition={{ type: 'spring', stiffness: 500, damping: 38 }}
            />
          )}
        </SectionLink>
      ))}
    </nav>
  )
}

/**
 * A floating glass bar. It narrows a little once you start scrolling, slides away while you
 * scroll down to read, and comes back as soon as you scroll up.
 */
export function SiteHeader() {
  const { session } = useAuth()
  const { scrollY } = useScroll()
  const [hidden, setHidden] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useMotionValueEvent(scrollY, 'change', (y) => {
    const previous = scrollY.getPrevious() ?? 0
    setHidden(y > previous && y > 220)
    setScrolled(y > 24)
  })

  return (
    <motion.header
      animate={{ y: hidden ? '-120%' : '0%' }}
      transition={{ duration: 0.4, ease: EASE }}
      className="pointer-events-none sticky top-0 z-40 px-4 pt-3"
    >
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0, maxWidth: scrolled ? 780 : 920 }}
        transition={{ duration: 0.5, ease: EASE }}
        className={`glass pointer-events-auto mx-auto flex items-center justify-between gap-3 rounded-full py-1.5 pr-1.5 pl-3 transition-shadow duration-500 ${scrolled ? 'glass-raised' : ''}`}
      >
        <Link to="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
          <LogoMark size={24} />
          AceNext
        </Link>
        <SectionNav />
        <div className="flex items-center gap-1">
          <ThemeToggle compact />
          {session ? (
            <Link to="/app" className={pillButton}>Open app</Link>
          ) : (
            <>
              <Link to="/signin" className="hidden rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors hover:bg-fg/[0.06] sm:block">
                Sign in
              </Link>
              <Link to="/signup" className={pillButton}>Get started</Link>
            </>
          )}
        </div>
      </motion.div>
    </motion.header>
  )
}
