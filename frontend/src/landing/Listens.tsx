import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { EASE } from '../components/motion'
import { Reveal } from '../components/Reveal'
import { TextReveal } from '../components/TextReveal'
import { sectionText, sectionTitle } from './styles'

/** A phrase whose highlight sweeps in from the left once it scrolls into view. */
function Phrase({ children, delay }: { children: ReactNode; delay: number }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      <motion.span
        aria-hidden="true"
        className="absolute -inset-x-1 inset-y-0 origin-left rounded-md bg-soft"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, margin: '-120px' }}
        transition={{ duration: 0.7, delay, ease: EASE }}
      />
      <span className="relative text-accent">{children}</span>
    </span>
  )
}

function Message({ who, children, delay, reply = false }: { who: string; children: ReactNode; delay: number; reply?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '-120px' }}
      transition={{ duration: 0.7, delay, ease: EASE }}
      className={`max-w-[460px] border border-line px-6 py-5 ${reply ? 'ml-auto rounded-[26px_26px_6px_26px] bg-panel' : 'rounded-[26px_26px_26px_6px] bg-raised'}`}
    >
      <p className="text-[13px] text-muted">{who}</p>
      <p className="mt-2 text-[18px] leading-relaxed">{children}</p>
    </motion.div>
  )
}

export function Listens() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-16 px-6 py-32">
        <div className="min-w-0 flex-[1_1_380px]">
          <h2 className={sectionTitle}>
            <TextReveal text="It listens, then asks why." />
          </h2>
          <Reveal delay={0.25}>
            <p className={`${sectionText} max-w-[26em]`}>
              Every follow-up is built from something you actually said. Vague answers get questioned, numbers get
              checked, and claims get explored.
            </p>
          </Reveal>
        </div>
        <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-4">
          <Message who="You" delay={0}>
            After the caching change, response time dropped to <Phrase delay={0.5}>around 200 ms</Phrase>.
          </Message>
          <Message who="Interviewer" delay={0.9} reply>
            When you say <Phrase delay={1.5}>around 200 ms</Phrase>, is that the average or the slowest requests? How did
            you measure it?
          </Message>
        </div>
      </div>
    </section>
  )
}
