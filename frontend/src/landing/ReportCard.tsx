import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { EASE } from '../components/motion'
import { Reveal } from '../components/Reveal'
import { sectionText, sectionTitle } from './styles'

const NOTES = [
  'Two fillers before the point. Starting with your position sounds more sure.',
  'Another filler in the same sentence.',
  'The answer stops before the outcome. Say what was decided and what happened next.',
]

const SCORES = [
  { label: 'Structure', score: 3 },
  { label: 'Specific detail', score: 4 },
  { label: 'Outcome', score: 2 },
]

const inView = { once: true, margin: '-120px' } as const

const WAVE = 'M0 4 Q2.5 0 5 4 T10 4 T15 4 T20 4 T25 4 T30 4 T35 4 T40 4'

/** A marked phrase: a wavy pen line draws itself under it, then its note number appears. */
function Mark({ children, note, delay }: { children: ReactNode; note: number; delay: number }) {
  return (
    <span className="relative">
      <span className="relative inline-block">
        {children}
        <svg aria-hidden="true" viewBox="0 0 40 8" preserveAspectRatio="none" className="absolute -bottom-1.5 left-0 h-2 w-full overflow-visible">
          <motion.path
            d={WAVE}
            fill="none"
            className="stroke-warn"
            strokeWidth="1.6"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={inView}
            transition={{ duration: 0.6, delay, ease: EASE }}
          />
        </svg>
      </span>
      <motion.sup
        initial={{ opacity: 0, scale: 0 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={inView}
        transition={{ type: 'spring', stiffness: 500, damping: 20, delay: delay + 0.3 }}
        className="ml-0.5 inline-block font-semibold text-warn"
      >
        {note}
      </motion.sup>
    </span>
  )
}

export function ReportCard() {
  return (
    <section id="report" className="scroll-mt-16 border-t border-line bg-panel">
      <div className="mx-auto flex max-w-6xl flex-wrap-reverse items-center gap-16 px-6 py-32">
        <Reveal className="min-w-0 flex-[1_1_520px]">
          <article className="relative overflow-hidden rounded-[22px] border border-line bg-raised py-10 pr-8 pl-16 shadow-[0_40px_80px_-50px_rgb(0_0_0/0.4)] sm:pr-10 sm:pl-20">
            <span aria-hidden="true" className="absolute inset-y-0 left-10 w-px bg-accent/40 sm:left-14" />

            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-[26px] font-extrabold tracking-[-0.02em]">Report card</h3>
              <p className="text-sm text-muted">Question 4 of 6</p>
            </div>
            <p className="mt-2 text-[15px] text-muted">Tell me about a time you disagreed with a teammate.</p>

            <blockquote className="mt-7 text-[18px] leading-[1.8]">
              "<Mark note={1} delay={0.3}>So, um,</Mark> my teammate wanted MongoDB and I <Mark note={2} delay={0.7}>basically</Mark> felt
              Postgres fit better because our data was relational, so we talked it through and<Mark note={3} delay={1.1}>…</Mark>"
            </blockquote>

            <ol className="mt-8 flex flex-col gap-3 border-t border-line pt-6">
              {NOTES.map((note, i) => (
                <motion.li
                  key={note}
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={inView}
                  transition={{ duration: 0.5, delay: 1.5 + i * 0.15, ease: EASE }}
                  className="relative text-[15px] leading-relaxed text-muted"
                >
                  <span className="absolute -left-10 font-semibold text-warn sm:-left-12">{i + 1}</span>
                  {note}
                </motion.li>
              ))}
            </ol>

            <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-line pt-6">
              {SCORES.map(({ label, score }, i) => (
                <div key={label}>
                  <dt className="text-[13px] text-muted">{label}</dt>
                  <dd className="mt-2 flex gap-1" aria-label={`${score} out of 5`}>
                    {[1, 2, 3, 4, 5].map((dot) => (
                      <motion.span
                        key={dot}
                        initial={{ scale: 0 }}
                        whileInView={{ scale: 1 }}
                        viewport={inView}
                        transition={{ type: 'spring', stiffness: 400, damping: 18, delay: 2 + i * 0.1 + dot * 0.04 }}
                        className={`size-2.5 rounded-full ${dot <= score ? 'bg-fg' : 'bg-line'}`}
                      />
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </article>
        </Reveal>

        <Reveal delay={0.1} className="min-w-0 flex-[1_1_360px]">
          <h2 className={sectionTitle}>A report card that quotes you.</h2>
          <p className={`${sectionText} max-w-[24em]`}>
            No vague grades. Every mark is tied to the exact words you said, so you know what to change next time.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
