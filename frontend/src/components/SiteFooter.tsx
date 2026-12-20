import { motion, useReducedMotion, useTransform } from 'framer-motion'
import { ArrowUp, ArrowUpRight } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/context'
import { VoiceWordmark } from './VoiceWordmark'
import { LogoMark } from './Logo'
import { EASE } from './motion'
import { SectionLink } from './SectionLink'
import { scrollToTop } from './smoothScroll'
import { primaryButton } from './styles'
import { useRevealProgress } from './useRevealProgress'

const footerLink = 'text-[15px] text-muted transition-colors hover:text-fg'

function Column({ title, index, children }: { title: string; index: number; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay: 0.1 + index * 0.08, ease: EASE }}
      className="flex flex-col gap-3"
    >
      <p className="mb-1 text-[13px] font-medium tracking-wide text-fg uppercase">{title}</p>
      {children}
    </motion.div>
  )
}

/**
 * Always dark, whatever the theme. It sits under the page sheet (see PageSheet), and its
 * content drifts down into place as the sheet lifts away.
 */
export function SiteFooter() {
  const { session } = useAuth()
  const footer = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()
  const progress = useRevealProgress(footer)
  const drift = useTransform(progress, [0, 1], [-140, 0])

  return (
    <footer ref={footer} className="dark relative -mt-12 overflow-hidden bg-raised text-fg">
      <div aria-hidden="true" className="pointer-events-none absolute top-0 left-1/2 h-96 w-[760px] max-w-[95vw] -translate-x-1/2 rounded-full bg-accent/10 blur-[100px]" />

      <motion.div style={{ y: reduceMotion ? 0 : drift }} className="relative mx-auto max-w-6xl px-6 pt-32 sm:pt-36">
        <div className="grid gap-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div>
            <div className="flex items-center gap-2.5 text-[17px] font-semibold tracking-tight">
              <LogoMark size={28} />
              AceNext
            </div>
            <p className="mt-6 max-w-[16ch] font-display text-[clamp(30px,3.4vw,44px)] leading-[1.02] font-extrabold tracking-[-0.035em]">
              Practise out loud. Walk in ready.
            </p>
            <Link to={session ? '/app' : '/signup'} className={`${primaryButton} mt-8`}>
              {session ? 'Open the app' : 'Start practising'}
              <ArrowUpRight size={16} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            <Column title="Product" index={0}>
              <SectionLink hash="#curriculum" className={footerLink}>Curriculum</SectionLink>
              <SectionLink hash="#how" className={footerLink}>How it works</SectionLink>
              <SectionLink hash="#report" className={footerLink}>Report card</SectionLink>
              <SectionLink hash="#privacy" className={footerLink}>Privacy</SectionLink>
            </Column>
            <Column title="Account" index={1}>
              {session ? (
                <Link to="/app" className={footerLink}>Dashboard</Link>
              ) : (
                <>
                  <Link to="/signin" className={footerLink}>Sign in</Link>
                  <Link to="/signup" className={footerLink}>Create account</Link>
                </>
              )}
            </Column>
            <Column title="Legal" index={2}>
              <Link to="/terms" className={footerLink}>Terms</Link>
              <Link to="/privacy" className={footerLink}>Privacy policy</Link>
              <Link to="/cookies" className={footerLink}>Cookies</Link>
            </Column>
          </div>
        </div>

        <div className="mt-16 flex items-center justify-between gap-4 border-t border-line py-6 text-sm text-muted">
          <p>© {new Date().getFullYear()} AceNext. The interview school that listens.</p>
          <button
            type="button"
            onClick={scrollToTop}
            className="group flex items-center gap-2 rounded-full border border-line px-4 py-2 transition-colors hover:bg-panel hover:text-fg"
          >
            Back to top
            <ArrowUp size={14} className="transition-transform duration-300 group-hover:-translate-y-0.5" />
          </button>
        </div>
      </motion.div>

      <div className="mx-auto max-w-[1600px] px-4 pt-6 pb-8 sm:px-8">
        <VoiceWordmark />
      </div>
    </footer>
  )
}
